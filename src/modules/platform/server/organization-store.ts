import "server-only";

import { randomUUID } from "node:crypto";
import type {
  BrandingRevision,
  DeliveryAttempt,
  DeliveryChannelConfig,
  EventTemplate,
  ExportJob,
  NotificationJob,
  OrganizationDomain,
  OrganizationSummary,
  RecurringServicePattern,
  RolloutEvent,
  VolunteerTrack,
} from "../model/organization";
import { getSession } from "@/modules/auth/server/session";
import {
  buildBrandingChecklist,
  buildExportFileName,
  matchesOrganizationDomain,
} from "../lib/branding-governance";
import {
  buildDeliveryHealthSnapshot,
  buildDomainVerificationValue,
  buildRolloutChecklist,
} from "../lib/production-rollout";
import { getDatabase, runTransaction } from "@/shared/server/sqlite";

interface OrganizationRow {
  id: string;
  slug: string;
  name: string;
  segment: string;
  region_label: string;
  default_timezone: string;
  app_name: string;
  short_name: string;
  logo_mark: string;
  logo_mark_dark: string;
  logo_horizontal_mark: string;
  logo_horizontal_mark_dark: string;
  favicon_mark: string;
  cover_image: string;
  hero_title: string;
  hero_subtitle: string;
  welcome_message: string;
  public_blurb: string;
  metadata_title: string;
  metadata_description: string;
  announcement_footer: string;
  export_prefix: string;
  preset_key: string;
  accent_color: string;
  accent_strong_color: string;
  background_color: string;
  background_soft_color: string;
  surface_color: string;
  surface_strong_color: string;
  foreground_color: string;
  foreground_soft_color: string;
  team_label: string;
  team_label_plural: string;
  member_label: string;
  member_label_plural: string;
  event_label: string;
  event_label_plural: string;
  schedule_label: string;
  service_label: string;
  primary_use_case: string;
  support_email: string;
  default_venue: string;
  primary_domain: string;
  domain_aliases: string;
  starter_pack: string;
  enable_automation: number;
  enable_notifications: number;
  enable_training_tracks: number;
  enable_exports: number;
}

interface BrandingRevisionRow {
  id: string;
  organization_id: string;
  actor_user_id: string | null;
  actor_name: string;
  summary: string;
  snapshot_json: string;
  created_at: string;
}

interface TemplateRow {
  id: string;
  organization_id: string;
  slug: string;
  name: string;
  event_type: string;
  title_pattern: string;
  default_location: string;
  operation_focus: string;
  notes: string;
  default_duration_minutes: number;
}

interface TemplateRequirementRow {
  id: string;
  template_id: string;
  team_id: string;
  team_name: string;
  required_count: number;
  instructions: string;
}

interface PatternRow {
  id: string;
  organization_id: string;
  name: string;
  weekday: number;
  start_time: string;
  duration_minutes: number;
  location: string;
  event_type: string;
  template_id: string | null;
  template_name: string | null;
  active: number;
}

interface TrackRow {
  id: string;
  organization_id: string;
  team_id: string | null;
  team_name: string | null;
  name: string;
  stage_label: string;
  description: string;
  target_days: number;
  shadow_events_required: number;
}

interface NotificationRow {
  id: string;
  organization_id: string;
  organization_name: string;
  event_id: string | null;
  event_title: string | null;
  assignment_id: string | null;
  membership_id: string | null;
  channel: NotificationJob["channel"];
  kind: NotificationJob["kind"];
  status: NotificationJob["status"];
  scheduled_for: string;
  processed_at: string | null;
  payload_summary: string;
  created_at: string;
}

interface ExportRow {
  id: string;
  organization_id: string | null;
  organization_name: string | null;
  requested_by_user_id: string;
  requested_by_name: string;
  kind: ExportJob["kind"];
  status: ExportJob["status"];
  file_name: string | null;
  payload_summary: string;
  created_at: string;
  completed_at: string | null;
}

interface DomainRow {
  id: string;
  organization_id: string;
  host: string;
  role: OrganizationDomain["role"];
  verification_method: OrganizationDomain["verificationMethod"];
  verification_value: string;
  status: OrganizationDomain["status"];
  ssl_status: OrganizationDomain["sslStatus"];
  verified_at: string | null;
  last_checked_at: string | null;
  created_at: string;
  updated_at: string;
}

interface DeliveryChannelRow {
  id: string;
  organization_id: string;
  channel: DeliveryChannelConfig["channel"];
  provider_key: string;
  from_name: string;
  from_address: string;
  webhook_url: string;
  status: DeliveryChannelConfig["status"];
  notes: string;
  last_tested_at: string | null;
  created_at: string;
  updated_at: string;
}

interface DeliveryAttemptRow {
  id: string;
  notification_job_id: string;
  organization_id: string;
  channel: DeliveryAttempt["channel"];
  provider_key: string;
  status: DeliveryAttempt["status"];
  request_summary: string;
  response_summary: string;
  external_reference: string | null;
  created_at: string;
  processed_at: string | null;
}

interface RolloutEventRow {
  id: string;
  organization_id: string;
  actor_user_id: string | null;
  actor_name: string;
  event_key: string;
  summary: string;
  metadata_json: string;
  created_at: string;
}

export interface OrganizationBrandingInput {
  appName: string;
  shortName: string;
  logoMark: string;
  logoMarkDark: string;
  logoHorizontalMark: string;
  logoHorizontalMarkDark: string;
  faviconMark: string;
  coverImage: string;
  heroTitle: string;
  heroSubtitle: string;
  welcomeMessage: string;
  publicBlurb: string;
  metadataTitle: string;
  metadataDescription: string;
  announcementFooter: string;
  exportPrefix: string;
  presetKey: string;
  accentColor: string;
  accentStrongColor: string;
  backgroundColor: string;
  backgroundSoftColor: string;
  surfaceColor: string;
  surfaceStrongColor: string;
  foregroundColor: string;
  foregroundSoftColor: string;
}

export interface OrganizationSettingsInput {
  teamLabel: string;
  teamLabelPlural: string;
  memberLabel: string;
  memberLabelPlural: string;
  eventLabel: string;
  eventLabelPlural: string;
  scheduleLabel: string;
  serviceLabel: string;
  primaryUseCase: string;
  supportEmail: string;
  defaultVenue: string;
  primaryDomain: string;
  domainAliases: string;
  starterPack: string;
  enableAutomation: boolean;
  enableNotifications: boolean;
  enableTrainingTracks: boolean;
  enableExports: boolean;
}

export interface OrganizationDomainInput {
  host: string;
  role: OrganizationDomain["role"];
  verificationMethod: OrganizationDomain["verificationMethod"];
}

export interface DeliveryChannelInput {
  channel: DeliveryChannelConfig["channel"];
  providerKey: string;
  fromName: string;
  fromAddress: string;
  webhookUrl: string;
  status: DeliveryChannelConfig["status"];
  notes: string;
}

export interface EventTemplateInput {
  slug: string;
  name: string;
  eventType: string;
  titlePattern: string;
  defaultLocation: string;
  operationFocus: string;
  notes: string;
  defaultDurationMinutes: number;
  requirements: Array<{
    teamId: string;
    requiredCount: number;
    instructions: string;
  }>;
}

