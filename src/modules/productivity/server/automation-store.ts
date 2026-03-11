import "server-only";

import { randomUUID } from "node:crypto";
import { hasPermission, type PermissionKey } from "@/modules/auth/model/permissions";
import type { AuthSession } from "@/modules/auth/model/auth-session";
import { getEventsWorkspaceSnapshot } from "@/modules/events/lib/event-insights";
import { filterEventsForView, getEventsQuickValue } from "@/modules/events/lib/event-query";
import {
  queueCoordinatorDigest,
  queueEventReminders,
} from "@/modules/events/server/event-store";
import { getMemberSnapshot } from "@/modules/members/lib/member-insights";
import { filterMembersForView, getMembersQuickValue } from "@/modules/members/lib/member-query";
import {
  createExportJob,
  queueAnnouncementJob,
} from "@/modules/platform/server/organization-store";
import { getDatabase } from "@/shared/server/sqlite";
import type { AutomationPreset } from "../model/automation";
import { automationActionMeta, type AutomationActionKey } from "../model/automation";
import { sanitizeModuleHref } from "./user-preferences";

interface AutomationPresetRow {
  id: string;
  module_key: AutomationPreset["moduleKey"];
  action_key: AutomationActionKey;
  label: string;
  href: string;
  active: number;
  last_run_at: string | null;
  created_at: string;
  updated_at: string;
}

export async function listAutomationPresets(
  userId: string,
  organizationId: string,
): Promise<AutomationPreset[]> {
  const db = getDatabase();
  const rows = db
    .prepare(
      [
        "SELECT id, module_key, action_key, label, href, active, last_run_at, created_at, updated_at",
        "FROM user_automation_presets",
        "WHERE user_id = ? AND organization_id = ?",
        "ORDER BY active DESC, datetime(updated_at) DESC, datetime(created_at) DESC",
      ].join(" "),
    )
    .all(userId, organizationId) as AutomationPresetRow[];

  return rows.map(mapAutomationPresetRow);
}

export async function createAutomationPreset(options: {
  userId: string;
  organizationId: string;
  label: string;
  actionKey: AutomationActionKey;
  href: string;
}) {
  const db = getDatabase();
  const meta = automationActionMeta[options.actionKey];
  const label = normalizeLabel(options.label);
  const href = sanitizeModuleHref(meta.moduleKey, options.href);

  db.prepare(
    [
      "INSERT INTO user_automation_presets (",
      "  id, user_id, organization_id, module_key, action_key, label, href, active, last_run_at, created_at, updated_at",
      ") VALUES (?, ?, ?, ?, ?, ?, ?, 1, NULL, datetime('now'), datetime('now'))",
    ].join(" "),
  ).run(
    `auto_${randomUUID()}`,
    options.userId,
    options.organizationId,
    meta.moduleKey,
    options.actionKey,
    label,
    href,
  );
}

export async function setAutomationPresetActive(options: {
  userId: string;
  organizationId: string;
  presetId: string;
  active: boolean;
}) {
  const db = getDatabase();
  db.prepare(
    [
      "UPDATE user_automation_presets",
      "SET active = ?, updated_at = datetime('now')",
      "WHERE id = ? AND user_id = ? AND organization_id = ?",
    ].join(" "),
  ).run(Number(options.active), options.presetId, options.userId, options.organizationId);
}

export async function deleteAutomationPreset(options: {
  userId: string;
  organizationId: string;
  presetId: string;
}) {
  const db = getDatabase();
  db.prepare(
    [
      "DELETE FROM user_automation_presets",
      "WHERE id = ? AND user_id = ? AND organization_id = ?",
    ].join(" "),
  ).run(options.presetId, options.userId, options.organizationId);
}

export async function getAutomationPreset(options: {
  userId: string;
  organizationId: string;
  presetId: string;
}) {
  const db = getDatabase();
  const row = db
    .prepare(
      [
        "SELECT id, module_key, action_key, label, href, active, last_run_at, created_at, updated_at",
        "FROM user_automation_presets",
        "WHERE id = ? AND user_id = ? AND organization_id = ?",
      ].join(" "),
    )
    .get(options.presetId, options.userId, options.organizationId) as
    | AutomationPresetRow
    | undefined;

  return row ? mapAutomationPresetRow(row) : null;
}

