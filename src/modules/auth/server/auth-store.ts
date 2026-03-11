import "server-only";

import type { AuthSession } from "../model/auth-session";
import { verifyPassword } from "./password";
import { getDatabase } from "@/shared/server/sqlite";

interface SessionRow {
  user_id: string;
  user_name: string;
  user_email: string;
  platform_role: "platform_admin" | null;
  membership_id: string;
  membership_role: "admin" | "coordinator" | "member";
  is_default: number;
  organization_id: string;
  organization_slug: string;
  organization_name: string;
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

interface AccountRow {
  id: string;
  password_hash: string;
  status: "active" | "disabled";
}

export async function authenticateAccount(email: string, password: string) {
  const db = getDatabase();
  const normalizedEmail = email.trim().toLowerCase();
  const account = db
    .prepare(
      "SELECT id, password_hash, status FROM user_accounts WHERE lower(email) = ?",
    )
    .get(normalizedEmail) as AccountRow | undefined;

  if (!account || account.status !== "active") {
    return null;
  }

  if (!verifyPassword(password, account.password_hash)) {
    return null;
  }

  db.prepare(
    "UPDATE user_accounts SET last_login_at = datetime('now'), updated_at = datetime('now') WHERE id = ?",
  ).run(account.id);

  return buildSessionForAccount(account.id);
}

export async function buildSessionForAccount(
  accountId: string,
  organizationId?: string | null,
): Promise<AuthSession | null> {
  const db = getDatabase();
  const rows = db
    .prepare(
      [
        "SELECT",
        "  u.id AS user_id,",
        "  u.name AS user_name,",
        "  u.email AS user_email,",
        "  u.platform_role,",
        "  m.id AS membership_id,",
        "  m.role AS membership_role,",
        "  m.is_default,",
        "  o.id AS organization_id,",
        "  o.slug AS organization_slug,",
        "  o.name AS organization_name,",
        "  o.segment,",
        "  o.region_label,",
        "  o.default_timezone,",
        "  b.app_name,",
        "  b.short_name,",
        "  b.logo_mark,",
        "  b.logo_mark_dark,",
        "  b.logo_horizontal_mark,",
        "  b.logo_horizontal_mark_dark,",
        "  b.favicon_mark,",
        "  b.cover_image,",
        "  b.hero_title,",
        "  b.hero_subtitle,",
        "  b.welcome_message,",
        "  b.public_blurb,",
        "  b.metadata_title,",
        "  b.metadata_description,",
        "  b.announcement_footer,",
        "  b.export_prefix,",
        "  b.preset_key,",
        "  b.accent_color,",
        "  b.accent_strong_color,",
        "  b.background_color,",
        "  b.background_soft_color,",
        "  b.surface_color,",
        "  b.surface_strong_color,",
        "  b.foreground_color,",
        "  b.foreground_soft_color,",
        "  s.team_label,",
        "  s.team_label_plural,",
        "  s.member_label,",
        "  s.member_label_plural,",
        "  s.event_label,",
        "  s.event_label_plural,",
        "  s.schedule_label,",
        "  s.service_label,",
        "  s.primary_use_case,",
        "  s.support_email,",
        "  s.default_venue,",
        "  s.primary_domain,",
        "  s.domain_aliases,",
        "  s.starter_pack,",
        "  s.enable_automation,",
        "  s.enable_notifications,",
        "  s.enable_training_tracks,",
        "  s.enable_exports",
        "FROM user_accounts u",
        "INNER JOIN organization_memberships m ON m.user_id = u.id",
        "INNER JOIN organizations o ON o.id = m.organization_id",
        "INNER JOIN organization_branding b ON b.organization_id = o.id",
        "INNER JOIN organization_settings s ON s.organization_id = o.id",
        "WHERE u.id = ?",
        "ORDER BY m.is_default DESC, o.name ASC",
      ].join(" "),
    )
    .all(accountId) as SessionRow[];

  if (!rows.length) {
    return null;
  }

  const selectedRow =
    rows.find((row) => row.organization_id === organizationId) ??
    rows.find((row) => Boolean(row.is_default)) ??
    rows[0];

  return {
    user: {
      id: selectedRow.user_id,
      name: selectedRow.user_name,
      email: selectedRow.user_email,
      role: selectedRow.membership_role,
      platformRole: selectedRow.platform_role ?? undefined,
    },
    organization: {
      id: selectedRow.organization_id,
      slug: selectedRow.organization_slug,
      name: selectedRow.organization_name,
      segment: selectedRow.segment,
      regionLabel: selectedRow.region_label,
      defaultTimezone: selectedRow.default_timezone,
      branding: {
        appName: selectedRow.app_name,
        shortName: selectedRow.short_name,
        logoMark: selectedRow.logo_mark,
        logoMarkDark: selectedRow.logo_mark_dark,
        logoHorizontalMark: selectedRow.logo_horizontal_mark,
        logoHorizontalMarkDark: selectedRow.logo_horizontal_mark_dark,
        faviconMark: selectedRow.favicon_mark,
        coverImage: selectedRow.cover_image,
        heroTitle: selectedRow.hero_title,
        heroSubtitle: selectedRow.hero_subtitle,
        welcomeMessage: selectedRow.welcome_message,
        publicBlurb: selectedRow.public_blurb,
        metadataTitle: selectedRow.metadata_title,
        metadataDescription: selectedRow.metadata_description,
        announcementFooter: selectedRow.announcement_footer,
        exportPrefix: selectedRow.export_prefix,
        presetKey: selectedRow.preset_key,
        accentColor: selectedRow.accent_color,
        accentStrongColor: selectedRow.accent_strong_color,
        backgroundColor: selectedRow.background_color,
        backgroundSoftColor: selectedRow.background_soft_color,
        surfaceColor: selectedRow.surface_color,
        surfaceStrongColor: selectedRow.surface_strong_color,
        foregroundColor: selectedRow.foreground_color,
        foregroundSoftColor: selectedRow.foreground_soft_color,
      },
      settings: {
        teamLabel: selectedRow.team_label,
        teamLabelPlural: selectedRow.team_label_plural,
        memberLabel: selectedRow.member_label,
        memberLabelPlural: selectedRow.member_label_plural,
        eventLabel: selectedRow.event_label,
        eventLabelPlural: selectedRow.event_label_plural,
        scheduleLabel: selectedRow.schedule_label,
        serviceLabel: selectedRow.service_label,
        primaryUseCase: selectedRow.primary_use_case,
        supportEmail: selectedRow.support_email,
        defaultVenue: selectedRow.default_venue,
        primaryDomain: selectedRow.primary_domain,
        domainAliases: selectedRow.domain_aliases,
        starterPack: selectedRow.starter_pack,
        enableAutomation: Boolean(selectedRow.enable_automation),
        enableNotifications: Boolean(selectedRow.enable_notifications),
        enableTrainingTracks: Boolean(selectedRow.enable_training_tracks),
        enableExports: Boolean(selectedRow.enable_exports),
      },
    },
    memberships: rows.map((row) => ({
      id: row.membership_id,
      organizationId: row.organization_id,
      organizationSlug: row.organization_slug,
      organizationName: row.organization_name,
      appName: row.app_name,
      shortName: row.short_name,
      role: row.membership_role,
      isDefault: Boolean(row.is_default),
    })),
    issuedAt: new Date().toISOString(),
  };
}

export async function listPublicOrganizationCards() {
  const db = getDatabase();
  const rows = db
    .prepare(
      [
        [
          "SELECT",
          "  o.slug,",
          "  o.name,",
          "  b.app_name,",
          "  b.short_name,",
          "  b.logo_mark,",
          "  b.logo_mark_dark,",
          "  b.logo_horizontal_mark,",
          "  b.logo_horizontal_mark_dark,",
          "  b.cover_image,",
          "  b.hero_title,",
          "  b.hero_subtitle,",
          "  b.welcome_message,",
          "  b.public_blurb,",
          "  b.metadata_title,",
          "  b.metadata_description,",
          "  b.announcement_footer,",
          "  b.export_prefix,",
          "  b.preset_key,",
          "  o.segment,",
          "  s.primary_use_case,",
          "  s.support_email,",
          "  s.primary_domain,",
          "  s.domain_aliases,",
          "  s.starter_pack",
        ].join(" "),
        "FROM organizations o",
        "INNER JOIN organization_branding b ON b.organization_id = o.id",
        "INNER JOIN organization_settings s ON s.organization_id = o.id",
        "WHERE o.active = 1",
        "ORDER BY o.name ASC",
      ].join(" "),
    )
    .all() as Array<{
    slug: string;
    name: string;
    app_name: string;
    short_name: string;
    logo_mark: string;
    logo_mark_dark: string;
    logo_horizontal_mark: string;
    logo_horizontal_mark_dark: string;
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
    segment: string;
    primary_use_case: string;
    support_email: string;
    primary_domain: string;
    domain_aliases: string;
    starter_pack: string;
  }>;

  return rows.map((row) => ({
    slug: row.slug,
    name: row.name,
    appName: row.app_name,
    shortName: row.short_name,
    logoMark: row.logo_mark,
    logoMarkDark: row.logo_mark_dark,
    logoHorizontalMark: row.logo_horizontal_mark,
    logoHorizontalMarkDark: row.logo_horizontal_mark_dark,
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
    segment: row.segment,
    primaryUseCase: row.primary_use_case,
    supportEmail: row.support_email,
    primaryDomain: row.primary_domain,
    domainAliases: row.domain_aliases,
    starterPack: row.starter_pack,
  }));
}
