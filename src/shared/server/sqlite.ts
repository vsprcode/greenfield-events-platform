import "server-only";

import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { hashPassword } from "@/modules/auth/server/password";
import { normalizeDomainList } from "@/modules/platform/lib/branding-governance";
import { buildDomainVerificationValue } from "@/modules/platform/lib/production-rollout";
import { getRuntimeConfig } from "./runtime-config";
import { buildPlatformSeed } from "./platform-seed";
const SCHEMA_VERSION = "post-mvp-white-label-v1";

let database: DatabaseSync | null = null;

interface LegacyTeamRow {
  id: string;
  slug: string;
  name: string;
  mission: string;
  lead: string;
  target_capacity: number;
  minimum_per_event: number;
  onboarding_track: string;
  focus_label: string;
  created_at?: string | null;
  updated_at?: string | null;
}

interface LegacyTeamSkillRow {
  id: string;
  team_id: string;
  label: string;
}

interface LegacyMemberRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  role_label: string;
  linked_user_id: string | null;
  primary_team_id: string;
  status: string;
  readiness: string;
  availability: string;
  assignments_last_30_days: number;
  confirmation_rate: number;
  last_served_label: string;
  next_availability_label: string;
  note: string;
  training_focus: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

interface LegacyMemberSkillRow {
  id: string;
  member_id: string;
  label: string;
}

interface LegacyMemberTeamRow {
  member_id: string;
  team_id: string;
}

interface LegacyEventRow {
  id: string;
  slug: string;
  title: string;
  event_type: string;
  status: string;
  starts_at: string;
  ends_at: string;
  location: string;
  notes: string;
  operation_focus: string;
  created_at?: string | null;
  updated_at?: string | null;
}

interface LegacyRequirementRow {
  id: string;
  event_id: string;
  team_id: string;
  required_count: number;
  instructions: string;
}

interface LegacyAssignmentRow {
  id: string;
  event_id: string;
  team_id: string;
  member_id: string;
  role_label: string;
  notes: string;
  created_at?: string | null;
  updated_at?: string | null;
}

interface LegacyConfirmationRow {
  assignment_id: string;
  status: string;
  response_note: string | null;
  responded_at: string | null;
  updated_at?: string | null;
}

interface LegacyAssetRow {
  id: string;
  event_id: string;
  kind: string;
  label: string;
  url: string;
  audience: string;
  created_at?: string | null;
  updated_at?: string | null;
}

interface LegacyChecklistRow {
  id: string;
  event_id: string;
  section: string;
  label: string;
  done: number;
  owner_team_id: string | null;
  updated_at?: string | null;
}

interface LegacyAuditRow {
  id: string;
  actor_user_id: string | null;
  actor_name: string;
  action: string;
  entity_type: string;
  entity_id: string;
  summary: string;
  created_at: string;
}

interface LegacySnapshot {
  teams: LegacyTeamRow[];
  teamSkills: LegacyTeamSkillRow[];
  members: LegacyMemberRow[];
  memberSkills: LegacyMemberSkillRow[];
  memberTeams: LegacyMemberTeamRow[];
  events: LegacyEventRow[];
  requirements: LegacyRequirementRow[];
  assignments: LegacyAssignmentRow[];
  confirmations: LegacyConfirmationRow[];
  assets: LegacyAssetRow[];
  checklistItems: LegacyChecklistRow[];
  auditLogs: LegacyAuditRow[];
}

export function getDatabase() {
  if (database) {
    return database;
  }

  const { databasePath } = getRuntimeConfig();
  mkdirSync(dirname(databasePath), { recursive: true });

  database = new DatabaseSync(databasePath);
  database.exec("PRAGMA foreign_keys = ON;");
  database.exec("PRAGMA journal_mode = WAL;");
  database.exec("PRAGMA synchronous = NORMAL;");

  ensureSchema(database);
  ensureProductivitySchema(database);
  ensureExperienceSchema(database);
  ensureBrandingAssetsSchema(database);
  ensureProductionRolloutSchema(database);
  ensureIdentityAccessSchema(database);
  ensurePlatformGrowthSchema(database);
  ensureExternalProductionCycleSchema(database);

  return database;
}

export function getDatabaseFilePath() {
  return getRuntimeConfig().databasePath;
}