export interface RecurringPatternInput {
  name: string;
  weekday: number;
  startTime: string;
  durationMinutes: number;
  location: string;
  eventType: string;
  templateId?: string | null;
  active: boolean;
}

export interface VolunteerTrackInput {
  teamId?: string | null;
  name: string;
  stageLabel: string;
  description: string;
  targetDays: number;
  shadowEventsRequired: number;
}

export async function resolveOrganizationId(organizationId?: string | null) {
  if (organizationId) {
    return organizationId;
  }

  const session = await getSession();

  if (session?.organization.id) {
    return session.organization.id;
  }

  const db = getDatabase();
  const row = db
    .prepare("SELECT id FROM organizations WHERE active = 1 ORDER BY name ASC LIMIT 1")
    .get() as { id: string } | undefined;

  if (!row) {
    throw new Error("NO_ORGANIZATION_AVAILABLE");
  }

  return row.id;
}

export async function getOrganizationSummary(organizationId?: string | null) {
  const resolvedOrganizationId = await resolveOrganizationId(organizationId);
  const db = getDatabase();
  const row = db
    .prepare(
      [
        "SELECT",
        "  o.id, o.slug, o.name, o.segment, o.region_label, o.default_timezone,",
        "  b.app_name, b.short_name, b.logo_mark, b.logo_mark_dark,",
        "  b.logo_horizontal_mark, b.logo_horizontal_mark_dark, b.favicon_mark, b.cover_image,",
        "  b.hero_title, b.hero_subtitle, b.welcome_message, b.public_blurb,",
        "  b.metadata_title, b.metadata_description, b.announcement_footer, b.export_prefix, b.preset_key,",
        "  b.accent_color, b.accent_strong_color, b.background_color, b.background_soft_color,",
        "  b.surface_color, b.surface_strong_color, b.foreground_color, b.foreground_soft_color,",
        "  s.team_label, s.team_label_plural, s.member_label, s.member_label_plural,",
        "  s.event_label, s.event_label_plural, s.schedule_label, s.service_label,",
        "  s.primary_use_case, s.support_email, s.default_venue, s.primary_domain, s.domain_aliases, s.starter_pack,",
        "  s.enable_automation, s.enable_notifications, s.enable_training_tracks, s.enable_exports",
        "FROM organizations o",
        "INNER JOIN organization_branding b ON b.organization_id = o.id",
        "INNER JOIN organization_settings s ON s.organization_id = o.id",
        "WHERE o.id = ?",
      ].join(" "),
    )
    .get(resolvedOrganizationId) as OrganizationRow | undefined;

  if (!row) {
    throw new Error("ORGANIZATION_NOT_FOUND");
  }

  return mapOrganizationRow(row);
}

export async function listOrganizationsOverview() {
  const db = getDatabase();
  const rows = db
    .prepare(
      [
        "SELECT",
        "  o.id,",
        "  o.slug,",
        "  o.name,",
        "  o.segment,",
        "  b.app_name,",
        "  b.logo_mark,",
        "  b.logo_horizontal_mark,",
        "  b.favicon_mark,",
        "  b.cover_image,",
        "  b.welcome_message,",
        "  b.metadata_title,",
        "  b.metadata_description,",
        "  b.announcement_footer,",
        "  b.export_prefix,",
        "  b.preset_key,",
        "  s.primary_domain,",
        "  s.domain_aliases,",
        "  s.starter_pack,",
        "  COUNT(DISTINCT t.id) AS team_count,",
        "  COUNT(DISTINCT m.id) AS member_count,",
        "  COUNT(DISTINCT e.id) AS event_count,",
        "  COUNT(DISTINCT CASE WHEN nj.status = 'queued' THEN nj.id END) AS queued_jobs",
        "FROM organizations o",
        "INNER JOIN organization_branding b ON b.organization_id = o.id",
        "INNER JOIN organization_settings s ON s.organization_id = o.id",
        "LEFT JOIN teams t ON t.organization_id = o.id",
        "LEFT JOIN members m ON m.organization_id = o.id",
        "LEFT JOIN events e ON e.organization_id = o.id",
        "LEFT JOIN notification_jobs nj ON nj.organization_id = o.id",
        "GROUP BY o.id, o.slug, o.name, o.segment, b.app_name, b.logo_mark, b.logo_horizontal_mark,",
        "  b.favicon_mark, b.cover_image, b.welcome_message, b.metadata_title, b.metadata_description,",
        "  b.announcement_footer, b.export_prefix, b.preset_key, s.primary_domain, s.domain_aliases, s.starter_pack",
        "ORDER BY o.name ASC",
      ].join(" "),
    )
    .all() as Array<{
    id: string;
    slug: string;
    name: string;
    segment: string;
    app_name: string;
    logo_mark: string;
    logo_horizontal_mark: string;
    favicon_mark: string;
    cover_image: string;
    welcome_message: string;
    metadata_title: string;
    metadata_description: string;
    announcement_footer: string;
    export_prefix: string;
    preset_key: string;
    primary_domain: string;
    domain_aliases: string;
    starter_pack: string;
    team_count: number;
    member_count: number;
    event_count: number;
    queued_jobs: number;
  }>;

  return Promise.all(
    rows.map(async (row) => {
      const organization: OrganizationSummary = {
        id: row.id,
        slug: row.slug,
        name: row.name,
        segment: row.segment,
        regionLabel: "",
        defaultTimezone: "America/Sao_Paulo",
        branding: {
          appName: row.app_name,
          shortName: row.app_name,
          logoMark: row.logo_mark,
          logoMarkDark: "",
          logoHorizontalMark: row.logo_horizontal_mark,
          logoHorizontalMarkDark: "",
          faviconMark: row.favicon_mark,
          coverImage: row.cover_image,
          heroTitle: "",
          heroSubtitle: "",
          welcomeMessage: row.welcome_message,
          publicBlurb: "",
          metadataTitle: row.metadata_title,
          metadataDescription: row.metadata_description,
          announcementFooter: row.announcement_footer,
          exportPrefix: row.export_prefix,
          presetKey: row.preset_key,
          accentColor: "#000000",
          accentStrongColor: "#000000",
          backgroundColor: "#ffffff",
          backgroundSoftColor: "#ffffff",
          surfaceColor: "#ffffff",
          surfaceStrongColor: "#ffffff",
          foregroundColor: "#000000",
          foregroundSoftColor: "#666666",
        },
        settings: {
          teamLabel: "",
          teamLabelPlural: "",
          memberLabel: "",
          memberLabelPlural: "",
          eventLabel: "",
          eventLabelPlural: "",
          scheduleLabel: "",
          serviceLabel: "",
          primaryUseCase: "",
          supportEmail: "",
          defaultVenue: "",
          primaryDomain: row.primary_domain,
          domainAliases: row.domain_aliases,
          starterPack: row.starter_pack,
          enableAutomation: true,
          enableNotifications: true,
          enableTrainingTracks: true,
          enableExports: true,
        },
      };
      const checklist = buildBrandingChecklist(organization);
      const domains = await listTenantDomains(row.id);
      const channels = await listDeliveryChannels(row.id);
      const attempts = await listDeliveryAttempts({ organizationId: row.id, limit: 60 });
      const jobs = await listNotificationJobs({ organizationId: row.id, limit: 60 });
      const rollout = buildRolloutChecklist({ organization, domains, channels });
      const deliveryHealth = buildDeliveryHealthSnapshot({ jobs, attempts, channels });

      return {
        id: row.id,
        slug: row.slug,
        name: row.name,
        segment: row.segment,
        appName: row.app_name,
        primaryDomain: row.primary_domain,
        starterPack: row.starter_pack,
        presetKey: row.preset_key,
        teamCount: row.team_count,
        memberCount: row.member_count,
        eventCount: row.event_count,
        queuedJobs: row.queued_jobs,
        brandingPercent: checklist.percent,
        brandingCompleted: checklist.completed,
        brandingTotal: checklist.total,
        rolloutPercent: rollout.percent,
        liveDomains: domains.filter((domain) => domain.status === "live").length,
        liveChannels: channels.filter((channel) => channel.status === "live").length,
        deliverySuccessRate: deliveryHealth.successRate,
      };
    }),
  );
}

