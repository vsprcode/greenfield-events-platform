import "server-only";

import { randomUUID } from "node:crypto";
import type {
  Assignment,
  AssignmentConfirmation,
  ConfirmationStatus,
  Event,
  EventAsset,
  EventAssetAudience,
  EventAssetKind,
  EventChecklistItem,
  EventRequirement,
  EventStatus,
} from "../model/event";
import {
  ensurePeopleDataReady,
  listPeopleData,
  listTeamOptions,
  type TeamOption,
} from "@/modules/members/server/people-store";
import { resolveOrganizationId, queueAnnouncementJob } from "@/modules/platform/server/organization-store";
import { getDatabase, runTransaction } from "@/shared/server/sqlite";

interface EventRow {
  id: string;
  organization_id: string;
  event_template_id: string | null;
  recurring_pattern_id: string | null;
  slug: string;
  title: string;
  event_type: string;
  status: EventStatus;
  starts_at: string;
  ends_at: string;
  location: string;
  notes: string;
  operation_focus: string;
}

interface EventRequirementRow {
  id: string;
  event_id: string;
  team_id: string;
  required_count: number;
  instructions: string;
}

interface AssignmentRow {
  id: string;
  event_id: string;
  team_id: string;
  member_id: string;
  role_label: string;
  notes: string;
}

interface AssignmentConfirmationRow {
  assignment_id: string;
  status: ConfirmationStatus;
  response_note: string | null;
  responded_at: string | null;
}

interface EventAssetRow {
  id: string;
  event_id: string;
  kind: EventAssetKind;
  label: string;
  url: string;
  audience: EventAssetAudience;
}

interface EventChecklistItemRow {
  id: string;
  event_id: string;
  section: string;
  label: string;
  done: number;
  owner_team_id: string | null;
}

export interface EventOption {
  id: string;
  slug: string;
  title: string;
  status: EventStatus;
}

export interface MemberOption {
  id: string;
  name: string;
  email: string;
  roleLabel: string;
  status: string;
  readiness: string;
  teamIds: string[];
}

export interface EventMutationInput {
  slug: string;
  title: string;
  eventType: string;
  status: EventStatus;
  startsAt: string;
  endsAt: string;
  location: string;
  notes: string;
  operationFocus: string;
}

export interface RequirementMutationInput {
  teamId: string;
  requiredCount: number;
  instructions: string;
}

export interface AssignmentMutationInput {
  teamId: string;
  memberId: string;
  roleLabel: string;
  notes: string;
}

export interface ConfirmationMutationInput {
  status: ConfirmationStatus;
  responseNote?: string | null;
}

export interface EventAssetMutationInput {
  kind: EventAssetKind;
  label: string;
  url: string;
  audience: EventAssetAudience;
}

export interface ChecklistMutationInput {
  section: string;
  label: string;
  ownerTeamId?: string | null;
}

export async function ensureEventDataReady() {
  await ensurePeopleDataReady();
}

export async function listEventOptions(organizationId?: string | null): Promise<EventOption[]> {
  const resolvedOrganizationId = await resolveOrganizationId(organizationId);
  const db = getDatabase();
  return db
    .prepare(
      [
        "SELECT id, slug, title, status",
        "FROM events",
        "WHERE organization_id = ?",
        "ORDER BY datetime(starts_at) ASC",
      ].join(" "),
    )
    .all(resolvedOrganizationId) as EventOption[];
}

export async function listAssignableMemberOptions(
  organizationId?: string | null,
): Promise<MemberOption[]> {
  const people = await listPeopleData(organizationId);

  return [...people.members]
    .sort((left, right) => left.name.localeCompare(right.name, "pt-BR"))
    .map((member) => ({
      id: member.id,
      name: member.name,
      email: member.email,
      roleLabel: member.roleLabel,
      status: member.status,
      readiness: member.readiness,
      teamIds: member.teamIds,
    }));
}

export async function listOperationalTeamOptions(organizationId?: string | null): Promise<TeamOption[]> {
  return listTeamOptions(organizationId);
}