export function runTransaction<T>(callback: (database: DatabaseSync) => T) {
  const db = getDatabase();
  db.exec("BEGIN");

  try {
    const result = callback(db);
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

function ensureSchema(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  const existingTables = listTables(db);
  const version = db
    .prepare("SELECT value FROM schema_meta WHERE key = 'schema_version'")
    .get() as { value: string } | undefined;

  if (version?.value === SCHEMA_VERSION) {
    return;
  }

  const legacySnapshot = existingTables.includes("organizations")
    ? null
    : readLegacySnapshot(db, existingTables);

  rebuildDatabase(db, existingTables);
  createPlatformSchema(db);
  seedPlatformDatabase(db, legacySnapshot);
  db.prepare(
    "INSERT OR REPLACE INTO schema_meta (key, value) VALUES ('schema_version', ?)",
  ).run(SCHEMA_VERSION);
}

function listTables(db: DatabaseSync) {
  const rows = db
    .prepare(
      [
        "SELECT name",
        "FROM sqlite_master",
        "WHERE type = 'table'",
        "  AND name NOT LIKE 'sqlite_%'",
      ].join(" "),
    )
    .all() as Array<{ name: string }>;

  return rows.map((row) => row.name);
}

function readLegacySnapshot(db: DatabaseSync, tables: string[]): LegacySnapshot | null {
  if (!tables.includes("teams") || !tables.includes("members") || !tables.includes("events")) {
    return null;
  }

  return {
    teams: db.prepare("SELECT * FROM teams").all() as LegacyTeamRow[],
    teamSkills: tables.includes("team_required_skills")
      ? (db.prepare("SELECT * FROM team_required_skills").all() as LegacyTeamSkillRow[])
      : [],
    members: db.prepare("SELECT * FROM members").all() as LegacyMemberRow[],
    memberSkills: tables.includes("member_skills")
      ? (db.prepare("SELECT * FROM member_skills").all() as LegacyMemberSkillRow[])
      : [],
    memberTeams: tables.includes("member_teams")
      ? (db.prepare("SELECT * FROM member_teams").all() as LegacyMemberTeamRow[])
      : [],
    events: db.prepare("SELECT * FROM events").all() as LegacyEventRow[],
    requirements: tables.includes("event_requirements")
      ? (db.prepare("SELECT * FROM event_requirements").all() as LegacyRequirementRow[])
      : [],
    assignments: tables.includes("assignments")
      ? (db.prepare("SELECT * FROM assignments").all() as LegacyAssignmentRow[])
      : [],
    confirmations: tables.includes("assignment_confirmations")
      ? (db.prepare("SELECT * FROM assignment_confirmations").all() as LegacyConfirmationRow[])
      : [],
    assets: tables.includes("event_assets")
      ? (db.prepare("SELECT * FROM event_assets").all() as LegacyAssetRow[])
      : [],
    checklistItems: tables.includes("event_checklist_items")
      ? (db.prepare("SELECT * FROM event_checklist_items").all() as LegacyChecklistRow[])
      : [],
    auditLogs: tables.includes("audit_logs")
      ? (db.prepare("SELECT * FROM audit_logs").all() as LegacyAuditRow[])
      : [],
  };
}

function rebuildDatabase(db: DatabaseSync, tables: string[]) {
  db.exec("PRAGMA foreign_keys = OFF;");

  for (const table of tables) {
    db.exec(`DROP TABLE IF EXISTS "${table}"`);
  }

  db.exec("PRAGMA foreign_keys = ON;");
}

function createPlatformSchema(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE schema_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE organizations (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      segment TEXT NOT NULL,
      region_label TEXT NOT NULL,
      default_timezone TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE organization_branding (
      organization_id TEXT PRIMARY KEY REFERENCES organizations(id) ON DELETE CASCADE,
      app_name TEXT NOT NULL,
      short_name TEXT NOT NULL,
      logo_mark TEXT NOT NULL,
      logo_mark_dark TEXT NOT NULL DEFAULT '',
      logo_horizontal_mark TEXT NOT NULL DEFAULT '',
      logo_horizontal_mark_dark TEXT NOT NULL DEFAULT '',
      favicon_mark TEXT NOT NULL DEFAULT '',
      cover_image TEXT NOT NULL DEFAULT '',
      hero_title TEXT NOT NULL,
      hero_subtitle TEXT NOT NULL,
      welcome_message TEXT NOT NULL DEFAULT '',
      public_blurb TEXT NOT NULL DEFAULT '',
      metadata_title TEXT NOT NULL DEFAULT '',
      metadata_description TEXT NOT NULL DEFAULT '',
      announcement_footer TEXT NOT NULL DEFAULT '',
      export_prefix TEXT NOT NULL DEFAULT '',
      preset_key TEXT NOT NULL DEFAULT 'custom',
      accent_color TEXT NOT NULL,
      accent_strong_color TEXT NOT NULL,
      background_color TEXT NOT NULL,
      background_soft_color TEXT NOT NULL,
      surface_color TEXT NOT NULL,
      surface_strong_color TEXT NOT NULL,
      foreground_color TEXT NOT NULL,
      foreground_soft_color TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE organization_settings (
      organization_id TEXT PRIMARY KEY REFERENCES organizations(id) ON DELETE CASCADE,
      team_label TEXT NOT NULL,
      team_label_plural TEXT NOT NULL,
      member_label TEXT NOT NULL,
      member_label_plural TEXT NOT NULL,
      event_label TEXT NOT NULL,
      event_label_plural TEXT NOT NULL,
      schedule_label TEXT NOT NULL,
      service_label TEXT NOT NULL,
      primary_use_case TEXT NOT NULL,
      support_email TEXT NOT NULL,
      default_venue TEXT NOT NULL,
      primary_domain TEXT NOT NULL DEFAULT '',
      domain_aliases TEXT NOT NULL DEFAULT '',
      starter_pack TEXT NOT NULL DEFAULT 'church-media',
      enable_automation INTEGER NOT NULL CHECK (enable_automation IN (0, 1)),
      enable_notifications INTEGER NOT NULL CHECK (enable_notifications IN (0, 1)),
      enable_training_tracks INTEGER NOT NULL CHECK (enable_training_tracks IN (0, 1)),
      enable_exports INTEGER NOT NULL CHECK (enable_exports IN (0, 1)),
      updated_at TEXT NOT NULL
    );

    CREATE TABLE user_accounts (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      platform_role TEXT CHECK (platform_role IN ('platform_admin')),
      status TEXT NOT NULL CHECK (status IN ('active', 'disabled')),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      last_login_at TEXT
    );

    CREATE TABLE organization_memberships (
      id TEXT PRIMARY KEY,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES user_accounts(id) ON DELETE CASCADE,
      role TEXT NOT NULL CHECK (role IN ('admin', 'coordinator', 'member')),
      is_default INTEGER NOT NULL CHECK (is_default IN (0, 1)),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE(organization_id, user_id)
    );

    CREATE TABLE teams (
      id TEXT PRIMARY KEY,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      slug TEXT NOT NULL,
      name TEXT NOT NULL,
      mission TEXT NOT NULL,
      lead TEXT NOT NULL,
      target_capacity INTEGER NOT NULL,
      minimum_per_event INTEGER NOT NULL,
      onboarding_track TEXT NOT NULL,
      focus_label TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE(organization_id, slug)
    );

    CREATE TABLE team_required_skills (
      id TEXT PRIMARY KEY,
      team_id TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
      label TEXT NOT NULL,
      UNIQUE(team_id, label)
    );

    CREATE TABLE members (
      id TEXT PRIMARY KEY,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      role_label TEXT NOT NULL,
      linked_user_id TEXT REFERENCES user_accounts(id) ON DELETE SET NULL,
      primary_team_id TEXT NOT NULL REFERENCES teams(id) ON DELETE RESTRICT,
      status TEXT NOT NULL CHECK (status IN ('active', 'ramp_up', 'inactive')),
      readiness TEXT NOT NULL CHECK (readiness IN ('ready', 'shadow', 'paused')),
      availability TEXT NOT NULL CHECK (availability IN ('available', 'attention', 'restricted')),
      assignments_last_30_days INTEGER NOT NULL DEFAULT 0,
      confirmation_rate INTEGER NOT NULL DEFAULT 0,
      last_served_label TEXT NOT NULL,
      next_availability_label TEXT NOT NULL,
      note TEXT NOT NULL,
      training_focus TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE(organization_id, email),
      UNIQUE(organization_id, linked_user_id)
    );

    CREATE TABLE member_skills (
      id TEXT PRIMARY KEY,
      member_id TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
      label TEXT NOT NULL,
      UNIQUE(member_id, label)
    );

    CREATE TABLE member_teams (
      member_id TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
      team_id TEXT NOT NULL REFERENCES teams(id) ON DELETE RESTRICT,
      PRIMARY KEY (member_id, team_id)
    );

    CREATE TABLE event_templates (
      id TEXT PRIMARY KEY,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      slug TEXT NOT NULL,
      name TEXT NOT NULL,
      event_type TEXT NOT NULL,
      title_pattern TEXT NOT NULL,
      default_location TEXT NOT NULL,
      operation_focus TEXT NOT NULL,
      notes TEXT NOT NULL,
      default_duration_minutes INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE(organization_id, slug)
    );

    CREATE TABLE event_template_requirements (
      id TEXT PRIMARY KEY,
      template_id TEXT NOT NULL REFERENCES event_templates(id) ON DELETE CASCADE,
      team_id TEXT NOT NULL REFERENCES teams(id) ON DELETE RESTRICT,
      required_count INTEGER NOT NULL,
      instructions TEXT NOT NULL,
      UNIQUE(template_id, team_id)
    );

    CREATE TABLE recurring_service_patterns (
      id TEXT PRIMARY KEY,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      weekday INTEGER NOT NULL CHECK (weekday BETWEEN 0 AND 6),
      start_time TEXT NOT NULL,
      duration_minutes INTEGER NOT NULL,
      location TEXT NOT NULL,
      event_type TEXT NOT NULL,
      template_id TEXT REFERENCES event_templates(id) ON DELETE SET NULL,
      active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE volunteer_tracks (
      id TEXT PRIMARY KEY,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      team_id TEXT REFERENCES teams(id) ON DELETE SET NULL,
      name TEXT NOT NULL,
      stage_label TEXT NOT NULL,
      description TEXT NOT NULL,
      target_days INTEGER NOT NULL,
      shadow_events_required INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE events (
      id TEXT PRIMARY KEY,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      event_template_id TEXT REFERENCES event_templates(id) ON DELETE SET NULL,
      recurring_pattern_id TEXT REFERENCES recurring_service_patterns(id) ON DELETE SET NULL,
      slug TEXT NOT NULL,
      title TEXT NOT NULL,
      event_type TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('draft', 'scheduled', 'published', 'completed')),
      starts_at TEXT NOT NULL,
      ends_at TEXT NOT NULL,
      location TEXT NOT NULL,
      notes TEXT NOT NULL,
      operation_focus TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE(organization_id, slug)
    );

    CREATE TABLE event_requirements (
      id TEXT PRIMARY KEY,
      event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      team_id TEXT NOT NULL REFERENCES teams(id) ON DELETE RESTRICT,
      required_count INTEGER NOT NULL,
      instructions TEXT NOT NULL,
      UNIQUE(event_id, team_id)
    );

    CREATE TABLE assignments (
      id TEXT PRIMARY KEY,
      event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      team_id TEXT NOT NULL REFERENCES teams(id) ON DELETE RESTRICT,
      member_id TEXT NOT NULL REFERENCES members(id) ON DELETE RESTRICT,
      role_label TEXT NOT NULL,
      notes TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE(event_id, member_id, team_id)
    );

    CREATE TABLE assignment_confirmations (
      assignment_id TEXT PRIMARY KEY REFERENCES assignments(id) ON DELETE CASCADE,
      status TEXT NOT NULL CHECK (status IN ('pending', 'confirmed', 'declined')),
      response_note TEXT,
      responded_at TEXT,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE event_assets (
      id TEXT PRIMARY KEY,
      event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      kind TEXT NOT NULL CHECK (kind IN ('link', 'document', 'lyric', 'reference')),
      label TEXT NOT NULL,
      url TEXT NOT NULL,
      audience TEXT NOT NULL CHECK (audience IN ('all', 'leaders', 'team')),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE event_checklist_items (
      id TEXT PRIMARY KEY,
      event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      section TEXT NOT NULL,
      label TEXT NOT NULL,
      done INTEGER NOT NULL DEFAULT 0 CHECK (done IN (0, 1)),
      owner_team_id TEXT REFERENCES teams(id) ON DELETE SET NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE notification_jobs (
      id TEXT PRIMARY KEY,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      event_id TEXT REFERENCES events(id) ON DELETE SET NULL,
      assignment_id TEXT REFERENCES assignments(id) ON DELETE SET NULL,
      membership_id TEXT REFERENCES organization_memberships(id) ON DELETE SET NULL,
      channel TEXT NOT NULL CHECK (channel IN ('email', 'whatsapp', 'internal')),
      kind TEXT NOT NULL CHECK (kind IN ('assignment_reminder', 'digest', 'followup', 'announcement')),
      status TEXT NOT NULL CHECK (status IN ('queued', 'sent', 'failed', 'cancelled')),
      scheduled_for TEXT NOT NULL,
      payload_summary TEXT NOT NULL,
      processed_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE export_jobs (
      id TEXT PRIMARY KEY,
      organization_id TEXT REFERENCES organizations(id) ON DELETE SET NULL,
      requested_by_user_id TEXT NOT NULL REFERENCES user_accounts(id) ON DELETE RESTRICT,
      requested_by_name TEXT NOT NULL,
      kind TEXT NOT NULL CHECK (kind IN ('roster', 'event_ops', 'insights', 'audit')),
      status TEXT NOT NULL CHECK (status IN ('queued', 'completed', 'failed')),
      file_name TEXT,
      payload_summary TEXT NOT NULL,
      created_at TEXT NOT NULL,
      completed_at TEXT
    );

    CREATE TABLE audit_logs (
      id TEXT PRIMARY KEY,
      organization_id TEXT REFERENCES organizations(id) ON DELETE SET NULL,
      actor_user_id TEXT REFERENCES user_accounts(id) ON DELETE SET NULL,
      actor_name TEXT NOT NULL,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      summary TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE branding_revisions (
      id TEXT PRIMARY KEY,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      actor_user_id TEXT REFERENCES user_accounts(id) ON DELETE SET NULL,
      actor_name TEXT NOT NULL,
      summary TEXT NOT NULL,
      snapshot_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);
}

function ensureProductivitySchema(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS user_module_preferences (
      user_id TEXT NOT NULL REFERENCES user_accounts(id) ON DELETE CASCADE,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      module_key TEXT NOT NULL CHECK (module_key IN ('events', 'members')),
      default_href TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      PRIMARY KEY (user_id, organization_id, module_key)
    );

    CREATE TABLE IF NOT EXISTS user_saved_views (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES user_accounts(id) ON DELETE CASCADE,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      module_key TEXT NOT NULL CHECK (module_key IN ('events', 'members')),
      label TEXT NOT NULL,
      href TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_user_saved_views_scope
      ON user_saved_views (user_id, organization_id, module_key, created_at DESC);

    CREATE TABLE IF NOT EXISTS user_automation_presets (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES user_accounts(id) ON DELETE CASCADE,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      module_key TEXT NOT NULL CHECK (module_key IN ('events', 'members')),
      action_key TEXT NOT NULL CHECK (
        action_key IN (
          'events_reminders',
          'events_digest',
          'members_followup',
          'members_export'
        )
      ),
      label TEXT NOT NULL,
      href TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
      last_run_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_user_automation_presets_scope
      ON user_automation_presets (user_id, organization_id, module_key, active, updated_at DESC);
  `);

  db.prepare(
    [
      "UPDATE user_automation_presets",
      "SET href = '/workspace/eventos?view=radar', updated_at = datetime('now')",
      "WHERE action_key = 'events_reminders'",
      "  AND href = '/workspace/eventos?view=radar&quick=respond'",
    ].join(" "),
  ).run();
}

function ensureExperienceSchema(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS user_experience_preferences (
      user_id TEXT NOT NULL REFERENCES user_accounts(id) ON DELETE CASCADE,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      theme_mode TEXT NOT NULL DEFAULT 'light' CHECK (theme_mode IN ('light', 'dark')),
      updated_at TEXT NOT NULL,
      PRIMARY KEY (user_id, organization_id)
    );
  `);
}

function ensureBrandingAssetsSchema(db: DatabaseSync) {
  const brandingColumns = db
    .prepare("PRAGMA table_info(organization_branding)")
    .all() as Array<{ name: string }>;
  const existingColumns = new Set(brandingColumns.map((column) => column.name));

  if (!existingColumns.has("favicon_mark")) {
    db.exec(
      "ALTER TABLE organization_branding ADD COLUMN favicon_mark TEXT NOT NULL DEFAULT '';",
    );
  }

  if (!existingColumns.has("logo_mark_dark")) {
    db.exec(
      "ALTER TABLE organization_branding ADD COLUMN logo_mark_dark TEXT NOT NULL DEFAULT '';",
    );
  }

  if (!existingColumns.has("logo_horizontal_mark")) {
    db.exec(
      "ALTER TABLE organization_branding ADD COLUMN logo_horizontal_mark TEXT NOT NULL DEFAULT '';",
    );
  }

  if (!existingColumns.has("logo_horizontal_mark_dark")) {
    db.exec(
      "ALTER TABLE organization_branding ADD COLUMN logo_horizontal_mark_dark TEXT NOT NULL DEFAULT '';",
    );
  }

  if (!existingColumns.has("cover_image")) {
    db.exec(
      "ALTER TABLE organization_branding ADD COLUMN cover_image TEXT NOT NULL DEFAULT '';",
    );
  }

  if (!existingColumns.has("welcome_message")) {
    db.exec(
      "ALTER TABLE organization_branding ADD COLUMN welcome_message TEXT NOT NULL DEFAULT '';",
    );
  }

  if (!existingColumns.has("public_blurb")) {
    db.exec(
      "ALTER TABLE organization_branding ADD COLUMN public_blurb TEXT NOT NULL DEFAULT '';",
    );
  }

  if (!existingColumns.has("metadata_title")) {
    db.exec(
      "ALTER TABLE organization_branding ADD COLUMN metadata_title TEXT NOT NULL DEFAULT '';",
    );
  }

  if (!existingColumns.has("metadata_description")) {
    db.exec(
      "ALTER TABLE organization_branding ADD COLUMN metadata_description TEXT NOT NULL DEFAULT '';",
    );
  }

  if (!existingColumns.has("announcement_footer")) {
    db.exec(
      "ALTER TABLE organization_branding ADD COLUMN announcement_footer TEXT NOT NULL DEFAULT '';",
    );
  }

  if (!existingColumns.has("export_prefix")) {
    db.exec(
      "ALTER TABLE organization_branding ADD COLUMN export_prefix TEXT NOT NULL DEFAULT '';",
    );
  }

  if (!existingColumns.has("preset_key")) {
    db.exec(
      "ALTER TABLE organization_branding ADD COLUMN preset_key TEXT NOT NULL DEFAULT 'custom';",
    );
  }

  const settingsColumns = db
    .prepare("PRAGMA table_info(organization_settings)")
    .all() as Array<{ name: string }>;
  const existingSettingsColumns = new Set(settingsColumns.map((column) => column.name));

  if (!existingSettingsColumns.has("primary_domain")) {
    db.exec(
      "ALTER TABLE organization_settings ADD COLUMN primary_domain TEXT NOT NULL DEFAULT '';",
    );
  }

  if (!existingSettingsColumns.has("domain_aliases")) {
    db.exec(
      "ALTER TABLE organization_settings ADD COLUMN domain_aliases TEXT NOT NULL DEFAULT '';",
    );
  }

  if (!existingSettingsColumns.has("starter_pack")) {
    db.exec(
      "ALTER TABLE organization_settings ADD COLUMN starter_pack TEXT NOT NULL DEFAULT 'church-media';",
    );
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS branding_revisions (
      id TEXT PRIMARY KEY,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      actor_user_id TEXT REFERENCES user_accounts(id) ON DELETE SET NULL,
      actor_name TEXT NOT NULL,
      summary TEXT NOT NULL,
      snapshot_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_branding_revisions_scope
      ON branding_revisions (organization_id, created_at DESC);
  `);

  backfillBrandingAndSettingsDefaults(db);
}

function ensureProductionRolloutSchema(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS tenant_domains (
      id TEXT PRIMARY KEY,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      host TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('primary', 'alias', 'landing')),
      verification_method TEXT NOT NULL CHECK (verification_method IN ('cname', 'txt', 'manual')),
      verification_value TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('pending', 'verified', 'live')),
      ssl_status TEXT NOT NULL CHECK (ssl_status IN ('not_requested', 'pending', 'active', 'failed')),
      verified_at TEXT,
      last_checked_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE(host)
    );

    CREATE INDEX IF NOT EXISTS idx_tenant_domains_scope
      ON tenant_domains (organization_id, role, status, updated_at DESC);

    CREATE TABLE IF NOT EXISTS delivery_channels (
      id TEXT PRIMARY KEY,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      channel TEXT NOT NULL CHECK (channel IN ('email', 'whatsapp', 'internal')),
      provider_key TEXT NOT NULL,
      from_name TEXT NOT NULL,
      from_address TEXT NOT NULL,
      webhook_url TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL CHECK (status IN ('draft', 'ready', 'live', 'error')),
      notes TEXT NOT NULL DEFAULT '',
      last_tested_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE(organization_id, channel)
    );

    CREATE INDEX IF NOT EXISTS idx_delivery_channels_scope
      ON delivery_channels (organization_id, channel, status, updated_at DESC);

    CREATE TABLE IF NOT EXISTS delivery_attempts (
      id TEXT PRIMARY KEY,
      notification_job_id TEXT NOT NULL REFERENCES notification_jobs(id) ON DELETE CASCADE,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      channel TEXT NOT NULL CHECK (channel IN ('email', 'whatsapp', 'internal')),
      provider_key TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('sent', 'failed', 'sandbox')),
      request_summary TEXT NOT NULL,
      response_summary TEXT NOT NULL,
      external_reference TEXT,
      created_at TEXT NOT NULL,
      processed_at TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_delivery_attempts_scope
      ON delivery_attempts (organization_id, channel, created_at DESC);

    CREATE TABLE IF NOT EXISTS rollout_events (
      id TEXT PRIMARY KEY,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      actor_user_id TEXT REFERENCES user_accounts(id) ON DELETE SET NULL,
      actor_name TEXT NOT NULL,
      event_key TEXT NOT NULL,
      summary TEXT NOT NULL,
      metadata_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_rollout_events_scope
      ON rollout_events (organization_id, created_at DESC);

    CREATE TABLE IF NOT EXISTS backup_snapshots (
      id TEXT PRIMARY KEY,
      requested_by_user_id TEXT NOT NULL REFERENCES user_accounts(id) ON DELETE RESTRICT,
      requested_by_name TEXT NOT NULL,
      environment TEXT NOT NULL,
      file_name TEXT NOT NULL,
      file_path TEXT NOT NULL,
      size_bytes INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL CHECK (status IN ('completed', 'failed')),
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_backup_snapshots_created
      ON backup_snapshots (created_at DESC);
  `);

  backfillProductionRolloutDefaults(db);
}

function ensureIdentityAccessSchema(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS auth_identity_providers (
      id TEXT PRIMARY KEY,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      provider_key TEXT NOT NULL,
      label TEXT NOT NULL,
      mode TEXT NOT NULL CHECK (mode IN ('draft', 'configured', 'live')),
      issuer_url TEXT NOT NULL DEFAULT '',
      client_id TEXT NOT NULL DEFAULT '',
      metadata_json TEXT NOT NULL DEFAULT '{}',
      last_tested_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE(organization_id, provider_key)
    );

    CREATE TABLE IF NOT EXISTS auth_session_policies (
      organization_id TEXT PRIMARY KEY REFERENCES organizations(id) ON DELETE CASCADE,
      absolute_timeout_minutes INTEGER NOT NULL DEFAULT 720,
      idle_timeout_minutes INTEGER NOT NULL DEFAULT 120,
      rotate_on_org_switch INTEGER NOT NULL DEFAULT 1 CHECK (rotate_on_org_switch IN (0, 1)),
      enforce_ip_pin INTEGER NOT NULL DEFAULT 0 CHECK (enforce_ip_pin IN (0, 1)),
      secure_cookie_policy TEXT NOT NULL DEFAULT 'environment' CHECK (secure_cookie_policy IN ('environment', 'always')),
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS auth_invites (
      id TEXT PRIMARY KEY,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      email TEXT NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('admin', 'coordinator', 'member')),
      provider_key TEXT NOT NULL,
      token_hash TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('pending', 'accepted', 'revoked', 'expired')),
      invited_by_user_id TEXT REFERENCES user_accounts(id) ON DELETE SET NULL,
      invited_by_name TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      accepted_user_id TEXT REFERENCES user_accounts(id) ON DELETE SET NULL,
      accepted_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_auth_invites_scope
      ON auth_invites (organization_id, status, created_at DESC);

    CREATE TABLE IF NOT EXISTS password_reset_requests (
      id TEXT PRIMARY KEY,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES user_accounts(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('pending', 'completed', 'revoked', 'expired')),
      requested_by_user_id TEXT REFERENCES user_accounts(id) ON DELETE SET NULL,
      requested_by_name TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      completed_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_password_reset_requests_scope
      ON password_reset_requests (organization_id, status, created_at DESC);
  `);

  backfillIdentityAccessDefaults(db);
}

function backfillIdentityAccessDefaults(db: DatabaseSync) {
  const organizations = db
    .prepare(
      [
        "SELECT o.id, b.app_name",
        "FROM organizations o",
        "INNER JOIN organization_branding b ON b.organization_id = o.id",
      ].join(" "),
    )
    .all() as Array<{ id: string; app_name: string }>;

  for (const organization of organizations) {
    const existingProviders = db
      .prepare(
        "SELECT provider_key FROM auth_identity_providers WHERE organization_id = ?",
      )
      .all(organization.id) as Array<{ provider_key: string }>;
    const providerSet = new Set(existingProviders.map((provider) => provider.provider_key));
    const defaultProviders = [
      {
        providerKey: "local_password",
        label: `${organization.app_name} Credentials`,
        mode: "live",
        issuerUrl: "",
        clientId: "",
        metadataJson: JSON.stringify({ capabilities: ["invite", "reset"] }),
      },
      {
        providerKey: "oidc",
        label: "OIDC / SSO",
        mode: "draft",
        issuerUrl: "",
        clientId: "",
        metadataJson: JSON.stringify({ capabilities: ["sso", "jit"] }),
      },
      {
        providerKey: "google_workspace",
        label: "Google Workspace",
        mode: "draft",
        issuerUrl: "https://accounts.google.com",
        clientId: "",
        metadataJson: JSON.stringify({ capabilities: ["sso"] }),
      },
    ] as const;

    for (const provider of defaultProviders) {
      if (providerSet.has(provider.providerKey)) {
        continue;
      }

      db.prepare(
        [
          "INSERT INTO auth_identity_providers (",
          "  id, organization_id, provider_key, label, mode, issuer_url, client_id, metadata_json,",
          "  last_tested_at, created_at, updated_at",
          ") VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, datetime('now'), datetime('now'))",
        ].join(" "),
      ).run(
        `idprov_${randomUUID()}`,
        organization.id,
        provider.providerKey,
        provider.label,
        provider.mode,
        provider.issuerUrl,
        provider.clientId,
        provider.metadataJson,
      );
    }

    const existingPolicy = db
      .prepare("SELECT organization_id FROM auth_session_policies WHERE organization_id = ?")
      .get(organization.id) as { organization_id: string } | undefined;

    if (!existingPolicy) {
      db.prepare(
        [
          "INSERT INTO auth_session_policies (",
          "  organization_id, absolute_timeout_minutes, idle_timeout_minutes, rotate_on_org_switch,",
          "  enforce_ip_pin, secure_cookie_policy, updated_at",
          ") VALUES (?, 720, 120, 1, 0, 'environment', datetime('now'))",
        ].join(" "),
      ).run(organization.id);
    }
  }
}

function ensurePlatformGrowthSchema(db: DatabaseSync) {
  const notificationColumns = db
    .prepare("PRAGMA table_info(notification_jobs)")
    .all() as Array<{ name: string }>;
  const notificationColumnSet = new Set(notificationColumns.map((column) => column.name));

  if (!notificationColumnSet.has("attempt_count")) {
    db.exec(
      "ALTER TABLE notification_jobs ADD COLUMN attempt_count INTEGER NOT NULL DEFAULT 0;",
    );
  }

  if (!notificationColumnSet.has("next_retry_at")) {
    db.exec("ALTER TABLE notification_jobs ADD COLUMN next_retry_at TEXT;");
  }

  if (!notificationColumnSet.has("last_error")) {
    db.exec("ALTER TABLE notification_jobs ADD COLUMN last_error TEXT;");
  }

  if (!notificationColumnSet.has("external_reference")) {
    db.exec("ALTER TABLE notification_jobs ADD COLUMN external_reference TEXT;");
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS delivery_automation_rules (
      id TEXT PRIMARY KEY,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      label TEXT NOT NULL,
      event_key TEXT NOT NULL,
      channel TEXT NOT NULL CHECK (channel IN ('email', 'whatsapp', 'internal')),
      cadence_key TEXT NOT NULL CHECK (cadence_key IN ('hourly', 'daily', 'weekly')),
      target_href TEXT NOT NULL,
      payload_template TEXT NOT NULL,
      enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0, 1)),
      last_run_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_delivery_automation_rules_scope
      ON delivery_automation_rules (organization_id, enabled, updated_at DESC);

    CREATE TABLE IF NOT EXISTS delivery_webhook_events (
      id TEXT PRIMARY KEY,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      delivery_channel_id TEXT REFERENCES delivery_channels(id) ON DELETE SET NULL,
      provider_key TEXT NOT NULL,
      event_type TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('received', 'processed', 'ignored')),
      external_reference TEXT,
      payload_json TEXT NOT NULL,
      received_at TEXT NOT NULL,
      processed_at TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_delivery_webhook_events_scope
      ON delivery_webhook_events (organization_id, received_at DESC);

    CREATE TABLE IF NOT EXISTS onboarding_runs (
      id TEXT PRIMARY KEY,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      status TEXT NOT NULL CHECK (status IN ('draft', 'active', 'completed')),
      current_phase TEXT NOT NULL,
      completion_percent INTEGER NOT NULL DEFAULT 0,
      started_at TEXT NOT NULL,
      completed_at TEXT,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS onboarding_step_progress (
      id TEXT PRIMARY KEY,
      onboarding_run_id TEXT NOT NULL REFERENCES onboarding_runs(id) ON DELETE CASCADE,
      step_key TEXT NOT NULL,
      label TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('todo', 'doing', 'done')),
      owner_label TEXT NOT NULL,
      completed_at TEXT,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_onboarding_step_progress_scope
      ON onboarding_step_progress (onboarding_run_id, updated_at DESC);

    CREATE TABLE IF NOT EXISTS onboarding_import_batches (
      id TEXT PRIMARY KEY,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      kind TEXT NOT NULL CHECK (kind IN ('members', 'teams')),
      status TEXT NOT NULL CHECK (status IN ('queued', 'processed', 'failed')),
      source_summary TEXT NOT NULL,
      created_by_user_id TEXT REFERENCES user_accounts(id) ON DELETE SET NULL,
      created_by_name TEXT NOT NULL,
      total_rows INTEGER NOT NULL DEFAULT 0,
      imported_rows INTEGER NOT NULL DEFAULT 0,
      failed_rows INTEGER NOT NULL DEFAULT 0,
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      processed_at TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_onboarding_import_batches_scope
      ON onboarding_import_batches (organization_id, created_at DESC);

    CREATE TABLE IF NOT EXISTS public_api_clients (
      id TEXT PRIMARY KEY,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      label TEXT NOT NULL,
      token_hash TEXT NOT NULL,
      token_preview TEXT NOT NULL,
      scopes_csv TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('active', 'revoked')),
      last_used_at TEXT,
      created_by_user_id TEXT REFERENCES user_accounts(id) ON DELETE SET NULL,
      created_by_name TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_public_api_clients_scope
      ON public_api_clients (organization_id, status, created_at DESC);

    CREATE TABLE IF NOT EXISTS tenant_webhook_subscriptions (
      id TEXT PRIMARY KEY,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      label TEXT NOT NULL,
      target_url TEXT NOT NULL,
      secret_hash TEXT NOT NULL,
      secret_preview TEXT NOT NULL,
      event_keys_csv TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('active', 'paused')),
      last_delivered_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_tenant_webhook_subscriptions_scope
      ON tenant_webhook_subscriptions (organization_id, status, updated_at DESC);

    CREATE TABLE IF NOT EXISTS calendar_integrations (
      id TEXT PRIMARY KEY,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      label TEXT NOT NULL,
      provider_key TEXT NOT NULL CHECK (provider_key IN ('ics', 'google', 'outlook')),
      feed_token TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('active', 'paused')),
      last_synced_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_calendar_integrations_scope
      ON calendar_integrations (organization_id, status, updated_at DESC);

    CREATE TABLE IF NOT EXISTS bi_export_snapshots (
      id TEXT PRIMARY KEY,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      requested_by_user_id TEXT REFERENCES user_accounts(id) ON DELETE SET NULL,
      requested_by_name TEXT NOT NULL,
      kind TEXT NOT NULL CHECK (kind IN ('ops', 'adoption', 'delivery')),
      status TEXT NOT NULL CHECK (status IN ('queued', 'completed')),
      file_name TEXT,
      created_at TEXT NOT NULL,
      completed_at TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_bi_export_snapshots_scope
      ON bi_export_snapshots (organization_id, created_at DESC);

    CREATE TABLE IF NOT EXISTS observability_signals (
      id TEXT PRIMARY KEY,
      organization_id TEXT REFERENCES organizations(id) ON DELETE SET NULL,
      level TEXT NOT NULL CHECK (level IN ('info', 'warning', 'error')),
      source TEXT NOT NULL,
      summary TEXT NOT NULL,
      metadata_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_observability_signals_scope
      ON observability_signals (created_at DESC);

    CREATE TABLE IF NOT EXISTS tenant_quotas (
      organization_id TEXT PRIMARY KEY REFERENCES organizations(id) ON DELETE CASCADE,
      max_members INTEGER NOT NULL DEFAULT 150,
      max_events_per_month INTEGER NOT NULL DEFAULT 120,
      max_api_clients INTEGER NOT NULL DEFAULT 5,
      max_webhooks INTEGER NOT NULL DEFAULT 10,
      max_storage_mb INTEGER NOT NULL DEFAULT 512,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS billing_profiles (
      organization_id TEXT PRIMARY KEY REFERENCES organizations(id) ON DELETE CASCADE,
      plan_key TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('trial', 'active', 'past_due')),
      trial_ends_at TEXT,
      renewal_at TEXT,
      seats_included INTEGER NOT NULL DEFAULT 25,
      price_label TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS incident_records (
      id TEXT PRIMARY KEY,
      organization_id TEXT REFERENCES organizations(id) ON DELETE SET NULL,
      severity TEXT NOT NULL CHECK (severity IN ('sev1', 'sev2', 'sev3')),
      title TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('open', 'mitigated', 'resolved')),
      owner_name TEXT NOT NULL,
      summary TEXT NOT NULL,
      started_at TEXT NOT NULL,
      resolved_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_incident_records_scope
      ON incident_records (status, updated_at DESC);

    CREATE TABLE IF NOT EXISTS feature_flags (
      id TEXT PRIMARY KEY,
      organization_id TEXT REFERENCES organizations(id) ON DELETE CASCADE,
      key TEXT NOT NULL,
      label TEXT NOT NULL,
      scope TEXT NOT NULL CHECK (scope IN ('platform', 'tenant')),
      enabled INTEGER NOT NULL DEFAULT 0 CHECK (enabled IN (0, 1)),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_feature_flags_scope
      ON feature_flags (scope, organization_id, key);

    CREATE TABLE IF NOT EXISTS release_controls (
      id TEXT PRIMARY KEY,
      channel_key TEXT NOT NULL UNIQUE,
      version_label TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('draft', 'active', 'rollback')),
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  backfillPlatformGrowthDefaults(db);
}

function ensureExternalProductionCycleSchema(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS external_service_profiles (
      id TEXT PRIMARY KEY,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      service_type TEXT NOT NULL CHECK (
        service_type IN (
          'database',
          'storage',
          'queue',
          'deploy',
          'observability',
          'auth',
          'email',
          'whatsapp'
        )
      ),
      provider_key TEXT NOT NULL,
      label TEXT NOT NULL,
      mode TEXT NOT NULL CHECK (mode IN ('local', 'managed', 'hybrid')),
      status TEXT NOT NULL CHECK (status IN ('draft', 'ready', 'live', 'error')),
      endpoint TEXT NOT NULL DEFAULT '',
      configuration_json TEXT NOT NULL DEFAULT '{}',
      last_validated_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_external_service_profiles_scope
      ON external_service_profiles (organization_id, service_type);

    CREATE TABLE IF NOT EXISTS deployment_runs (
      id TEXT PRIMARY KEY,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      environment_key TEXT NOT NULL CHECK (environment_key IN ('staging', 'production')),
      target_label TEXT NOT NULL,
      version_label TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('planned', 'running', 'succeeded', 'rollback')),
      notes TEXT NOT NULL DEFAULT '',
      triggered_by_name TEXT NOT NULL,
      created_at TEXT NOT NULL,
      deployed_at TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_deployment_runs_scope
      ON deployment_runs (organization_id, created_at DESC);

    CREATE TABLE IF NOT EXISTS security_guardrails (
      organization_id TEXT PRIMARY KEY REFERENCES organizations(id) ON DELETE CASCADE,
      allow_magic_links INTEGER NOT NULL DEFAULT 1 CHECK (allow_magic_links IN (0, 1)),
      require_mfa_for_admins INTEGER NOT NULL DEFAULT 0 CHECK (require_mfa_for_admins IN (0, 1)),
      require_mfa_for_platform INTEGER NOT NULL DEFAULT 1 CHECK (require_mfa_for_platform IN (0, 1)),
      webhook_signing_required INTEGER NOT NULL DEFAULT 1 CHECK (webhook_signing_required IN (0, 1)),
      strict_domain_allowlist INTEGER NOT NULL DEFAULT 0 CHECK (strict_domain_allowlist IN (0, 1)),
      session_absolute_minutes INTEGER NOT NULL DEFAULT 720,
      session_idle_minutes INTEGER NOT NULL DEFAULT 120,
      domain_allowlist_csv TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS access_events (
      id TEXT PRIMARY KEY,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      actor_email TEXT NOT NULL,
      event_type TEXT NOT NULL CHECK (
        event_type IN ('password_sign_in', 'organization_switch', 'invite_accepted', 'password_reset', 'magic_link')
      ),
      risk_level TEXT NOT NULL CHECK (risk_level IN ('low', 'medium', 'high')),
      ip_address TEXT NOT NULL DEFAULT 'unknown',
      user_agent TEXT NOT NULL DEFAULT 'unknown',
      summary TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_access_events_scope
      ON access_events (organization_id, created_at DESC);

    CREATE TABLE IF NOT EXISTS commercial_lifecycles (
      organization_id TEXT PRIMARY KEY REFERENCES organizations(id) ON DELETE CASCADE,
      lifecycle_stage TEXT NOT NULL CHECK (
        lifecycle_stage IN ('lead', 'trial', 'implementation', 'live', 'expansion', 'risk')
      ),
      trial_ends_at TEXT,
      go_live_target_at TEXT,
      go_live_at TEXT,
      csm_owner_name TEXT NOT NULL,
      billing_status TEXT NOT NULL CHECK (billing_status IN ('trial', 'active', 'past_due')),
      plan_tier TEXT NOT NULL,
      contract_status TEXT NOT NULL CHECK (contract_status IN ('draft', 'signed', 'renewal_due')),
      health_score INTEGER NOT NULL DEFAULT 70,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS outbound_webhook_deliveries (
      id TEXT PRIMARY KEY,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      subscription_id TEXT REFERENCES tenant_webhook_subscriptions(id) ON DELETE SET NULL,
      event_key TEXT NOT NULL,
      target_url TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('sent', 'failed', 'sandbox')),
      response_summary TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_outbound_webhook_deliveries_scope
      ON outbound_webhook_deliveries (organization_id, created_at DESC);

    CREATE TABLE IF NOT EXISTS support_playbooks (
      id TEXT PRIMARY KEY,
      organization_id TEXT REFERENCES organizations(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      area_key TEXT NOT NULL CHECK (area_key IN ('delivery', 'security', 'go_live', 'mobile', 'billing')),
      severity TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high')),
      checklist_text TEXT NOT NULL DEFAULT '',
      owner_name TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('draft', 'active')),
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_support_playbooks_scope
      ON support_playbooks (organization_id, area_key, title);

    CREATE TABLE IF NOT EXISTS support_cases (
      id TEXT PRIMARY KEY,
      organization_id TEXT REFERENCES organizations(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      channel TEXT NOT NULL CHECK (channel IN ('email', 'whatsapp', 'internal')),
      priority TEXT NOT NULL CHECK (priority IN ('p1', 'p2', 'p3')),
      status TEXT NOT NULL CHECK (status IN ('open', 'monitoring', 'closed')),
      owner_name TEXT NOT NULL,
      summary TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_support_cases_scope
      ON support_cases (organization_id, status, updated_at DESC);
  `);

  backfillExternalProductionCycleDefaults(db);
}

function backfillExternalProductionCycleDefaults(db: DatabaseSync) {
  const organizations = db
    .prepare(
      [
        "SELECT",
        "  o.id, o.slug, o.name,",
        "  b.app_name,",
        "  s.primary_domain, s.support_email,",
        "  bp.status AS billing_status, bp.plan_key",
        "FROM organizations o",
        "INNER JOIN organization_branding b ON b.organization_id = o.id",
        "INNER JOIN organization_settings s ON s.organization_id = o.id",
        "LEFT JOIN billing_profiles bp ON bp.organization_id = o.id",
      ].join(" "),
    )
    .all() as Array<{
    id: string;
    slug: string;
    name: string;
    app_name: string;
    primary_domain: string;
    support_email: string;
    billing_status: "trial" | "active" | "past_due" | null;
    plan_key: string | null;
  }>;

  for (const organization of organizations) {
    const existingProfiles = db
      .prepare(
        "SELECT service_type FROM external_service_profiles WHERE organization_id = ?",
      )
      .all(organization.id) as Array<{ service_type: string }>;
    const profileSet = new Set(existingProfiles.map((row) => row.service_type));
    const profileDefaults: Array<{
      serviceType: string;
      providerKey: string;
      label: string;
      mode: "local" | "managed" | "hybrid";
      status: "draft" | "ready" | "live" | "error";
      endpoint: string;
      configurationJson: string;
    }> = [
      {
        serviceType: "database",
        providerKey: "sqlite-local",
        label: "Database runtime",
        mode: "local",
        status: "ready",
        endpoint: "file://storage/greenfield.sqlite",
        configurationJson: JSON.stringify({ strategy: "local-first" }),
      },
      {
        serviceType: "storage",
        providerKey: "filesystem-local",
        label: "Branding and exports",
        mode: "local",
        status: "ready",
        endpoint: "file://storage",
        configurationJson: JSON.stringify({ buckets: ["branding", "exports"] }),
      },
      {
        serviceType: "queue",
        providerKey: "in-process",
        label: "Background jobs",
        mode: "local",
        status: "ready",
        endpoint: "worker://in-process",
        configurationJson: JSON.stringify({ retryPolicy: "basic" }),
      },
      {
        serviceType: "deploy",
        providerKey: "manual-next",
        label: "Application deploy",
        mode: "hybrid",
        status: "draft",
        endpoint: organization.primary_domain || "staging.local",
        configurationJson: JSON.stringify({ strategy: "manual rollout" }),
      },
      {
        serviceType: "observability",
        providerKey: "local-signals",
        label: "Observability sink",
        mode: "local",
        status: "ready",
        endpoint: "internal://observability",
        configurationJson: JSON.stringify({ source: "sqlite + internal signals" }),
      },
      {
        serviceType: "auth",
        providerKey: "local-password",
        label: "Tenant identity",
        mode: "local",
        status: "ready",
        endpoint: "internal://auth",
        configurationJson: JSON.stringify({ providers: ["local_password"] }),
      },
      {
        serviceType: "email",
        providerKey: "sandbox-email",
        label: "Email delivery",
        mode: "hybrid",
        status: "ready",
        endpoint: organization.support_email,
        configurationJson: JSON.stringify({ provider: "sandbox-email" }),
      },
      {
        serviceType: "whatsapp",
        providerKey: "sandbox-whatsapp",
        label: "WhatsApp delivery",
        mode: "hybrid",
        status: "draft",
        endpoint: "+55 11 4000-0000",
        configurationJson: JSON.stringify({ provider: "sandbox-whatsapp" }),
      },
    ];

    for (const {
      serviceType,
      providerKey,
      label,
      mode,
      status,
      endpoint,
      configurationJson,
    } of profileDefaults) {
      if (profileSet.has(serviceType)) {
        continue;
      }

      db.prepare(
        [
          "INSERT INTO external_service_profiles (",
          "  id, organization_id, service_type, provider_key, label, mode, status, endpoint, configuration_json,",
          "  last_validated_at, created_at, updated_at",
          ") VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))",
        ].join(" "),
      ).run(
        `svc_${randomUUID()}`,
        organization.id,
        serviceType,
        providerKey,
        label,
        mode,
        status,
        endpoint,
        configurationJson,
        status === "ready" || status === "live" ? new Date().toISOString() : null,
      );
    }

    const existingGuardrail = db
      .prepare("SELECT organization_id FROM security_guardrails WHERE organization_id = ?")
      .get(organization.id) as { organization_id: string } | undefined;

    if (!existingGuardrail) {
      db.prepare(
        [
          "INSERT INTO security_guardrails (",
          "  organization_id, allow_magic_links, require_mfa_for_admins, require_mfa_for_platform,",
          "  webhook_signing_required, strict_domain_allowlist, session_absolute_minutes, session_idle_minutes,",
          "  domain_allowlist_csv, updated_at",
          ") VALUES (?, 1, 0, 1, 1, 0, 720, 120, ?, datetime('now'))",
        ].join(" "),
      ).run(organization.id, organization.primary_domain || "");
    }

    const existingCommercial = db
      .prepare("SELECT organization_id FROM commercial_lifecycles WHERE organization_id = ?")
      .get(organization.id) as { organization_id: string } | undefined;

    if (!existingCommercial) {
      db.prepare(
        [
          "INSERT INTO commercial_lifecycles (",
          "  organization_id, lifecycle_stage, trial_ends_at, go_live_target_at, go_live_at, csm_owner_name,",
          "  billing_status, plan_tier, contract_status, health_score, updated_at",
          ") VALUES (?, ?, datetime('now', '+21 days'), datetime('now', '+14 days'), NULL, ?, ?, ?, 'draft', 74, datetime('now'))",
        ].join(" "),
      ).run(
        organization.id,
        organization.billing_status === "active" ? "implementation" : "trial",
        "Equipe Growth",
        organization.billing_status ?? "trial",
        organization.plan_key ?? "growth-trial",
      );
    }

    const existingDeployments = db
      .prepare("SELECT id FROM deployment_runs WHERE organization_id = ?")
      .all(organization.id) as Array<{ id: string }>;

    if (!existingDeployments.length) {
      db.prepare(
        [
          "INSERT INTO deployment_runs (",
          "  id, organization_id, environment_key, target_label, version_label, status, notes, triggered_by_name, created_at, deployed_at",
          ") VALUES (?, ?, 'staging', 'Internal preview', '2026.03-staging', 'succeeded', 'Baseline staging provisionado.', 'Platform Ops', datetime('now'), datetime('now'))",
        ].join(" "),
      ).run(`deploy_${randomUUID()}`, organization.id);

      db.prepare(
        [
          "INSERT INTO deployment_runs (",
          "  id, organization_id, environment_key, target_label, version_label, status, notes, triggered_by_name, created_at, deployed_at",
          ") VALUES (?, ?, 'production', 'Customer rollout', '2026.03-candidate', 'planned', 'Pronto para o primeiro go-live externo.', 'Platform Ops', datetime('now'), NULL)",
        ].join(" "),
      ).run(`deploy_${randomUUID()}`, organization.id);
    }

    const playbooks = db
      .prepare("SELECT area_key FROM support_playbooks WHERE organization_id = ?")
      .all(organization.id) as Array<{ area_key: string }>;
    const playbookSet = new Set(playbooks.map((row) => row.area_key));
    const playbookDefaults = [
      ["delivery", "Falha de delivery", "high", "1. Validar provider\n2. Reenfileirar falhas\n3. Conferir webhook de status", "Ops Core"],
      ["security", "Acesso suspeito", "high", "1. Revisar access events\n2. Rotacionar sessão\n3. Revisar allowlist e MFA", "Security"],
      ["go_live", "Go-live do tenant", "medium", "1. Confirmar domínio\n2. Validar branding\n3. Testar primeiro convite", "CSM"],
      ["mobile", "Mobile readiness", "medium", "1. Validar inbox\n2. Verificar calendário\n3. Testar PWA e manifest", "Product"],
      ["billing", "Billing e expansão", "low", "1. Revisar trial\n2. Ajustar plano\n3. Registrar renovação", "RevOps"],
    ] as const;

    for (const [areaKey, title, severity, checklistText, ownerName] of playbookDefaults) {
      if (playbookSet.has(areaKey)) {
        continue;
      }

      db.prepare(
        [
          "INSERT INTO support_playbooks (",
          "  id, organization_id, title, area_key, severity, checklist_text, owner_name, status, updated_at",
          ") VALUES (?, ?, ?, ?, ?, ?, ?, 'active', datetime('now'))",
        ].join(" "),
      ).run(
        `playbook_${randomUUID()}`,
        organization.id,
        title,
        areaKey,
        severity,
        checklistText,
        ownerName,
      );
    }
  }
}

function backfillPlatformGrowthDefaults(db: DatabaseSync) {
  const organizations = db
    .prepare(
      [
        "SELECT",
        "  o.id, o.slug, o.name,",
        "  b.app_name,",
        "  s.starter_pack,",
        "  COUNT(DISTINCT CASE WHEN om.role = 'admin' THEN om.id END) AS admin_count,",
        "  COUNT(DISTINCT m.id) AS member_count,",
        "  COUNT(DISTINCT e.id) AS event_count",
        "FROM organizations o",
        "INNER JOIN organization_branding b ON b.organization_id = o.id",
        "INNER JOIN organization_settings s ON s.organization_id = o.id",
        "LEFT JOIN organization_memberships om ON om.organization_id = o.id",
        "LEFT JOIN members m ON m.organization_id = o.id",
        "LEFT JOIN events e ON e.organization_id = o.id",
        "GROUP BY o.id, o.slug, o.name, b.app_name, s.starter_pack",
      ].join(" "),
    )
    .all() as Array<{
    id: string;
    slug: string;
    name: string;
    app_name: string;
    starter_pack: string;
    admin_count: number;
    member_count: number;
    event_count: number;
  }>;

  for (const organization of organizations) {
    const existingRules = db
      .prepare("SELECT event_key FROM delivery_automation_rules WHERE organization_id = ?")
      .all(organization.id) as Array<{ event_key: string }>;
    const ruleSet = new Set(existingRules.map((rule) => rule.event_key));
    const rules = [
      {
        eventKey: "assignment_pending",
        label: "Lembretes de confirmacao",
        channel: "whatsapp",
        cadenceKey: "daily",
        targetHref: "/workspace/eventos?view=radar&quick=respond",
        payloadTemplate: "Disparar lembretes para confirmacoes abertas.",
      },
      {
        eventKey: "delivery_digest",
        label: "Digest operacional",
        channel: "email",
        cadenceKey: "weekly",
        targetHref: "/workspace/eventos?view=radar",
        payloadTemplate: "Consolidar riscos de agenda, gaps e respostas pendentes.",
      },
      {
        eventKey: "roster_attention",
        label: "Follow-up de roster",
        channel: "internal",
        cadenceKey: "weekly",
        targetHref: "/workspace/membros?view=roster&quick=attention",
        payloadTemplate: "Avisar coordenacao sobre perfis criticos do roster.",
      },
    ] as const;

    for (const rule of rules) {
      if (ruleSet.has(rule.eventKey)) {
        continue;
      }

      db.prepare(
        [
          "INSERT INTO delivery_automation_rules (",
          "  id, organization_id, label, event_key, channel, cadence_key, target_href, payload_template,",
          "  enabled, last_run_at, created_at, updated_at",
          ") VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, NULL, datetime('now'), datetime('now'))",
        ].join(" "),
      ).run(
        `arule_${randomUUID()}`,
        organization.id,
        rule.label,
        rule.eventKey,
        rule.channel,
        rule.cadenceKey,
        rule.targetHref,
        rule.payloadTemplate,
      );
    }

    const existingCalendar = db
      .prepare("SELECT id FROM calendar_integrations WHERE organization_id = ?")
      .get(organization.id) as { id: string } | undefined;

    if (!existingCalendar) {
      db.prepare(
        [
          "INSERT INTO calendar_integrations (",
          "  id, organization_id, label, provider_key, feed_token, status, last_synced_at, created_at, updated_at",
          ") VALUES (?, ?, ?, 'ics', ?, 'active', NULL, datetime('now'), datetime('now'))",
        ].join(" "),
      ).run(
        `cal_${randomUUID()}`,
        organization.id,
        `${organization.app_name} ICS`,
        `feed_${randomUUID()}`,
      );
    }

    const existingQuota = db
      .prepare("SELECT organization_id FROM tenant_quotas WHERE organization_id = ?")
      .get(organization.id) as { organization_id: string } | undefined;

    if (!existingQuota) {
      db.prepare(
        [
          "INSERT INTO tenant_quotas (",
          "  organization_id, max_members, max_events_per_month, max_api_clients, max_webhooks, max_storage_mb, updated_at",
          ") VALUES (?, 150, 120, 5, 10, 512, datetime('now'))",
        ].join(" "),
      ).run(organization.id);
    }

    const existingBilling = db
      .prepare("SELECT organization_id FROM billing_profiles WHERE organization_id = ?")
      .get(organization.id) as { organization_id: string } | undefined;

    if (!existingBilling) {
      db.prepare(
        [
          "INSERT INTO billing_profiles (",
          "  organization_id, plan_key, status, trial_ends_at, renewal_at, seats_included, price_label, updated_at",
          ") VALUES (?, 'growth-trial', 'trial', datetime('now', '+21 days'), datetime('now', '+30 days'), 25, 'Trial 21d', datetime('now'))",
        ].join(" "),
      ).run(organization.id);
    }

    const existingRun = db
      .prepare("SELECT id FROM onboarding_runs WHERE organization_id = ?")
      .get(organization.id) as { id: string } | undefined;

    if (!existingRun) {
      const runId = `onboard_${randomUUID()}`;
      const steps = [
        {
          stepKey: "branding_ready",
          label: "Branding base configurado",
          status: "done",
          ownerLabel: "Brand owner",
        },
        {
          stepKey: "access_admin",
          label: "Primeiro admin do tenant",
          status: organization.admin_count > 0 ? "done" : "todo",
          ownerLabel: "Admin",
        },
        {
          stepKey: "delivery_channels",
          label: "Canais de entrega revisados",
          status: "done",
          ownerLabel: "Operacao",
        },
        {
          stepKey: "import_roster",
          label: "Roster inicial importado",
          status: organization.member_count > 0 ? "done" : "doing",
          ownerLabel: "People ops",
        },
        {
          stepKey: "starter_pack",
          label: "Starter pack aplicado",
          status: organization.starter_pack ? "done" : "todo",
          ownerLabel: "PO",
        },
        {
          stepKey: "first_event",
          label: "Primeiro evento na agenda",
          status: organization.event_count > 0 ? "done" : "todo",
          ownerLabel: "Coordenacao",
        },
      ] as const;
      const completed = steps.filter((step) => step.status === "done").length;
      const percent = Math.round((completed / steps.length) * 100);
      const status = completed === steps.length ? "completed" : "active";

      db.prepare(
        [
          "INSERT INTO onboarding_runs (",
          "  id, organization_id, status, current_phase, completion_percent, started_at, completed_at, updated_at",
          ") VALUES (?, ?, ?, ?, ?, datetime('now'), ?, datetime('now'))",
        ].join(" "),
      ).run(
        runId,
        organization.id,
        status,
        status === "completed" ? "go-live" : "activation",
        percent,
        status === "completed" ? new Date().toISOString() : null,
      );

      for (const step of steps) {
        db.prepare(
          [
            "INSERT INTO onboarding_step_progress (",
            "  id, onboarding_run_id, step_key, label, status, owner_label, completed_at, updated_at",
            ") VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))",
          ].join(" "),
        ).run(
          `ostep_${randomUUID()}`,
          runId,
          step.stepKey,
          step.label,
          step.status,
          step.ownerLabel,
          step.status === "done" ? new Date().toISOString() : null,
        );
      }
    }
  }

  const releaseRows = db
    .prepare("SELECT channel_key FROM release_controls")
    .all() as Array<{ channel_key: string }>;
  const releaseSet = new Set(releaseRows.map((row) => row.channel_key));

  if (!releaseSet.has("stable")) {
    db.prepare(
      [
        "INSERT INTO release_controls (",
        "  id, channel_key, version_label, status, notes, created_at, updated_at",
        ") VALUES (?, 'stable', '2026.03-core', 'active', 'Canal estavel padrao da plataforma.', datetime('now'), datetime('now'))",
      ].join(" "),
    ).run(`rel_${randomUUID()}`);
  }

  if (!releaseSet.has("canary")) {
    db.prepare(
      [
        "INSERT INTO release_controls (",
        "  id, channel_key, version_label, status, notes, created_at, updated_at",
        ") VALUES (?, 'canary', '2026.03-next', 'draft', 'Canal de teste para flags e rollout gradual.', datetime('now'), datetime('now'))",
      ].join(" "),
    ).run(`rel_${randomUUID()}`);
  }

  const featureRows = db
    .prepare("SELECT key FROM feature_flags WHERE scope = 'platform'")
    .all() as Array<{ key: string }>;
  const featureSet = new Set(featureRows.map((row) => row.key));
  const platformFlags = [
    ["api_public_v1", "API pública v1"],
    ["tenant_webhooks", "Webhooks por tenant"],
    ["calendar_feeds", "Feeds de calendário"],
    ["commercial_onboarding", "Onboarding comercial"],
  ] as const;

  for (const [key, label] of platformFlags) {
    if (featureSet.has(key)) {
      continue;
    }

    db.prepare(
      [
        "INSERT INTO feature_flags (",
        "  id, organization_id, key, label, scope, enabled, created_at, updated_at",
        ") VALUES (?, NULL, ?, ?, 'platform', 1, datetime('now'), datetime('now'))",
      ].join(" "),
    ).run(`flag_${randomUUID()}`, key, label);
  }
}

function backfillProductionRolloutDefaults(db: DatabaseSync) {
  const organizations = db
    .prepare(
      [
        "SELECT",
        "  o.id, o.slug,",
        "  b.app_name,",
        "  s.support_email, s.primary_domain, s.domain_aliases",
        "FROM organizations o",
        "INNER JOIN organization_branding b ON b.organization_id = o.id",
        "INNER JOIN organization_settings s ON s.organization_id = o.id",
      ].join(" "),
    )
    .all() as Array<{
    id: string;
    slug: string;
    app_name: string;
    support_email: string;
    primary_domain: string;
    domain_aliases: string;
  }>;

  for (const organization of organizations) {
    const normalizedPrimary = normalizeDomainHostForSeed(organization.primary_domain);
    const normalizedAliases = normalizeDomainList(organization.domain_aliases);
    const existingDomains = db
      .prepare("SELECT host FROM tenant_domains WHERE organization_id = ?")
      .all(organization.id) as Array<{ host: string }>;
    const hostSet = new Set(existingDomains.map((row) => row.host));

    if (normalizedPrimary && !hostSet.has(normalizedPrimary)) {
      db.prepare(
        [
          "INSERT INTO tenant_domains (",
          "  id, organization_id, host, role, verification_method, verification_value, status, ssl_status,",
          "  verified_at, last_checked_at, created_at, updated_at",
          ") VALUES (?, ?, ?, 'primary', 'cname', ?, 'live', 'pending', datetime('now'), datetime('now'), datetime('now'), datetime('now'))",
        ].join(" "),
      ).run(
        `domain_${randomUUID()}`,
        organization.id,
        normalizedPrimary,
        buildDomainVerificationValue({ slug: organization.slug }, normalizedPrimary, "cname"),
      );
      hostSet.add(normalizedPrimary);
    }

    for (const alias of normalizedAliases) {
      if (hostSet.has(alias)) {
        continue;
      }

      db.prepare(
        [
          "INSERT INTO tenant_domains (",
          "  id, organization_id, host, role, verification_method, verification_value, status, ssl_status,",
          "  verified_at, last_checked_at, created_at, updated_at",
          ") VALUES (?, ?, ?, 'alias', ?, ?, 'verified', 'pending', datetime('now'), datetime('now'), datetime('now'), datetime('now'))",
        ].join(" "),
      ).run(
        `domain_${randomUUID()}`,
        organization.id,
        alias,
        alias.includes("localhost") ? "manual" : "cname",
        buildDomainVerificationValue(
          { slug: organization.slug },
          alias,
          alias.includes("localhost") ? "manual" : "cname",
        ),
      );
      hostSet.add(alias);
    }

    const existingChannels = db
      .prepare("SELECT channel FROM delivery_channels WHERE organization_id = ?")
      .all(organization.id) as Array<{ channel: string }>;
    const channelSet = new Set(existingChannels.map((row) => row.channel));
    const defaults = [
      {
        channel: "email",
        providerKey: "sandbox-email",
        fromAddress: organization.support_email,
        status: "ready",
        notes: "Sandbox inicial para revisar copy e fluxo antes da ativacao do provider real.",
      },
      {
        channel: "whatsapp",
        providerKey: "sandbox-whatsapp",
        fromAddress: "+55 11 4000-0000",
        status: "ready",
        notes: "Sandbox para simular lembretes, follow-up e digests do tenant.",
      },
      {
        channel: "internal",
        providerKey: "in-app",
        fromAddress: organization.support_email,
        status: "live",
        notes: "Canal interno sempre disponivel para caixa de entrada operacional.",
      },
    ] as const;

    for (const channel of defaults) {
      if (channelSet.has(channel.channel)) {
        continue;
      }

      db.prepare(
        [
          "INSERT INTO delivery_channels (",
          "  id, organization_id, channel, provider_key, from_name, from_address, webhook_url,",
          "  status, notes, last_tested_at, created_at, updated_at",
          ") VALUES (?, ?, ?, ?, ?, ?, '', ?, ?, NULL, datetime('now'), datetime('now'))",
        ].join(" "),
      ).run(
        `dchan_${randomUUID()}`,
        organization.id,
        channel.channel,
        channel.providerKey,
        organization.app_name,
        channel.fromAddress,
        channel.status,
        channel.notes,
      );
    }
  }
}

function normalizeDomainHostForSeed(value?: string | null) {
  return value?.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "") ?? "";
}

function seedPlatformDatabase(db: DatabaseSync, legacySnapshot: LegacySnapshot | null) {
  const seed = buildPlatformSeed();
  const organizationIdBySlug = new Map<string, string>();
  const accountById = new Map(seed.accounts.map((account) => [account.id, account]));

  for (const account of seed.accounts) {
    db.prepare(
      [
        "INSERT INTO user_accounts (",
        "  id, name, email, password_hash, platform_role, status, created_at, updated_at",
        ") VALUES (?, ?, ?, ?, ?, 'active', datetime('now'), datetime('now'))",
      ].join(" "),
    ).run(
      account.id,
      account.name,
      account.email,
      hashPassword(account.password),
      account.platformRole ?? null,
    );
  }

  for (const organization of seed.organizations) {
    const organizationId = `org_${organization.slug}`;
    organizationIdBySlug.set(organization.slug, organizationId);

    db.prepare(
      [
        "INSERT INTO organizations (",
        "  id, slug, name, segment, region_label, default_timezone, active, created_at, updated_at",
        ") VALUES (?, ?, ?, ?, ?, ?, 1, datetime('now'), datetime('now'))",
      ].join(" "),
    ).run(
      organizationId,
      organization.slug,
      organization.name,
      organization.segment,
      organization.regionLabel,
      organization.defaultTimezone,
    );

    db.prepare(
      [
        "INSERT INTO organization_branding (",
        "  organization_id, app_name, short_name, logo_mark, logo_mark_dark,",
        "  logo_horizontal_mark, logo_horizontal_mark_dark, favicon_mark, cover_image,",
        "  hero_title, hero_subtitle, welcome_message, public_blurb, metadata_title,",
        "  metadata_description, announcement_footer, export_prefix, preset_key,",
        "  accent_color, accent_strong_color, background_color, background_soft_color,",
        "  surface_color, surface_strong_color, foreground_color, foreground_soft_color, updated_at",
        ") VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))",
      ].join(" "),
    ).run(
      organizationId,
      organization.branding.appName,
      organization.branding.shortName,
      organization.branding.logoMark,
      organization.branding.logoMarkDark,
      organization.branding.logoHorizontalMark,
      organization.branding.logoHorizontalMarkDark,
      organization.branding.faviconMark,
      organization.branding.coverImage,
      organization.branding.heroTitle,
      organization.branding.heroSubtitle,
      organization.branding.welcomeMessage,
      organization.branding.publicBlurb,
      organization.branding.metadataTitle,
      organization.branding.metadataDescription,
      organization.branding.announcementFooter,
      organization.branding.exportPrefix,
      organization.branding.presetKey,
      organization.branding.accentColor,
      organization.branding.accentStrongColor,
      organization.branding.backgroundColor,
      organization.branding.backgroundSoftColor,
      organization.branding.surfaceColor,
      organization.branding.surfaceStrongColor,
      organization.branding.foregroundColor,
      organization.branding.foregroundSoftColor,
    );

    db.prepare(
      [
        "INSERT INTO organization_settings (",
        "  organization_id, team_label, team_label_plural, member_label, member_label_plural,",
        "  event_label, event_label_plural, schedule_label, service_label, primary_use_case,",
        "  support_email, default_venue, primary_domain, domain_aliases, starter_pack,",
        "  enable_automation, enable_notifications,",
        "  enable_training_tracks, enable_exports, updated_at",
        ") VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))",
      ].join(" "),
    ).run(
      organizationId,
      organization.settings.teamLabel,
      organization.settings.teamLabelPlural,
      organization.settings.memberLabel,
      organization.settings.memberLabelPlural,
      organization.settings.eventLabel,
      organization.settings.eventLabelPlural,
      organization.settings.scheduleLabel,
      organization.settings.serviceLabel,
      organization.settings.primaryUseCase,
      organization.settings.supportEmail,
      organization.settings.defaultVenue,
      organization.settings.primaryDomain,
      organization.settings.domainAliases,
      organization.settings.starterPack,
      Number(organization.settings.enableAutomation),
      Number(organization.settings.enableNotifications),
      Number(organization.settings.enableTrainingTracks),
      Number(organization.settings.enableExports),
    );

    for (const membership of organization.memberships) {
      db.prepare(
        [
          "INSERT INTO organization_memberships (",
          "  id, organization_id, user_id, role, is_default, created_at, updated_at",
          ") VALUES (?, ?, ?, ?, ?, datetime('now'), datetime('now'))",
        ].join(" "),
      ).run(
        `membership_${organization.slug}_${membership.accountId}`,
        organizationId,
        membership.accountId,
        membership.role,
        Number(membership.isDefault),
      );
    }
  }

  for (const organization of seed.organizations) {
    const organizationId = organizationIdBySlug.get(organization.slug);

    if (!organizationId) {
      continue;
    }

    if (organization.slug === "greenfield-central" && legacySnapshot?.teams.length) {
      seedLegacyOrganization(db, organizationId, legacySnapshot);
    } else {
      seedOrganizationDomain(db, organizationId, organization);
    }
  }

  seedSupportJobs(db, organizationIdBySlug, seed, accountById);
}

function backfillBrandingAndSettingsDefaults(db: DatabaseSync) {
  const seed = buildPlatformSeed();
  const rows = db
    .prepare("SELECT id, slug FROM organizations")
    .all() as Array<{ id: string; slug: string }>;
  const organizationIdBySlug = new Map(rows.map((row) => [row.slug, row.id]));

  for (const organization of seed.organizations) {
    const organizationId = organizationIdBySlug.get(organization.slug);

    if (!organizationId) {
      continue;
    }

    db.prepare(
      [
        "UPDATE organization_branding SET",
        "  welcome_message = CASE WHEN trim(welcome_message) = '' THEN ? ELSE welcome_message END,",
        "  public_blurb = CASE WHEN trim(public_blurb) = '' THEN ? ELSE public_blurb END,",
        "  metadata_title = CASE WHEN trim(metadata_title) = '' THEN ? ELSE metadata_title END,",
        "  metadata_description = CASE WHEN trim(metadata_description) = '' THEN ? ELSE metadata_description END,",
        "  announcement_footer = CASE WHEN trim(announcement_footer) = '' THEN ? ELSE announcement_footer END,",
        "  export_prefix = CASE WHEN trim(export_prefix) = '' THEN ? ELSE export_prefix END,",
        "  preset_key = CASE WHEN trim(preset_key) = '' OR preset_key = 'custom' THEN ? ELSE preset_key END",
        "WHERE organization_id = ?",
      ].join(" "),
    ).run(
      organization.branding.welcomeMessage,
      organization.branding.publicBlurb,
      organization.branding.metadataTitle,
      organization.branding.metadataDescription,
      organization.branding.announcementFooter,
      organization.branding.exportPrefix,
      organization.branding.presetKey,
      organizationId,
    );

    db.prepare(
      [
        "UPDATE organization_settings SET",
        "  primary_domain = CASE WHEN trim(primary_domain) = '' THEN ? ELSE primary_domain END,",
        "  domain_aliases = CASE WHEN trim(domain_aliases) = '' THEN ? ELSE domain_aliases END,",
        "  starter_pack = CASE WHEN trim(starter_pack) = '' OR starter_pack = 'church-media' THEN ? ELSE starter_pack END",
        "WHERE organization_id = ?",
      ].join(" "),
    ).run(
      organization.settings.primaryDomain,
      organization.settings.domainAliases,
      organization.settings.starterPack,
      organizationId,
    );
  }
}

function seedOrganizationDomain(
  db: DatabaseSync,
  organizationId: string,
  organization: ReturnType<typeof buildPlatformSeed>["organizations"][number],
) {
  const teamIdBySlug = insertTeams(db, organizationId, organization.teams);
  const memberIdByEmail = insertMembers(db, organizationId, organization.members, teamIdBySlug);
  const templateIdBySlug = insertTemplates(
    db,
    organizationId,
    organization.eventTemplates,
    teamIdBySlug,
  );

  insertRecurringPatterns(
    db,
    organizationId,
    organization.recurringPatterns,
    templateIdBySlug,
  );
  insertVolunteerTracks(db, organizationId, organization.volunteerTracks, teamIdBySlug);
  insertEventsFromBlueprints(
    db,
    organizationId,
    organization.events,
    teamIdBySlug,
    memberIdByEmail,
    templateIdBySlug,
  );
}

function seedLegacyOrganization(
  db: DatabaseSync,
  organizationId: string,
  legacySnapshot: LegacySnapshot,
) {
  const teamSkillMap = groupBy(legacySnapshot.teamSkills, (row) => row.team_id);
  const memberSkillMap = groupBy(legacySnapshot.memberSkills, (row) => row.member_id);
  const memberTeamMap = groupBy(legacySnapshot.memberTeams, (row) => row.member_id);
  const accountIdByEmail = new Map<string, string>([
    ["coordinator@greenfield.local", "account_greenfield_coordinator"],
    ["member@greenfield.local", "account_greenfield_member"],
    ["admin@greenfield.local", "account_platform_admin"],
  ]);

  for (const team of legacySnapshot.teams) {
    db.prepare(
      [
        "INSERT INTO teams (",
        "  id, organization_id, slug, name, mission, lead, target_capacity, minimum_per_event,",
        "  onboarding_track, focus_label, created_at, updated_at",
        ") VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      ].join(" "),
    ).run(
      team.id,
      organizationId,
      team.slug,
      team.name,
      team.mission,
      team.lead,
      team.target_capacity,
      team.minimum_per_event,
      team.onboarding_track,
      team.focus_label,
      team.created_at ?? new Date().toISOString(),
      team.updated_at ?? new Date().toISOString(),
    );

    for (const skill of teamSkillMap.get(team.id) ?? []) {
      db.prepare(
        "INSERT INTO team_required_skills (id, team_id, label) VALUES (?, ?, ?)",
      ).run(skill.id, team.id, skill.label);
    }
  }

  for (const member of legacySnapshot.members) {
    db.prepare(
      [
        "INSERT INTO members (",
        "  id, organization_id, name, email, phone, role_label, linked_user_id, primary_team_id,",
        "  status, readiness, availability, assignments_last_30_days, confirmation_rate,",
        "  last_served_label, next_availability_label, note, training_focus, created_at, updated_at",
        ") VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      ].join(" "),
    ).run(
      member.id,
      organizationId,
      member.name,
      member.email,
      member.phone,
      member.role_label,
      accountIdByEmail.get(member.email) ?? null,
      member.primary_team_id,
      member.status,
      member.readiness,
      member.availability,
      member.assignments_last_30_days,
      member.confirmation_rate,
      member.last_served_label,
      member.next_availability_label,
      member.note,
      member.training_focus ?? null,
      member.created_at ?? new Date().toISOString(),
      member.updated_at ?? new Date().toISOString(),
    );

    for (const skill of memberSkillMap.get(member.id) ?? []) {
      db.prepare("INSERT INTO member_skills (id, member_id, label) VALUES (?, ?, ?)").run(
        skill.id,
        member.id,
        skill.label,
      );
    }

    for (const teamRow of memberTeamMap.get(member.id) ?? []) {
      db.prepare("INSERT INTO member_teams (member_id, team_id) VALUES (?, ?)").run(
        teamRow.member_id,
        teamRow.team_id,
      );
    }
  }

  for (const event of legacySnapshot.events) {
    db.prepare(
      [
        "INSERT INTO events (",
        "  id, organization_id, event_template_id, recurring_pattern_id, slug, title, event_type,",
        "  status, starts_at, ends_at, location, notes, operation_focus, created_at, updated_at",
        ") VALUES (?, ?, NULL, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      ].join(" "),
    ).run(
      event.id,
      organizationId,
      event.slug,
      event.title,
      event.event_type,
      event.status,
      event.starts_at,
      event.ends_at,
      event.location,
      event.notes,
      event.operation_focus,
      event.created_at ?? new Date().toISOString(),
      event.updated_at ?? new Date().toISOString(),
    );
  }

  for (const requirement of legacySnapshot.requirements) {
    db.prepare(
      [
        "INSERT INTO event_requirements (id, event_id, team_id, required_count, instructions)",
        "VALUES (?, ?, ?, ?, ?)",
      ].join(" "),
    ).run(
      requirement.id,
      requirement.event_id,
      requirement.team_id,
      requirement.required_count,
      requirement.instructions,
    );
  }

  for (const assignment of legacySnapshot.assignments) {
    db.prepare(
      [
        "INSERT INTO assignments (",
        "  id, event_id, team_id, member_id, role_label, notes, created_at, updated_at",
        ") VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      ].join(" "),
    ).run(
      assignment.id,
      assignment.event_id,
      assignment.team_id,
      assignment.member_id,
      assignment.role_label,
      assignment.notes,
      assignment.created_at ?? new Date().toISOString(),
      assignment.updated_at ?? new Date().toISOString(),
    );
  }

  for (const confirmation of legacySnapshot.confirmations) {
    db.prepare(
      [
        "INSERT INTO assignment_confirmations (",
        "  assignment_id, status, response_note, responded_at, updated_at",
        ") VALUES (?, ?, ?, ?, ?)",
      ].join(" "),
    ).run(
      confirmation.assignment_id,
      confirmation.status,
      confirmation.response_note ?? null,
      confirmation.responded_at ?? null,
      confirmation.updated_at ?? new Date().toISOString(),
    );
  }

  for (const asset of legacySnapshot.assets) {
    db.prepare(
      [
        "INSERT INTO event_assets (",
        "  id, event_id, kind, label, url, audience, created_at, updated_at",
        ") VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      ].join(" "),
    ).run(
      asset.id,
      asset.event_id,
      asset.kind,
      asset.label,
      asset.url,
      asset.audience,
      asset.created_at ?? new Date().toISOString(),
      asset.updated_at ?? new Date().toISOString(),
    );
  }

  for (const checklist of legacySnapshot.checklistItems) {
    db.prepare(
      [
        "INSERT INTO event_checklist_items (",
        "  id, event_id, section, label, done, owner_team_id, updated_at",
        ") VALUES (?, ?, ?, ?, ?, ?, ?)",
      ].join(" "),
    ).run(
      checklist.id,
      checklist.event_id,
      checklist.section,
      checklist.label,
      checklist.done,
      checklist.owner_team_id ?? null,
      checklist.updated_at ?? new Date().toISOString(),
    );
  }

  for (const audit of legacySnapshot.auditLogs) {
    db.prepare(
      [
        "INSERT INTO audit_logs (",
        "  id, organization_id, actor_user_id, actor_name, action, entity_type, entity_id, summary, created_at",
        ") VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
      ].join(" "),
    ).run(
      audit.id,
      organizationId,
      accountIdByEmail.get("admin@greenfield.local") ?? audit.actor_user_id,
      audit.actor_name,
      audit.action,
      audit.entity_type,
      audit.entity_id,
      audit.summary,
      audit.created_at,
    );
  }
}

function insertTeams(
  db: DatabaseSync,
  organizationId: string,
  teams: Array<{
    id: string;
    slug: string;
    name: string;
    mission: string;
    lead: string;
    targetCapacity: number;
    minimumPerEvent: number;
    onboardingTrack: string;
    focusLabel: string;
    requiredSkills: string[];
  }>,
) {
  const teamIdBySlug = new Map<string, string>();

  for (const team of teams) {
    const teamId = team.id;
    teamIdBySlug.set(team.slug, teamId);

    db.prepare(
      [
        "INSERT INTO teams (",
        "  id, organization_id, slug, name, mission, lead, target_capacity, minimum_per_event,",
        "  onboarding_track, focus_label, created_at, updated_at",
        ") VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))",
      ].join(" "),
    ).run(
      teamId,
      organizationId,
      team.slug,
      team.name,
      team.mission,
      team.lead,
      team.targetCapacity,
      team.minimumPerEvent,
      team.onboardingTrack,
      team.focusLabel,
    );

    for (const skill of team.requiredSkills) {
      db.prepare(
        "INSERT INTO team_required_skills (id, team_id, label) VALUES (?, ?, ?)",
      ).run(`tskill_${randomUUID()}`, teamId, skill);
    }
  }

  return teamIdBySlug;
}

function insertMembers(
  db: DatabaseSync,
  organizationId: string,
  members: Array<{
    id: string;
    name: string;
    email: string;
    phone: string;
    roleLabel: string;
    linkedUserId?: string;
    primaryTeamId: string;
    teamIds: string[];
    skills: string[];
    status: string;
    readiness: string;
    availability: string;
    assignmentsLast30Days: number;
    confirmationRate: number;
    lastServedLabel: string;
    nextAvailabilityLabel: string;
    note: string;
    trainingFocus?: string;
  }>,
  teamIdBySlug: Map<string, string>,
) {
  const memberIdByEmail = new Map<string, string>();

  for (const member of members) {
    const primaryTeamId =
      teamIdBySlug.get(member.primaryTeamId.replace(/^aurora_/, "").replace(/^team_/, (match) => match)) ??
      member.primaryTeamId;

    memberIdByEmail.set(member.email, member.id);

    db.prepare(
      [
        "INSERT INTO members (",
        "  id, organization_id, name, email, phone, role_label, linked_user_id, primary_team_id,",
        "  status, readiness, availability, assignments_last_30_days, confirmation_rate,",
        "  last_served_label, next_availability_label, note, training_focus, created_at, updated_at",
        ") VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))",
      ].join(" "),
    ).run(
      member.id,
      organizationId,
      member.name,
      member.email,
      member.phone,
      member.roleLabel,
      member.linkedUserId ?? null,
      primaryTeamId,
      member.status,
      member.readiness,
      member.availability,
      member.assignmentsLast30Days,
      member.confirmationRate,
      member.lastServedLabel,
      member.nextAvailabilityLabel,
      member.note,
      member.trainingFocus ?? null,
    );

    for (const skill of member.skills) {
      db.prepare("INSERT INTO member_skills (id, member_id, label) VALUES (?, ?, ?)").run(
        `mskill_${randomUUID()}`,
        member.id,
        skill,
      );
    }

    for (const teamId of member.teamIds) {
      db.prepare("INSERT INTO member_teams (member_id, team_id) VALUES (?, ?)").run(
        member.id,
        teamId,
      );
    }
  }

  return memberIdByEmail;
}

function insertTemplates(
  db: DatabaseSync,
  organizationId: string,
  templates: ReturnType<typeof buildPlatformSeed>["organizations"][number]["eventTemplates"],
  teamIdBySlug: Map<string, string>,
) {
  const templateIdBySlug = new Map<string, string>();

  for (const template of templates) {
    const templateId = `template_${organizationId}_${template.slug}`;
    templateIdBySlug.set(template.slug, templateId);

    db.prepare(
      [
        "INSERT INTO event_templates (",
        "  id, organization_id, slug, name, event_type, title_pattern, default_location,",
        "  operation_focus, notes, default_duration_minutes, created_at, updated_at",
        ") VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))",
      ].join(" "),
    ).run(
      templateId,
      organizationId,
      template.slug,
      template.name,
      template.eventType,
      template.titlePattern,
      template.defaultLocation,
      template.operationFocus,
      template.notes,
      template.defaultDurationMinutes,
    );

    for (const requirement of template.requirements) {
      const teamId = teamIdBySlug.get(requirement.teamSlug);

      if (!teamId) {
        continue;
      }

      db.prepare(
        [
          "INSERT INTO event_template_requirements (",
          "  id, template_id, team_id, required_count, instructions",
          ") VALUES (?, ?, ?, ?, ?)",
        ].join(" "),
      ).run(
        `tmplreq_${randomUUID()}`,
        templateId,
        teamId,
        requirement.requiredCount,
        requirement.instructions,
      );
    }
  }

  return templateIdBySlug;
}

function insertRecurringPatterns(
  db: DatabaseSync,
  organizationId: string,
  patterns: ReturnType<typeof buildPlatformSeed>["organizations"][number]["recurringPatterns"],
  templateIdBySlug: Map<string, string>,
) {
  for (const pattern of patterns) {
    db.prepare(
      [
        "INSERT INTO recurring_service_patterns (",
        "  id, organization_id, name, weekday, start_time, duration_minutes, location,",
        "  event_type, template_id, active, created_at, updated_at",
        ") VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))",
      ].join(" "),
    ).run(
      `pattern_${randomUUID()}`,
      organizationId,
      pattern.name,
      pattern.weekday,
      pattern.startTime,
      pattern.durationMinutes,
      pattern.location,
      pattern.eventType,
      pattern.templateSlug ? templateIdBySlug.get(pattern.templateSlug) ?? null : null,
      Number(pattern.active),
    );
  }
}

function insertVolunteerTracks(
  db: DatabaseSync,
  organizationId: string,
  tracks: ReturnType<typeof buildPlatformSeed>["organizations"][number]["volunteerTracks"],
  teamIdBySlug: Map<string, string>,
) {
  for (const track of tracks) {
    db.prepare(
      [
        "INSERT INTO volunteer_tracks (",
        "  id, organization_id, team_id, name, stage_label, description, target_days,",
        "  shadow_events_required, created_at, updated_at",
        ") VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))",
      ].join(" "),
    ).run(
      `track_${randomUUID()}`,
      organizationId,
      track.teamSlug ? teamIdBySlug.get(track.teamSlug) ?? null : null,
      track.name,
      track.stageLabel,
      track.description,
      track.targetDays,
      track.shadowEventsRequired,
    );
  }
}

function insertEventsFromBlueprints(
  db: DatabaseSync,
  organizationId: string,
  events: ReturnType<typeof buildPlatformSeed>["organizations"][number]["events"],
  teamIdBySlug: Map<string, string>,
  memberIdByEmail: Map<string, string>,
  templateIdBySlug: Map<string, string>,
) {
  for (const event of events) {
    const eventId = `event_${organizationId}_${event.slug}`;

    db.prepare(
      [
        "INSERT INTO events (",
        "  id, organization_id, event_template_id, recurring_pattern_id, slug, title, event_type,",
        "  status, starts_at, ends_at, location, notes, operation_focus, created_at, updated_at",
        ") VALUES (?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))",
      ].join(" "),
    ).run(
      eventId,
      organizationId,
      findTemplateIdForEvent(event, templateIdBySlug),
      event.slug,
      event.title,
      event.eventType,
      event.status,
      event.startsAt,
      event.endsAt,
      event.location,
      event.notes,
      event.operationFocus,
    );

    for (const requirement of event.requirements) {
      const teamId = teamIdBySlug.get(requirement.teamSlug);

      if (!teamId) {
        continue;
      }

      db.prepare(
        [
          "INSERT INTO event_requirements (",
          "  id, event_id, team_id, required_count, instructions",
          ") VALUES (?, ?, ?, ?, ?)",
        ].join(" "),
      ).run(
        `requirement_${randomUUID()}`,
        eventId,
        teamId,
        requirement.requiredCount,
        requirement.instructions,
      );
    }

    for (const assignment of event.assignments) {
      const teamId = teamIdBySlug.get(assignment.teamSlug);
      const memberId = memberIdByEmail.get(assignment.memberEmail);

      if (!teamId || !memberId) {
        continue;
      }

      const assignmentId = `assignment_${randomUUID()}`;

      db.prepare(
        [
          "INSERT INTO assignments (",
          "  id, event_id, team_id, member_id, role_label, notes, created_at, updated_at",
          ") VALUES (?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))",
        ].join(" "),
      ).run(
        assignmentId,
        eventId,
        teamId,
        memberId,
        assignment.roleLabel,
        assignment.notes,
      );

      db.prepare(
        [
          "INSERT INTO assignment_confirmations (",
          "  assignment_id, status, response_note, responded_at, updated_at",
          ") VALUES (?, ?, ?, ?, datetime('now'))",
        ].join(" "),
      ).run(
        assignmentId,
        assignment.confirmationStatus,
        assignment.responseNote ?? null,
        assignment.respondedAt ?? null,
      );
    }

    for (const asset of event.assets) {
      db.prepare(
        [
          "INSERT INTO event_assets (",
          "  id, event_id, kind, label, url, audience, created_at, updated_at",
          ") VALUES (?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))",
        ].join(" "),
      ).run(
        `asset_${randomUUID()}`,
        eventId,
        asset.kind,
        asset.label,
        asset.url,
        asset.audience,
      );
    }

    for (const item of event.checklistItems) {
      db.prepare(
        [
          "INSERT INTO event_checklist_items (",
          "  id, event_id, section, label, done, owner_team_id, updated_at",
          ") VALUES (?, ?, ?, ?, ?, ?, datetime('now'))",
        ].join(" "),
      ).run(
        `check_${randomUUID()}`,
        eventId,
        item.section,
        item.label,
        Number(item.done),
        item.ownerTeamSlug ? teamIdBySlug.get(item.ownerTeamSlug) ?? null : null,
      );
    }
  }
}

function seedSupportJobs(
  db: DatabaseSync,
  organizationIdBySlug: Map<string, string>,
  seed: ReturnType<typeof buildPlatformSeed>,
  accountById: Map<string, ReturnType<typeof buildPlatformSeed>["accounts"][number]>,
) {
  for (const organization of seed.organizations) {
    const organizationId = organizationIdBySlug.get(organization.slug);

    if (!organizationId) {
      continue;
    }

    for (const job of organization.notificationJobs) {
      const eventId = job.eventSlug ? `event_${organizationId}_${job.eventSlug}` : null;

      db.prepare(
        [
          "INSERT INTO notification_jobs (",
          "  id, organization_id, event_id, assignment_id, membership_id, channel, kind, status,",
          "  scheduled_for, payload_summary, processed_at, created_at",
          ") VALUES (?, ?, ?, NULL, NULL, ?, ?, ?, ?, ?, ?, datetime('now'))",
        ].join(" "),
      ).run(
        `njob_${randomUUID()}`,
        organizationId,
        eventId,
        job.channel,
        job.kind,
        job.status,
        job.scheduledFor,
        job.payloadSummary,
        job.processedAt ?? null,
      );
    }

    for (const exportJob of organization.exportJobs) {
      const account = accountById.get(exportJob.requestedByAccountId);

      if (!account) {
        continue;
      }

      db.prepare(
        [
          "INSERT INTO export_jobs (",
          "  id, organization_id, requested_by_user_id, requested_by_name, kind, status, file_name,",
          "  payload_summary, created_at, completed_at",
          ") VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), ?)",
        ].join(" "),
      ).run(
        `xjob_${randomUUID()}`,
        organizationId,
        exportJob.requestedByAccountId,
        account.name,
        exportJob.kind,
        exportJob.status,
        exportJob.fileName ?? null,
        `${organization.name} · ${exportJob.kind}`,
        exportJob.completedAt ?? null,
      );
    }
  }
}

function findTemplateIdForEvent(
  event: ReturnType<typeof buildPlatformSeed>["organizations"][number]["events"][number],
  templateIdBySlug: Map<string, string>,
) {
  if (event.eventType === "Conteudo") {
    return templateIdBySlug.get("podcast-semanal") ?? null;
  }

  if (event.slug.startsWith("aurora-")) {
    return templateIdBySlug.get("culto-campus") ?? templateIdBySlug.get("noite-especial") ?? null;
  }

  return templateIdBySlug.get("culto-domingo") ?? null;
}

function groupBy<T>(items: T[], keySelector: (item: T) => string) {
  const map = new Map<string, T[]>();

  for (const item of items) {
    const key = keySelector(item);
    const bucket = map.get(key) ?? [];
    bucket.push(item);
    map.set(key, bucket);
  }

  return map;
}