export async function runAutomationRecipe(options: {
  session: AuthSession;
  actionKey: AutomationActionKey;
  href: string;
  label: string;
}) {
  assertPermissionForAutomation(options.session, options.actionKey);
  const meta = automationActionMeta[options.actionKey];
  const href = sanitizeModuleHref(meta.moduleKey, options.href);

  const queuedCount =
    options.actionKey === "events_reminders"
      ? await runEventRemindersRecipe(options.session, href)
      : options.actionKey === "events_digest"
        ? await runEventDigestRecipe(options.session, href)
        : options.actionKey === "members_followup"
          ? await runMembersFollowupRecipe(options.session, href)
          : await runMembersExportRecipe(options.session, href);

  if (queuedCount <= 0) {
    throw new Error("EMPTY_AUTOMATION");
  }

  return {
    queuedCount,
    href,
    label: options.label,
    actionKey: options.actionKey,
    actionLabel: meta.label,
    moduleKey: meta.moduleKey,
  };
}

export async function markAutomationPresetRun(options: {
  userId: string;
  organizationId: string;
  presetId: string;
}) {
  const db = getDatabase();
  db.prepare(
    [
      "UPDATE user_automation_presets",
      "SET last_run_at = datetime('now'), updated_at = datetime('now')",
      "WHERE id = ? AND user_id = ? AND organization_id = ?",
    ].join(" "),
  ).run(options.presetId, options.userId, options.organizationId);
}

function mapAutomationPresetRow(row: AutomationPresetRow): AutomationPreset {
  return {
    id: row.id,
    moduleKey: row.module_key,
    actionKey: row.action_key,
    label: row.label,
    href: row.href,
    active: Boolean(row.active),
    lastRunAt: row.last_run_at ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function normalizeLabel(value: string) {
  const normalized = value.trim().replace(/\s+/g, " ");

  if (normalized.length < 2 || normalized.length > 40) {
    throw new Error("INVALID_FORM");
  }

  return normalized;
}

function assertPermissionForAutomation(session: AuthSession, actionKey: AutomationActionKey) {
  const permission: PermissionKey =
    actionKey === "events_reminders" || actionKey === "events_digest"
      ? "operations.manage"
      : "members.manage";

  if (!hasPermission(session.user.role, permission, session.user.platformRole)) {
    throw new Error("FORBIDDEN");
  }
}

async function resolveEventsFromHref(session: AuthSession, href: string) {
  const url = new URL(href, "http://localhost");
  const snapshot = await getEventsWorkspaceSnapshot(
    { status: url.searchParams.get("status") ?? undefined },
    session.user.id,
  );

  return filterEventsForView(snapshot.events, {
    query: url.searchParams.get("q")?.trim() ?? "",
    quick: getEventsQuickValue(url.searchParams.get("quick") ?? undefined),
  });
}

async function resolveMembersFromHref(session: AuthSession, href: string) {
  const url = new URL(href, "http://localhost");
  const snapshot = await getMemberSnapshot(
    {
      teamSlug: url.searchParams.get("team") ?? undefined,
      status: url.searchParams.get("status") ?? undefined,
      readiness: url.searchParams.get("readiness") ?? undefined,
    },
    session.user.id,
  );

  return filterMembersForView(snapshot.members, {
    query: url.searchParams.get("q")?.trim() ?? "",
    quick: getMembersQuickValue(url.searchParams.get("quick") ?? undefined),
    sessionUserId: session.user.id,
  });
}

async function runEventRemindersRecipe(session: AuthSession, href: string) {
  const events = (await resolveEventsFromHref(session, href)).filter(
    (event) => event.pendingConfirmations > 0,
  );

  for (const event of events) {
    await queueEventReminders(event.id, session.organization.id);
  }

  return events.length;
}

async function runEventDigestRecipe(session: AuthSession, href: string) {
  const events = (await resolveEventsFromHref(session, href)).filter(
    (event) =>
      event.coverageTone !== "healthy" ||
      event.pendingConfirmations > 0 ||
      event.declinedAssignments > 0,
  );

  for (const event of events) {
    await queueCoordinatorDigest(event.id, session.organization.id);
  }

  return events.length;
}

async function runMembersFollowupRecipe(session: AuthSession, href: string) {
  const members = (await resolveMembersFromHref(session, href)).filter(
    (member) => member.availability !== "available" || member.confirmationRate < 85,
  );

  for (const member of members) {
    await queueAnnouncementJob({
      organizationId: session.organization.id,
      kind: "followup",
      channel: "internal",
      payloadSummary: `Follow-up de disponibilidade para ${member.name}.`,
    });
  }

  return members.length;
}

async function runMembersExportRecipe(session: AuthSession, href: string) {
  const members = await resolveMembersFromHref(session, href);

  if (!members.length) {
    return 0;
  }

  await createExportJob({
    organizationId: session.organization.id,
    requestedByUserId: session.user.id,
    requestedByName: session.user.name,
    kind: "roster",
    payloadSummary: `Export do roster via playbook ${href} com ${members.length} perfil(is).`,
  });

  return 1;
}