export async function listOperationalData(organizationId?: string | null) {
  await ensureEventDataReady();
  const resolvedOrganizationId = await resolveOrganizationId(organizationId);
  const people = await listPeopleData(resolvedOrganizationId);
  const db = getDatabase();
  const events = (db
    .prepare(
      [
        "SELECT id, organization_id, event_template_id, recurring_pattern_id, slug, title, event_type,",
        "status, starts_at, ends_at, location, notes, operation_focus",
        "FROM events",
        "WHERE organization_id = ?",
        "ORDER BY datetime(starts_at) ASC",
      ].join(" "),
    )
    .all(resolvedOrganizationId) as EventRow[]).map<Event>((row) => ({
    id: row.id,
    slug: row.slug,
    eventTemplateId: row.event_template_id ?? undefined,
    recurringPatternId: row.recurring_pattern_id ?? undefined,
    title: row.title,
    eventType: row.event_type,
    status: row.status,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    location: row.location,
    notes: row.notes,
    operationFocus: row.operation_focus,
  }));
  const requirements = (db
    .prepare(
      [
        "SELECT er.id, er.event_id, er.team_id, er.required_count, er.instructions",
        "FROM event_requirements er",
        "INNER JOIN events e ON e.id = er.event_id",
        "WHERE e.organization_id = ?",
        "ORDER BY e.starts_at ASC, er.team_id ASC",
      ].join(" "),
    )
    .all(resolvedOrganizationId) as EventRequirementRow[]).map<EventRequirement>((row) => ({
    id: row.id,
    eventId: row.event_id,
    teamId: row.team_id,
    requiredCount: row.required_count,
    instructions: row.instructions,
  }));
  const assignments = (db
    .prepare(
      [
        "SELECT a.id, a.event_id, a.team_id, a.member_id, a.role_label, a.notes",
        "FROM assignments a",
        "INNER JOIN events e ON e.id = a.event_id",
        "WHERE e.organization_id = ?",
        "ORDER BY e.starts_at ASC, a.team_id ASC",
      ].join(" "),
    )
    .all(resolvedOrganizationId) as AssignmentRow[]).map<Assignment>((row) => ({
    id: row.id,
    eventId: row.event_id,
    teamId: row.team_id,
    memberId: row.member_id,
    roleLabel: row.role_label,
    notes: row.notes,
  }));
  const confirmations = (db
    .prepare(
      [
        "SELECT ac.assignment_id, ac.status, ac.response_note, ac.responded_at",
        "FROM assignment_confirmations ac",
        "INNER JOIN assignments a ON a.id = ac.assignment_id",
        "INNER JOIN events e ON e.id = a.event_id",
        "WHERE e.organization_id = ?",
      ].join(" "),
    )
    .all(resolvedOrganizationId) as AssignmentConfirmationRow[]).map<AssignmentConfirmation>((row) => ({
    assignmentId: row.assignment_id,
    status: row.status,
    responseNote: row.response_note ?? undefined,
    respondedAt: row.responded_at ?? undefined,
  }));
  const assets = (db
    .prepare(
      [
        "SELECT ea.id, ea.event_id, ea.kind, ea.label, ea.url, ea.audience",
        "FROM event_assets ea",
        "INNER JOIN events e ON e.id = ea.event_id",
        "WHERE e.organization_id = ?",
        "ORDER BY ea.label ASC",
      ].join(" "),
    )
    .all(resolvedOrganizationId) as EventAssetRow[]).map<EventAsset>((row) => ({
    id: row.id,
    eventId: row.event_id,
    kind: row.kind,
    label: row.label,
    url: row.url,
    audience: row.audience,
  }));
  const checklistItems = (db
    .prepare(
      [
        "SELECT eci.id, eci.event_id, eci.section, eci.label, eci.done, eci.owner_team_id",
        "FROM event_checklist_items eci",
        "INNER JOIN events e ON e.id = eci.event_id",
        "WHERE e.organization_id = ?",
        "ORDER BY eci.section ASC, eci.label ASC",
      ].join(" "),
    )
    .all(resolvedOrganizationId) as EventChecklistItemRow[]).map<EventChecklistItem>((row) => ({
    id: row.id,
    eventId: row.event_id,
    section: row.section,
    label: row.label,
    done: Boolean(row.done),
    ownerTeamId: row.owner_team_id ?? undefined,
  }));

  return {
    ...people,
    events,
    requirements,
    assignments,
    confirmations,
    assets,
    checklistItems,
  };
}