export async function listTenantDomains(
  organizationId?: string | null,
): Promise<OrganizationDomain[]> {
  const resolvedOrganizationId = await resolveOrganizationId(organizationId);
  const db = getDatabase();
  const rows = db
    .prepare(
      [
        "SELECT id, organization_id, host, role, verification_method, verification_value, status, ssl_status,",
        "verified_at, last_checked_at, created_at, updated_at",
        "FROM tenant_domains",
        "WHERE organization_id = ?",
        "ORDER BY CASE role WHEN 'primary' THEN 0 WHEN 'landing' THEN 1 ELSE 2 END, host ASC",
      ].join(" "),
    )
    .all(resolvedOrganizationId) as DomainRow[];

  return rows.map((row) => ({
    id: row.id,
    organizationId: row.organization_id,
    host: row.host,
    role: row.role,
    verificationMethod: row.verification_method,
    verificationValue: row.verification_value,
    status: row.status,
    sslStatus: row.ssl_status,
    verifiedAt: row.verified_at ?? undefined,
    lastCheckedAt: row.last_checked_at ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}

export async function createTenantDomain(
  organizationId: string,
  input: OrganizationDomainInput,
) {
  const organization = await getOrganizationSummary(organizationId);
  const db = getDatabase();
  const host = input.host.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");

  if (!host) {
    throw new Error("INVALID_DOMAIN");
  }

  if (input.role === "primary") {
    db.prepare(
      [
        "UPDATE tenant_domains",
        "SET role = 'alias', updated_at = datetime('now')",
        "WHERE organization_id = ? AND role = 'primary'",
      ].join(" "),
    ).run(organizationId);
  }

  db.prepare(
    [
      "INSERT INTO tenant_domains (",
      "  id, organization_id, host, role, verification_method, verification_value, status, ssl_status,",
      "  verified_at, last_checked_at, created_at, updated_at",
      ") VALUES (?, ?, ?, ?, ?, ?, 'pending', 'pending', NULL, NULL, datetime('now'), datetime('now'))",
    ].join(" "),
  ).run(
    `domain_${randomUUID()}`,
    organizationId,
    host,
    input.role,
    input.verificationMethod,
    buildDomainVerificationValue(organization, host, input.verificationMethod),
  );
}

export async function updateTenantDomainLifecycle(options: {
  organizationId: string;
  domainId: string;
  status: OrganizationDomain["status"];
  sslStatus: OrganizationDomain["sslStatus"];
}) {
  const db = getDatabase();
  const current = db
    .prepare(
      "SELECT id, host, role FROM tenant_domains WHERE id = ? AND organization_id = ?",
    )
    .get(options.domainId, options.organizationId) as
    | { id: string; host: string; role: OrganizationDomain["role"] }
    | undefined;

  if (!current) {
    throw new Error("DOMAIN_NOT_FOUND");
  }

  if (options.status === "live" && current.role !== "alias") {
    db.prepare(
      [
        "UPDATE tenant_domains",
        "SET status = CASE WHEN role = 'primary' THEN 'verified' ELSE status END, updated_at = datetime('now')",
        "WHERE organization_id = ? AND status = 'live'",
      ].join(" "),
    ).run(options.organizationId);
  }

  db.prepare(
    [
      "UPDATE tenant_domains",
      "SET status = ?, ssl_status = ?,",
      "  verified_at = CASE WHEN ? IN ('verified', 'live') THEN COALESCE(verified_at, datetime('now')) ELSE verified_at END,",
      "  last_checked_at = datetime('now'), updated_at = datetime('now')",
      "WHERE id = ? AND organization_id = ?",
    ].join(" "),
  ).run(options.status, options.sslStatus, options.status, options.domainId, options.organizationId);
}

export async function listDeliveryChannels(
  organizationId?: string | null,
): Promise<DeliveryChannelConfig[]> {
  const resolvedOrganizationId = await resolveOrganizationId(organizationId);
  const db = getDatabase();
  const rows = db
    .prepare(
      [
        "SELECT id, organization_id, channel, provider_key, from_name, from_address, webhook_url,",
        "status, notes, last_tested_at, created_at, updated_at",
        "FROM delivery_channels",
        "WHERE organization_id = ?",
        "ORDER BY CASE channel WHEN 'internal' THEN 0 WHEN 'email' THEN 1 ELSE 2 END",
      ].join(" "),
    )
    .all(resolvedOrganizationId) as DeliveryChannelRow[];

  return rows.map((row) => ({
    id: row.id,
    organizationId: row.organization_id,
    channel: row.channel,
    providerKey: row.provider_key,
    fromName: row.from_name,
    fromAddress: row.from_address,
    webhookUrl: row.webhook_url,
    status: row.status,
    notes: row.notes,
    lastTestedAt: row.last_tested_at ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}

export async function upsertDeliveryChannel(
  organizationId: string,
  input: DeliveryChannelInput,
) {
  const db = getDatabase();
  const existing = db
    .prepare("SELECT id FROM delivery_channels WHERE organization_id = ? AND channel = ?")
    .get(organizationId, input.channel) as { id: string } | undefined;

  if (existing) {
    db.prepare(
      [
        "UPDATE delivery_channels",
        "SET provider_key = ?, from_name = ?, from_address = ?, webhook_url = ?, status = ?, notes = ?,",
        "updated_at = datetime('now')",
        "WHERE id = ?",
      ].join(" "),
    ).run(
      input.providerKey,
      input.fromName,
      input.fromAddress,
      input.webhookUrl,
      input.status,
      input.notes,
      existing.id,
    );
    return existing.id;
  }

  const id = `dchan_${randomUUID()}`;
  db.prepare(
    [
      "INSERT INTO delivery_channels (",
      "  id, organization_id, channel, provider_key, from_name, from_address, webhook_url,",
      "  status, notes, last_tested_at, created_at, updated_at",
      ") VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, datetime('now'), datetime('now'))",
    ].join(" "),
  ).run(
    id,
    organizationId,
    input.channel,
    input.providerKey,
    input.fromName,
    input.fromAddress,
    input.webhookUrl,
    input.status,
    input.notes,
  );

  return id;
}

export async function markDeliveryChannelTested(
  organizationId: string,
  channel: DeliveryChannelConfig["channel"],
) {
  const db = getDatabase();
  db.prepare(
    [
      "UPDATE delivery_channels",
      "SET last_tested_at = datetime('now'), updated_at = datetime('now')",
      "WHERE organization_id = ? AND channel = ?",
    ].join(" "),
  ).run(organizationId, channel);
}

export async function listDeliveryAttempts(options?: {
  organizationId?: string | null;
  limit?: number;
}): Promise<DeliveryAttempt[]> {
  const resolvedOrganizationId = await resolveOrganizationId(options?.organizationId);
  const db = getDatabase();
  const rows = db
    .prepare(
      [
        "SELECT id, notification_job_id, organization_id, channel, provider_key, status, request_summary,",
        "response_summary, external_reference, created_at, processed_at",
        "FROM delivery_attempts",
        "WHERE organization_id = ?",
        "ORDER BY datetime(created_at) DESC",
        "LIMIT ?",
      ].join(" "),
    )
    .all(resolvedOrganizationId, options?.limit ?? 20) as DeliveryAttemptRow[];

  return rows.map((row) => ({
    id: row.id,
    notificationJobId: row.notification_job_id,
    organizationId: row.organization_id,
    channel: row.channel,
    providerKey: row.provider_key,
    status: row.status,
    requestSummary: row.request_summary,
    responseSummary: row.response_summary,
    externalReference: row.external_reference ?? undefined,
    createdAt: row.created_at,
    processedAt: row.processed_at ?? undefined,
  }));
}

export async function listRolloutEvents(
  organizationId?: string | null,
  limit = 20,
): Promise<RolloutEvent[]> {
  const resolvedOrganizationId = await resolveOrganizationId(organizationId);
  const db = getDatabase();
  const rows = db
    .prepare(
      [
        "SELECT id, organization_id, actor_user_id, actor_name, event_key, summary, metadata_json, created_at",
        "FROM rollout_events",
        "WHERE organization_id = ?",
        "ORDER BY datetime(created_at) DESC",
        "LIMIT ?",
      ].join(" "),
    )
    .all(resolvedOrganizationId, limit) as RolloutEventRow[];

  return rows.map((row) => ({
    id: row.id,
    organizationId: row.organization_id,
    actorUserId: row.actor_user_id ?? undefined,
    actorName: row.actor_name,
    eventKey: row.event_key,
    summary: row.summary,
    metadataJson: row.metadata_json,
    createdAt: row.created_at,
  }));
}

export async function recordRolloutEvent(options: {
  organizationId: string;
  actorUserId?: string | null;
  actorName: string;
  eventKey: string;
  summary: string;
  metadata?: Record<string, unknown>;
}) {
  const db = getDatabase();
  db.prepare(
    [
      "INSERT INTO rollout_events (",
      "  id, organization_id, actor_user_id, actor_name, event_key, summary, metadata_json, created_at",
      ") VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))",
    ].join(" "),
  ).run(
    `rollout_${randomUUID()}`,
    options.organizationId,
    options.actorUserId ?? null,
    options.actorName,
    options.eventKey,
    options.summary,
    JSON.stringify(options.metadata ?? {}),
  );
}

export async function listEventTemplates(organizationId?: string | null): Promise<EventTemplate[]> {
  const resolvedOrganizationId = await resolveOrganizationId(organizationId);
  const db = getDatabase();
  const templates = db
    .prepare(
      [
        "SELECT id, organization_id, slug, name, event_type, title_pattern, default_location,",
        "operation_focus, notes, default_duration_minutes",
        "FROM event_templates",
        "WHERE organization_id = ?",
        "ORDER BY name ASC",
      ].join(" "),
    )
    .all(resolvedOrganizationId) as TemplateRow[];
  const requirements = db
    .prepare(
      [
        "SELECT r.id, r.template_id, r.team_id, t.name AS team_name, r.required_count, r.instructions",
        "FROM event_template_requirements r",
        "INNER JOIN event_templates et ON et.id = r.template_id",
        "INNER JOIN teams t ON t.id = r.team_id",
        "WHERE et.organization_id = ?",
        "ORDER BY t.name ASC",
      ].join(" "),
    )
    .all(resolvedOrganizationId) as TemplateRequirementRow[];
  const requirementsByTemplate = groupBy(requirements, (row) => row.template_id);

  return templates.map((template) => ({
    id: template.id,
    organizationId: template.organization_id,
    slug: template.slug,
    name: template.name,
    eventType: template.event_type,
    titlePattern: template.title_pattern,
    defaultLocation: template.default_location,
    operationFocus: template.operation_focus,
    notes: template.notes,
    defaultDurationMinutes: template.default_duration_minutes,
    teamRequirements: (requirementsByTemplate.get(template.id) ?? []).map((row) => ({
      id: row.id,
      teamId: row.team_id,
      teamName: row.team_name,
      requiredCount: row.required_count,
      instructions: row.instructions,
    })),
  }));
}

export async function listRecurringPatterns(
  organizationId?: string | null,
): Promise<RecurringServicePattern[]> {
  const resolvedOrganizationId = await resolveOrganizationId(organizationId);
  const db = getDatabase();
  const rows = db
    .prepare(
      [
        "SELECT p.id, p.organization_id, p.name, p.weekday, p.start_time, p.duration_minutes,",
        "p.location, p.event_type, p.template_id, t.name AS template_name, p.active",
        "FROM recurring_service_patterns p",
        "LEFT JOIN event_templates t ON t.id = p.template_id",
        "WHERE p.organization_id = ?",
        "ORDER BY p.weekday ASC, p.start_time ASC",
      ].join(" "),
    )
    .all(resolvedOrganizationId) as PatternRow[];

  return rows.map((row) => ({
    id: row.id,
    organizationId: row.organization_id,
    name: row.name,
    weekday: row.weekday,
    startTime: row.start_time,
    durationMinutes: row.duration_minutes,
    location: row.location,
    eventType: row.event_type,
    templateId: row.template_id ?? undefined,
    templateName: row.template_name ?? undefined,
    active: Boolean(row.active),
  }));
}

export async function listVolunteerTracks(
  organizationId?: string | null,
): Promise<VolunteerTrack[]> {
  const resolvedOrganizationId = await resolveOrganizationId(organizationId);
  const db = getDatabase();
  const rows = db
    .prepare(
      [
        "SELECT v.id, v.organization_id, v.team_id, t.name AS team_name, v.name, v.stage_label,",
        "v.description, v.target_days, v.shadow_events_required",
        "FROM volunteer_tracks v",
        "LEFT JOIN teams t ON t.id = v.team_id",
        "WHERE v.organization_id = ?",
        "ORDER BY v.name ASC",
      ].join(" "),
    )
    .all(resolvedOrganizationId) as TrackRow[];

  return rows.map((row) => ({
    id: row.id,
    organizationId: row.organization_id,
    teamId: row.team_id ?? undefined,
    teamName: row.team_name ?? undefined,
    name: row.name,
    stageLabel: row.stage_label,
    description: row.description,
    targetDays: row.target_days,
    shadowEventsRequired: row.shadow_events_required,
  }));
}

export async function listNotificationJobs(options?: {
  organizationId?: string | null;
  limit?: number;
}) {
  const db = getDatabase();
  const limit = options?.limit ?? 24;
  const rows = options?.organizationId
    ? (db
        .prepare(
          [
            "SELECT nj.id, nj.organization_id, o.name AS organization_name, nj.event_id, e.title AS event_title,",
            "nj.assignment_id, nj.membership_id, nj.channel, nj.kind, nj.status, nj.scheduled_for,",
            "nj.processed_at, nj.payload_summary, nj.created_at",
            "FROM notification_jobs nj",
            "INNER JOIN organizations o ON o.id = nj.organization_id",
            "LEFT JOIN events e ON e.id = nj.event_id",
            "WHERE nj.organization_id = ?",
            "ORDER BY datetime(nj.created_at) DESC",
            "LIMIT ?",
          ].join(" "),
        )
        .all(options.organizationId, limit) as NotificationRow[])
    : (db
        .prepare(
          [
            "SELECT nj.id, nj.organization_id, o.name AS organization_name, nj.event_id, e.title AS event_title,",
            "nj.assignment_id, nj.membership_id, nj.channel, nj.kind, nj.status, nj.scheduled_for,",
            "nj.processed_at, nj.payload_summary, nj.created_at",
            "FROM notification_jobs nj",
            "INNER JOIN organizations o ON o.id = nj.organization_id",
            "LEFT JOIN events e ON e.id = nj.event_id",
            "ORDER BY datetime(nj.created_at) DESC",
            "LIMIT ?",
          ].join(" "),
        )
        .all(limit) as NotificationRow[]);

  return rows.map(mapNotificationRow);
}

export async function listExportJobs(options?: {
  organizationId?: string | null;
  limit?: number;
}) {
  const db = getDatabase();
  const limit = options?.limit ?? 24;
  const rows = options?.organizationId
    ? (db
        .prepare(
          [
            "SELECT ej.id, ej.organization_id, o.name AS organization_name, ej.requested_by_user_id,",
            "ej.requested_by_name, ej.kind, ej.status, ej.file_name, ej.payload_summary, ej.created_at, ej.completed_at",
            "FROM export_jobs ej",
            "LEFT JOIN organizations o ON o.id = ej.organization_id",
            "WHERE ej.organization_id = ?",
            "ORDER BY datetime(ej.created_at) DESC",
            "LIMIT ?",
          ].join(" "),
        )
        .all(options.organizationId, limit) as ExportRow[])
    : (db
        .prepare(
          [
            "SELECT ej.id, ej.organization_id, o.name AS organization_name, ej.requested_by_user_id,",
            "ej.requested_by_name, ej.kind, ej.status, ej.file_name, ej.payload_summary, ej.created_at, ej.completed_at",
            "FROM export_jobs ej",
            "LEFT JOIN organizations o ON o.id = ej.organization_id",
            "ORDER BY datetime(ej.created_at) DESC",
            "LIMIT ?",
          ].join(" "),
        )
        .all(limit) as ExportRow[]);

  return rows.map((row) => ({
    id: row.id,
    organizationId: row.organization_id ?? undefined,
    organizationName: row.organization_name ?? undefined,
    requestedByUserId: row.requested_by_user_id,
    requestedByName: row.requested_by_name,
    kind: row.kind,
    status: row.status,
    fileName: row.file_name ?? undefined,
    payloadSummary: row.payload_summary,
    createdAt: row.created_at,
    completedAt: row.completed_at ?? undefined,
  }));
}

export async function updateOrganizationBranding(
  organizationId: string,
  input: OrganizationBrandingInput,
) {
  const db = getDatabase();
  db.prepare(
    [
      "UPDATE organization_branding SET",
      "  app_name = ?,",
      "  short_name = ?,",
      "  logo_mark = ?,",
      "  logo_mark_dark = ?,",
      "  logo_horizontal_mark = ?,",
      "  logo_horizontal_mark_dark = ?,",
      "  favicon_mark = ?,",
      "  cover_image = ?,",
      "  hero_title = ?,",
      "  hero_subtitle = ?,",
      "  welcome_message = ?,",
      "  public_blurb = ?,",
      "  metadata_title = ?,",
      "  metadata_description = ?,",
      "  announcement_footer = ?,",
      "  export_prefix = ?,",
      "  preset_key = ?,",
      "  accent_color = ?,",
      "  accent_strong_color = ?,",
      "  background_color = ?,",
      "  background_soft_color = ?,",
      "  surface_color = ?,",
      "  surface_strong_color = ?,",
      "  foreground_color = ?,",
      "  foreground_soft_color = ?,",
      "  updated_at = datetime('now')",
      "WHERE organization_id = ?",
    ].join(" "),
  ).run(
    input.appName,
    input.shortName,
    input.logoMark,
    input.logoMarkDark,
    input.logoHorizontalMark,
    input.logoHorizontalMarkDark,
    input.faviconMark,
    input.coverImage,
    input.heroTitle,
    input.heroSubtitle,
    input.welcomeMessage,
    input.publicBlurb,
    input.metadataTitle,
    input.metadataDescription,
    input.announcementFooter,
    input.exportPrefix,
    input.presetKey,
    input.accentColor,
    input.accentStrongColor,
    input.backgroundColor,
    input.backgroundSoftColor,
    input.surfaceColor,
    input.surfaceStrongColor,
    input.foregroundColor,
    input.foregroundSoftColor,
    organizationId,
  );
}

export async function updateOrganizationSettings(
  organizationId: string,
  input: OrganizationSettingsInput,
) {
  const db = getDatabase();
  db.prepare(
    [
      "UPDATE organization_settings SET",
      "  team_label = ?,",
      "  team_label_plural = ?,",
      "  member_label = ?,",
      "  member_label_plural = ?,",
      "  event_label = ?,",
      "  event_label_plural = ?,",
      "  schedule_label = ?,",
      "  service_label = ?,",
      "  primary_use_case = ?,",
      "  support_email = ?,",
      "  default_venue = ?,",
      "  primary_domain = ?,",
      "  domain_aliases = ?,",
      "  starter_pack = ?,",
      "  enable_automation = ?,",
      "  enable_notifications = ?,",
      "  enable_training_tracks = ?,",
      "  enable_exports = ?,",
      "  updated_at = datetime('now')",
      "WHERE organization_id = ?",
    ].join(" "),
  ).run(
    input.teamLabel,
    input.teamLabelPlural,
    input.memberLabel,
    input.memberLabelPlural,
    input.eventLabel,
    input.eventLabelPlural,
    input.scheduleLabel,
    input.serviceLabel,
    input.primaryUseCase,
    input.supportEmail,
    input.defaultVenue,
    input.primaryDomain,
    input.domainAliases,
    input.starterPack,
    Number(input.enableAutomation),
    Number(input.enableNotifications),
    Number(input.enableTrainingTracks),
    Number(input.enableExports),
    organizationId,
  );
}

export async function listBrandingRevisions(
  organizationId?: string | null,
): Promise<BrandingRevision[]> {
  const resolvedOrganizationId = await resolveOrganizationId(organizationId);
  const db = getDatabase();
  const rows = db
    .prepare(
      [
        "SELECT id, organization_id, actor_user_id, actor_name, summary, snapshot_json, created_at",
        "FROM branding_revisions",
        "WHERE organization_id = ?",
        "ORDER BY datetime(created_at) DESC",
        "LIMIT 12",
      ].join(" "),
    )
    .all(resolvedOrganizationId) as BrandingRevisionRow[];

  return rows.map((row) => ({
    id: row.id,
    organizationId: row.organization_id,
    actorUserId: row.actor_user_id ?? undefined,
    actorName: row.actor_name,
    summary: row.summary,
    createdAt: row.created_at,
  }));
}

export async function createBrandingRevision(options: {
  organizationId: string;
  actorUserId?: string | null;
  actorName: string;
  summary: string;
  snapshot: OrganizationBrandingInput;
}) {
  const db = getDatabase();
  db.prepare(
    [
      "INSERT INTO branding_revisions (",
      "  id, organization_id, actor_user_id, actor_name, summary, snapshot_json, created_at",
      ") VALUES (?, ?, ?, ?, ?, ?, datetime('now'))",
    ].join(" "),
  ).run(
    `brev_${randomUUID()}`,
    options.organizationId,
    options.actorUserId ?? null,
    options.actorName,
    options.summary,
    JSON.stringify(options.snapshot),
  );
}

export async function restoreBrandingRevision(options: {
  organizationId: string;
  revisionId: string;
}) {
  const db = getDatabase();
  const row = db
    .prepare(
      [
        "SELECT id, organization_id, actor_user_id, actor_name, summary, snapshot_json, created_at",
        "FROM branding_revisions",
        "WHERE id = ? AND organization_id = ?",
      ].join(" "),
    )
    .get(options.revisionId, options.organizationId) as BrandingRevisionRow | undefined;

  if (!row) {
    throw new Error("BRANDING_REVISION_NOT_FOUND");
  }

  const snapshot = JSON.parse(row.snapshot_json) as OrganizationBrandingInput;
  await updateOrganizationBranding(options.organizationId, snapshot);
  return snapshot;
}

export async function syncTenantDomainsFromSettings(organizationId: string) {
  const organization = await getOrganizationSummary(organizationId);
  const currentDomains = await listTenantDomains(organizationId);
  const currentByHost = new Map(currentDomains.map((domain) => [domain.host, domain]));
  const desiredDomains = [
    organization.settings.primaryDomain.trim(),
    ...organization.settings.domainAliases
      .split(/[\n,]+/)
      .map((entry) => entry.trim().toLowerCase())
      .filter(Boolean),
  ].filter(Boolean);

  for (const host of desiredDomains) {
    const role: OrganizationDomain["role"] =
      host === organization.settings.primaryDomain.trim().toLowerCase() ? "primary" : "alias";
    const verificationMethod: OrganizationDomain["verificationMethod"] = host.includes("localhost")
      ? "manual"
      : "cname";
    const current = currentByHost.get(host);

    if (!current) {
      await createTenantDomain(organizationId, {
        host,
        role,
        verificationMethod,
      });
      continue;
    }

    if (current.role !== role) {
      const db = getDatabase();

      if (role === "primary") {
        db.prepare(
          [
            "UPDATE tenant_domains",
            "SET role = 'alias', updated_at = datetime('now')",
            "WHERE organization_id = ? AND role = 'primary' AND id != ?",
          ].join(" "),
        ).run(organizationId, current.id);
      }

      db.prepare(
        [
          "UPDATE tenant_domains",
          "SET role = ?, updated_at = datetime('now')",
          "WHERE id = ? AND organization_id = ?",
        ].join(" "),
      ).run(role, current.id, organizationId);
    }
  }
}

export async function findOrganizationByDomain(host?: string | null) {
  const normalizedHost = host?.trim().toLowerCase();

  if (!normalizedHost) {
    return null;
  }

  const db = getDatabase();
  const match = db
    .prepare(
      [
        "SELECT organization_id",
        "FROM tenant_domains",
        "WHERE host = ? AND status IN ('verified', 'live')",
        "ORDER BY CASE status WHEN 'live' THEN 0 ELSE 1 END",
        "LIMIT 1",
      ].join(" "),
    )
    .get(normalizedHost) as { organization_id: string } | undefined;

  if (match?.organization_id) {
    return getOrganizationSummary(match.organization_id);
  }

  const allOrganizations = await listAllOrganizations();
  return (
    allOrganizations.find((organization) =>
      matchesOrganizationDomain(organization.settings, normalizedHost),
    ) ?? null
  );
}

export async function createEventTemplate(
  organizationId: string,
  input: EventTemplateInput,
) {
  runTransaction((db) => {
    const templateId = `template_${randomUUID()}`;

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
      input.slug,
      input.name,
      input.eventType,
      input.titlePattern,
      input.defaultLocation,
      input.operationFocus,
      input.notes,
      input.defaultDurationMinutes,
    );

    for (const requirement of input.requirements) {
      db.prepare(
        [
          "INSERT INTO event_template_requirements (",
          "  id, template_id, team_id, required_count, instructions",
          ") VALUES (?, ?, ?, ?, ?)",
        ].join(" "),
      ).run(
        `tmplreq_${randomUUID()}`,
        templateId,
        requirement.teamId,
        requirement.requiredCount,
        requirement.instructions,
      );
    }
  });
}

export async function createRecurringPattern(
  organizationId: string,
  input: RecurringPatternInput,
) {
  const db = getDatabase();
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
    input.name,
    input.weekday,
    input.startTime,
    input.durationMinutes,
    input.location,
    input.eventType,
    input.templateId ?? null,
    Number(input.active),
  );
}

export async function createVolunteerTrack(
  organizationId: string,
  input: VolunteerTrackInput,
) {
  const db = getDatabase();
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
    input.teamId ?? null,
    input.name,
    input.stageLabel,
    input.description,
    input.targetDays,
    input.shadowEventsRequired,
  );
}

export async function queueAnnouncementJob(options: {
  organizationId: string;
  eventId?: string | null;
  assignmentId?: string | null;
  kind: NotificationJob["kind"];
  channel: NotificationJob["channel"];
  payloadSummary: string;
  scheduledFor?: string;
}) {
  const db = getDatabase();
  db.prepare(
    [
      "INSERT INTO notification_jobs (",
      "  id, organization_id, event_id, assignment_id, membership_id, channel, kind, status,",
      "  scheduled_for, payload_summary, processed_at, created_at, attempt_count, next_retry_at, last_error, external_reference",
      ") VALUES (?, ?, ?, ?, NULL, ?, ?, 'queued', ?, ?, NULL, datetime('now'), 0, NULL, NULL, NULL)",
    ].join(" "),
  ).run(
    `njob_${randomUUID()}`,
    options.organizationId,
    options.eventId ?? null,
    options.assignmentId ?? null,
    options.channel,
    options.kind,
    options.scheduledFor ?? new Date().toISOString(),
    options.payloadSummary,
  );
}

export async function processQueuedNotificationJobs(organizationId?: string | null) {
  const resolvedOrganizationId = organizationId
    ? organizationId
    : await resolveOrganizationId(undefined);
  const db = getDatabase();
  const queuedJobs = db
    .prepare(
      [
        "SELECT id, channel, payload_summary, attempt_count",
        "FROM notification_jobs",
        "WHERE organization_id = ? AND status = 'queued'",
        "ORDER BY datetime(created_at) ASC",
      ].join(" "),
    )
    .all(resolvedOrganizationId) as Array<{
    id: string;
    channel: NotificationJob["channel"];
    payload_summary: string;
    attempt_count: number;
  }>;
  const channels = await listDeliveryChannels(resolvedOrganizationId);
  const channelMap = new Map(channels.map((channel) => [channel.channel, channel]));

  for (const job of queuedJobs) {
    const channelConfig = channelMap.get(job.channel);
    const providerKey =
      channelConfig?.providerKey ??
      (job.channel === "internal"
        ? "in-app"
        : job.channel === "email"
          ? "sandbox-email"
          : "sandbox-whatsapp");
    const channelStatus = channelConfig?.status ?? (job.channel === "internal" ? "live" : "ready");
    const attemptStatus =
      channelStatus === "error"
        ? "failed"
        : providerKey.startsWith("sandbox-")
          ? "sandbox"
          : "sent";
    const jobStatus = attemptStatus === "failed" ? "failed" : "sent";
    const externalReference =
      attemptStatus === "failed" ? null : `${providerKey}_${job.id.replace(/^njob_/, "")}`;

    db.prepare(
      [
        "INSERT INTO delivery_attempts (",
        "  id, notification_job_id, organization_id, channel, provider_key, status, request_summary,",
        "  response_summary, external_reference, created_at, processed_at",
        ") VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))",
      ].join(" "),
    ).run(
      `attempt_${randomUUID()}`,
      job.id,
      resolvedOrganizationId,
      job.channel,
      providerKey,
      attemptStatus,
      job.payload_summary,
      attemptStatus === "failed"
        ? `Canal ${job.channel} nao esta pronto para envio.`
        : attemptStatus === "sandbox"
          ? `Evento capturado em sandbox por ${providerKey}.`
          : `Mensagem aceita pelo provider ${providerKey}.`,
      externalReference,
    );

    db.prepare(
      [
        "UPDATE notification_jobs",
        "SET status = ?, processed_at = datetime('now'), attempt_count = ?, next_retry_at = ?, last_error = ?, external_reference = ?",
        "WHERE id = ?",
      ].join(" "),
    ).run(
      jobStatus,
      job.attempt_count + 1,
      attemptStatus === "failed" ? new Date(Date.now() + 15 * 60 * 1000).toISOString() : null,
      attemptStatus === "failed" ? `Provider ${providerKey} indisponivel para ${job.channel}.` : null,
      externalReference,
      job.id,
    );
  }
}

export async function createExportJob(options: {
  organizationId?: string | null;
  requestedByUserId: string;
  requestedByName: string;
  kind: ExportJob["kind"];
  payloadSummary: string;
}) {
  const db = getDatabase();
  db.prepare(
    [
      "INSERT INTO export_jobs (",
      "  id, organization_id, requested_by_user_id, requested_by_name, kind, status, file_name,",
      "  payload_summary, created_at, completed_at",
      ") VALUES (?, ?, ?, ?, ?, 'queued', NULL, ?, datetime('now'), NULL)",
    ].join(" "),
  ).run(
    `xjob_${randomUUID()}`,
    options.organizationId ?? null,
    options.requestedByUserId,
    options.requestedByName,
    options.kind,
    options.payloadSummary,
  );
}

export async function completeQueuedExportJobs(organizationId?: string | null) {
  const db = getDatabase();

  if (organizationId) {
    const organization = await getOrganizationSummary(organizationId);
    const queuedJobs = db
      .prepare(
        [
          "SELECT id, kind",
          "FROM export_jobs",
          "WHERE organization_id = ? AND status = 'queued'",
        ].join(" "),
      )
      .all(organizationId) as Array<{ id: string; kind: ExportJob["kind"] }>;

    for (const job of queuedJobs) {
      db.prepare(
        [
          "UPDATE export_jobs",
          "SET status = 'completed', file_name = ?, completed_at = datetime('now')",
          "WHERE id = ?",
        ].join(" "),
      ).run(
        buildExportFileName({
          kind: job.kind,
          organization,
          jobId: job.id,
        }),
        job.id,
      );
    }

    return;
  }

  const queuedJobs = db
    .prepare(
      [
        "SELECT id, organization_id, kind",
        "FROM export_jobs",
        "WHERE status = 'queued'",
      ].join(" "),
    )
    .all() as Array<{
    id: string;
    organization_id: string | null;
    kind: ExportJob["kind"];
  }>;

  const organizations = await listAllOrganizations();
  const organizationById = new Map(organizations.map((organization) => [organization.id, organization]));

  for (const job of queuedJobs) {
    const organization = job.organization_id ? organizationById.get(job.organization_id) : undefined;

    db.prepare(
      [
        "UPDATE export_jobs",
        "SET status = 'completed', file_name = ?, completed_at = datetime('now')",
        "WHERE id = ?",
      ].join(" "),
    ).run(
      organization
        ? buildExportFileName({
            kind: job.kind,
            organization,
            jobId: job.id,
          })
        : `${job.kind}-${job.id.replace(/^xjob_/, "")}.csv`,
      job.id,
    );
  }
}

export async function generateEventFromPattern(patternId: string) {
  const db = getDatabase();
  const pattern = db
    .prepare(
      [
        "SELECT p.id, p.organization_id, p.name, p.weekday, p.start_time, p.duration_minutes,",
        "p.location, p.event_type, p.template_id, t.title_pattern, t.notes, t.operation_focus",
        "FROM recurring_service_patterns p",
        "LEFT JOIN event_templates t ON t.id = p.template_id",
        "WHERE p.id = ?",
      ].join(" "),
    )
    .get(patternId) as
    | {
        id: string;
        organization_id: string;
        name: string;
        weekday: number;
        start_time: string;
        duration_minutes: number;
        location: string;
        event_type: string;
        template_id: string | null;
        title_pattern: string | null;
        notes: string | null;
        operation_focus: string | null;
      }
    | undefined;

  if (!pattern) {
    throw new Error("PATTERN_NOT_FOUND");
  }

  const latestEvent = db
    .prepare(
      [
        "SELECT starts_at",
        "FROM events",
        "WHERE recurring_pattern_id = ?",
        "ORDER BY datetime(starts_at) DESC",
        "LIMIT 1",
      ].join(" "),
    )
    .get(patternId) as { starts_at: string } | undefined;

  const occurrence = getNextOccurrence(
    pattern.weekday,
    pattern.start_time,
    latestEvent ? new Date(latestEvent.starts_at) : new Date(),
  );
  const endsAt = new Date(occurrence.getTime() + pattern.duration_minutes * 60 * 1000);
  const titleBase = pattern.title_pattern ?? pattern.name;
  const title = `${titleBase} ${occurrence.toLocaleDateString("pt-BR")}`;
  const slug = normalizeSlug(`${titleBase}-${occurrence.toISOString().slice(0, 10)}`);

  runTransaction((transactionDb) => {
    const eventId = `event_${randomUUID()}`;

    transactionDb.prepare(
      [
        "INSERT INTO events (",
        "  id, organization_id, event_template_id, recurring_pattern_id, slug, title, event_type,",
        "  status, starts_at, ends_at, location, notes, operation_focus, created_at, updated_at",
        ") VALUES (?, ?, ?, ?, ?, ?, ?, 'scheduled', ?, ?, ?, ?, ?, datetime('now'), datetime('now'))",
      ].join(" "),
    ).run(
      eventId,
      pattern.organization_id,
      pattern.template_id ?? null,
      pattern.id,
      slug,
      title,
      pattern.event_type,
      occurrence.toISOString(),
      endsAt.toISOString(),
      pattern.location,
      pattern.notes ?? `Gerado automaticamente a partir do padrao ${pattern.name}.`,
      pattern.operation_focus ?? `Evento gerado a partir do padrao ${pattern.name}.`,
    );

    if (pattern.template_id) {
      const requirements = transactionDb
        .prepare(
          [
            "SELECT team_id, required_count, instructions",
            "FROM event_template_requirements",
            "WHERE template_id = ?",
          ].join(" "),
        )
        .all(pattern.template_id) as Array<{
        team_id: string;
        required_count: number;
        instructions: string;
      }>;

      for (const requirement of requirements) {
        transactionDb.prepare(
          [
            "INSERT INTO event_requirements (",
            "  id, event_id, team_id, required_count, instructions",
            ") VALUES (?, ?, ?, ?, ?)",
          ].join(" "),
        ).run(
          `requirement_${randomUUID()}`,
          eventId,
          requirement.team_id,
          requirement.required_count,
          requirement.instructions,
        );
      }
    }
  });
}

function getNextOccurrence(weekday: number, startTime: string, fromDate: Date) {
  const [hours, minutes] = startTime.split(":").map((value) => Number.parseInt(value, 10));
  const anchor = new Date(fromDate);
  anchor.setDate(anchor.getDate() + 1);
  const next = new Date(anchor);
  const dayDiff = (weekday - anchor.getDay() + 7) % 7;
  next.setDate(anchor.getDate() + dayDiff);
  next.setHours(hours, minutes, 0, 0);
  return next;
}

function normalizeSlug(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function mapOrganizationRow(row: OrganizationRow): OrganizationSummary {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    segment: row.segment,
    regionLabel: row.region_label,
    defaultTimezone: row.default_timezone,
    branding: {
      appName: row.app_name,
      shortName: row.short_name,
      logoMark: row.logo_mark,
      logoMarkDark: row.logo_mark_dark,
      logoHorizontalMark: row.logo_horizontal_mark,
      logoHorizontalMarkDark: row.logo_horizontal_mark_dark,
      faviconMark: row.favicon_mark,
      coverImage: row.cover_image,
      heroTitle: row.hero_title,
      heroSubtitle: row.hero_subtitle,
      welcomeMessage: row.welcome_message,
      publicBlurb: row.public_blurb,
      metadataTitle: row.metadata_title,
      metadataDescription: row.metadata_description,
      announcementFooter: row.announcement_footer,
      exportPrefix: row.export_prefix,
      presetKey: row.preset_key,
      accentColor: row.accent_color,
      accentStrongColor: row.accent_strong_color,
      backgroundColor: row.background_color,
      backgroundSoftColor: row.background_soft_color,
      surfaceColor: row.surface_color,
      surfaceStrongColor: row.surface_strong_color,
      foregroundColor: row.foreground_color,
      foregroundSoftColor: row.foreground_soft_color,
    },
    settings: {
      teamLabel: row.team_label,
      teamLabelPlural: row.team_label_plural,
      memberLabel: row.member_label,
      memberLabelPlural: row.member_label_plural,
      eventLabel: row.event_label,
      eventLabelPlural: row.event_label_plural,
      scheduleLabel: row.schedule_label,
      serviceLabel: row.service_label,
      primaryUseCase: row.primary_use_case,
      supportEmail: row.support_email,
      defaultVenue: row.default_venue,
      primaryDomain: row.primary_domain,
      domainAliases: row.domain_aliases,
      starterPack: row.starter_pack,
      enableAutomation: Boolean(row.enable_automation),
      enableNotifications: Boolean(row.enable_notifications),
      enableTrainingTracks: Boolean(row.enable_training_tracks),
      enableExports: Boolean(row.enable_exports),
    },
  };
}

async function listAllOrganizations() {
  const db = getDatabase();
  const rows = db
    .prepare(
      [
        "SELECT",
        "  o.id, o.slug, o.name, o.segment, o.region_label, o.default_timezone,",
        "  b.app_name, b.short_name, b.logo_mark, b.logo_mark_dark,",
        "  b.logo_horizontal_mark, b.logo_horizontal_mark_dark, b.favicon_mark, b.cover_image,",
        "  b.hero_title, b.hero_subtitle, b.welcome_message, b.public_blurb,",
        "  b.metadata_title, b.metadata_description, b.announcement_footer, b.export_prefix, b.preset_key,",
        "  b.accent_color, b.accent_strong_color, b.background_color, b.background_soft_color,",
        "  b.surface_color, b.surface_strong_color, b.foreground_color, b.foreground_soft_color,",
        "  s.team_label, s.team_label_plural, s.member_label, s.member_label_plural,",
        "  s.event_label, s.event_label_plural, s.schedule_label, s.service_label,",
        "  s.primary_use_case, s.support_email, s.default_venue, s.primary_domain, s.domain_aliases, s.starter_pack,",
        "  s.enable_automation, s.enable_notifications, s.enable_training_tracks, s.enable_exports",
        "FROM organizations o",
        "INNER JOIN organization_branding b ON b.organization_id = o.id",
        "INNER JOIN organization_settings s ON s.organization_id = o.id",
        "WHERE o.active = 1",
        "ORDER BY o.name ASC",
      ].join(" "),
    )
    .all() as OrganizationRow[];

  return rows.map(mapOrganizationRow);
}

function mapNotificationRow(row: NotificationRow): NotificationJob {
  return {
    id: row.id,
    organizationId: row.organization_id,
    organizationName: row.organization_name,
    eventId: row.event_id ?? undefined,
    eventTitle: row.event_title ?? undefined,
    assignmentId: row.assignment_id ?? undefined,
    membershipId: row.membership_id ?? undefined,
    channel: row.channel,
    kind: row.kind,
    status: row.status,
    scheduledFor: row.scheduled_for,
    processedAt: row.processed_at ?? undefined,
    payloadSummary: row.payload_summary,
    createdAt: row.created_at,
  };
}

function groupBy<T>(items: T[], getKey: (item: T) => string) {
  const map = new Map<string, T[]>();

  for (const item of items) {
    const key = getKey(item);
    const bucket = map.get(key) ?? [];
    bucket.push(item);
    map.set(key, bucket);
  }

  return map;
}