export async function findAssignmentOwner(assignmentId: string) {
  await ensureEventDataReady();
  const db = getDatabase();
  const row = db
    .prepare(
      [
        "SELECT a.id, a.member_id, a.event_id, e.slug AS event_slug, e.title AS event_title",
        "FROM assignments a",
        "INNER JOIN events e ON e.id = a.event_id",
        "WHERE a.id = ?",
      ].join(" "),
    )
    .get(assignmentId) as
    | {
        id: string;
        member_id: string;
        event_id: string;
        event_slug: string;
        event_title: string;
      }
    | undefined;

  if (!row) {
    throw new Error("ASSIGNMENT_NOT_FOUND");
  }

  return {
    assignmentId: row.id,
    memberId: row.member_id,
    eventId: row.event_id,
    eventSlug: row.event_slug,
    eventTitle: row.event_title,
  };
}

export async function createEvent(input: EventMutationInput, organizationId?: string | null) {
  const resolvedOrganizationId = await resolveOrganizationId(organizationId);
  const db = getDatabase();
  db.prepare(
    [
      "INSERT INTO events (",
      "  id, organization_id, event_template_id, recurring_pattern_id, slug, title, event_type, status,",
      "  starts_at, ends_at, location, notes, operation_focus, created_at, updated_at",
      ") VALUES (?, ?, NULL, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))",
    ].join(" "),
  ).run(
    `event_${randomUUID()}`,
    resolvedOrganizationId,
    input.slug,
    input.title,
    input.eventType,
    input.status,
    input.startsAt,
    input.endsAt,
    input.location,
    input.notes,
    input.operationFocus,
  );
}

export async function updateEvent(
  eventId: string,
  input: EventMutationInput,
  organizationId?: string | null,
) {
  await resolveOrganizationId(organizationId);
  const db = getDatabase();
  const existing = db.prepare("SELECT id FROM events WHERE id = ?").get(eventId) as
    | { id: string }
    | undefined;

  if (!existing) {
    throw new Error("EVENT_NOT_FOUND");
  }

  db.prepare(
    [
      "UPDATE events SET",
      "  slug = ?,",
      "  title = ?,",
      "  event_type = ?,",
      "  status = ?,",
      "  starts_at = ?,",
      "  ends_at = ?,",
      "  location = ?,",
      "  notes = ?,",
      "  operation_focus = ?,",
      "  updated_at = datetime('now')",
      "WHERE id = ?",
    ].join(" "),
  ).run(
    input.slug,
    input.title,
    input.eventType,
    input.status,
    input.startsAt,
    input.endsAt,
    input.location,
    input.notes,
    input.operationFocus,
    eventId,
  );
}

export async function deleteEvent(eventId: string, organizationId?: string | null) {
  await resolveOrganizationId(organizationId);
  const db = getDatabase();
  const existing = db.prepare("SELECT id FROM events WHERE id = ?").get(eventId) as
    | { id: string }
    | undefined;

  if (!existing) {
    throw new Error("EVENT_NOT_FOUND");
  }

  db.prepare("DELETE FROM events WHERE id = ?").run(eventId);
}

export async function createRequirement(
  eventId: string,
  input: RequirementMutationInput,
  organizationId?: string | null,
) {
  await resolveOrganizationId(organizationId);
  const db = getDatabase();
  db.prepare(
    [
      "INSERT INTO event_requirements (id, event_id, team_id, required_count, instructions)",
      "VALUES (?, ?, ?, ?, ?)",
    ].join(" "),
  ).run(
    `requirement_${randomUUID()}`,
    eventId,
    input.teamId,
    input.requiredCount,
    input.instructions,
  );
}

export async function updateRequirement(
  requirementId: string,
  input: RequirementMutationInput,
  organizationId?: string | null,
) {
  await resolveOrganizationId(organizationId);
  const db = getDatabase();
  const existing = db.prepare("SELECT id FROM event_requirements WHERE id = ?").get(requirementId) as
    | { id: string }
    | undefined;

  if (!existing) {
    throw new Error("REQUIREMENT_NOT_FOUND");
  }

  db.prepare(
    [
      "UPDATE event_requirements SET team_id = ?, required_count = ?, instructions = ?",
      "WHERE id = ?",
    ].join(" "),
  ).run(input.teamId, input.requiredCount, input.instructions, requirementId);
}

export async function deleteRequirement(requirementId: string, organizationId?: string | null) {
  await resolveOrganizationId(organizationId);
  const db = getDatabase();
  const existing = db.prepare("SELECT id FROM event_requirements WHERE id = ?").get(requirementId) as
    | { id: string }
    | undefined;

  if (!existing) {
    throw new Error("REQUIREMENT_NOT_FOUND");
  }

  db.prepare("DELETE FROM event_requirements WHERE id = ?").run(requirementId);
}

export async function createAssignment(
  eventId: string,
  input: AssignmentMutationInput,
  organizationId?: string | null,
) {
  await resolveOrganizationId(organizationId);

  runTransaction((db) => {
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
      input.teamId,
      input.memberId,
      input.roleLabel,
      input.notes,
    );

    db.prepare(
      [
        "INSERT INTO assignment_confirmations (",
        "  assignment_id, status, response_note, responded_at, updated_at",
        ") VALUES (?, 'pending', NULL, NULL, datetime('now'))",
      ].join(" "),
    ).run(assignmentId);
  });
}

export async function updateAssignment(
  assignmentId: string,
  input: AssignmentMutationInput,
  organizationId?: string | null,
) {
  await resolveOrganizationId(organizationId);

  runTransaction((db) => {
    const existing = db.prepare("SELECT id FROM assignments WHERE id = ?").get(assignmentId) as
      | { id: string }
      | undefined;

    if (!existing) {
      throw new Error("ASSIGNMENT_NOT_FOUND");
    }

    db.prepare(
      [
        "UPDATE assignments SET",
        "  team_id = ?,",
        "  member_id = ?,",
        "  role_label = ?,",
        "  notes = ?,",
        "  updated_at = datetime('now')",
        "WHERE id = ?",
      ].join(" "),
    ).run(input.teamId, input.memberId, input.roleLabel, input.notes, assignmentId);
  });
}

export async function deleteAssignment(assignmentId: string, organizationId?: string | null) {
  await resolveOrganizationId(organizationId);
  const db = getDatabase();
  const existing = db.prepare("SELECT id FROM assignments WHERE id = ?").get(assignmentId) as
    | { id: string }
    | undefined;

  if (!existing) {
    throw new Error("ASSIGNMENT_NOT_FOUND");
  }

  db.prepare("DELETE FROM assignments WHERE id = ?").run(assignmentId);
}

export async function respondToAssignment(
  assignmentId: string,
  input: ConfirmationMutationInput,
  organizationId?: string | null,
) {
  await resolveOrganizationId(organizationId);
  const db = getDatabase();
  const existing = db
    .prepare("SELECT assignment_id FROM assignment_confirmations WHERE assignment_id = ?")
    .get(assignmentId) as { assignment_id: string } | undefined;

  if (!existing) {
    throw new Error("ASSIGNMENT_NOT_FOUND");
  }

  db.prepare(
    [
      "UPDATE assignment_confirmations SET",
      "  status = ?,",
      "  response_note = ?,",
      "  responded_at = datetime('now'),",
      "  updated_at = datetime('now')",
      "WHERE assignment_id = ?",
    ].join(" "),
  ).run(input.status, input.responseNote ?? null, assignmentId);
}

export async function createEventAsset(
  eventId: string,
  input: EventAssetMutationInput,
  organizationId?: string | null,
) {
  await resolveOrganizationId(organizationId);
  const db = getDatabase();
  db.prepare(
    [
      "INSERT INTO event_assets (",
      "  id, event_id, kind, label, url, audience, created_at, updated_at",
      ") VALUES (?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))",
    ].join(" "),
  ).run(`asset_${randomUUID()}`, eventId, input.kind, input.label, input.url, input.audience);
}

export async function deleteEventAsset(assetId: string, organizationId?: string | null) {
  await resolveOrganizationId(organizationId);
  const db = getDatabase();
  const existing = db.prepare("SELECT id FROM event_assets WHERE id = ?").get(assetId) as
    | { id: string }
    | undefined;

  if (!existing) {
    throw new Error("ASSET_NOT_FOUND");
  }

  db.prepare("DELETE FROM event_assets WHERE id = ?").run(assetId);
}

export async function createChecklistItem(
  eventId: string,
  input: ChecklistMutationInput,
  organizationId?: string | null,
) {
  await resolveOrganizationId(organizationId);
  const db = getDatabase();
  db.prepare(
    [
      "INSERT INTO event_checklist_items (",
      "  id, event_id, section, label, done, owner_team_id, updated_at",
      ") VALUES (?, ?, ?, ?, 0, ?, datetime('now'))",
    ].join(" "),
  ).run(
    `check_${randomUUID()}`,
    eventId,
    input.section,
    input.label,
    input.ownerTeamId ?? null,
  );
}

export async function updateChecklistItem(
  checklistId: string,
  done: boolean,
  organizationId?: string | null,
) {
  await resolveOrganizationId(organizationId);
  const db = getDatabase();
  const existing = db.prepare("SELECT id FROM event_checklist_items WHERE id = ?").get(checklistId) as
    | { id: string }
    | undefined;

  if (!existing) {
    throw new Error("CHECKLIST_NOT_FOUND");
  }

  db.prepare(
    "UPDATE event_checklist_items SET done = ?, updated_at = datetime('now') WHERE id = ?",
  ).run(Number(done), checklistId);
}

export async function deleteChecklistItem(checklistId: string, organizationId?: string | null) {
  await resolveOrganizationId(organizationId);
  const db = getDatabase();
  const existing = db.prepare("SELECT id FROM event_checklist_items WHERE id = ?").get(checklistId) as
    | { id: string }
    | undefined;

  if (!existing) {
    throw new Error("CHECKLIST_NOT_FOUND");
  }

  db.prepare("DELETE FROM event_checklist_items WHERE id = ?").run(checklistId);
}

export async function queueEventReminders(eventId: string, organizationId?: string | null) {
  const resolvedOrganizationId = await resolveOrganizationId(organizationId);
  const db = getDatabase();
  const event = db
    .prepare("SELECT title FROM events WHERE id = ?")
    .get(eventId) as { title: string } | undefined;

  if (!event) {
    throw new Error("EVENT_NOT_FOUND");
  }

  const pendingAssignments = db
    .prepare(
      [
        "SELECT a.id",
        "FROM assignments a",
        "INNER JOIN assignment_confirmations ac ON ac.assignment_id = a.id",
        "WHERE a.event_id = ? AND ac.status = 'pending'",
      ].join(" "),
    )
    .all(eventId) as Array<{ id: string }>;

  for (const assignment of pendingAssignments) {
    await queueAnnouncementJob({
      organizationId: resolvedOrganizationId,
      eventId,
      assignmentId: assignment.id,
      kind: "assignment_reminder",
      channel: "whatsapp",
      payloadSummary: `Lembrete de confirmacao para ${event.title}.`,
    });
  }
}

export async function queueCoordinatorDigest(
  eventId: string,
  organizationId?: string | null,
) {
  const resolvedOrganizationId = await resolveOrganizationId(organizationId);
  const db = getDatabase();
  const event = db
    .prepare("SELECT title FROM events WHERE id = ?")
    .get(eventId) as { title: string } | undefined;

  if (!event) {
    throw new Error("EVENT_NOT_FOUND");
  }

  await queueAnnouncementJob({
    organizationId: resolvedOrganizationId,
    eventId,
    kind: "digest",
    channel: "email",
    payloadSummary: `Digest operacional de ${event.title}.`,
  });
}
