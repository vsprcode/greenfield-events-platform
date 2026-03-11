"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { hasPermission } from "@/modules/auth/model/permissions";
import { requirePermission, requireSession } from "@/modules/auth/server/session";
import { listPeopleData } from "@/modules/members/server/people-store";
import type {
  ConfirmationStatus,
  EventAssetAudience,
  EventAssetKind,
  EventStatus,
} from "../model/event";
import type { EventFeedbackCode } from "../model/feedback";
import {
  createAssignment,
  createChecklistItem,
  createEvent,
  createEventAsset,
  createRequirement,
  deleteAssignment,
  deleteChecklistItem,
  deleteEvent,
  deleteEventAsset,
  deleteRequirement,
  findAssignmentOwner,
  queueCoordinatorDigest,
  queueEventReminders,
  respondToAssignment,
  updateAssignment,
  updateChecklistItem,
  updateEvent,
  updateRequirement,
  type AssignmentMutationInput,
  type ChecklistMutationInput,
  type ConfirmationMutationInput,
  type EventAssetMutationInput,
  type EventMutationInput,
  type RequirementMutationInput,
} from "./event-store";
import { recordAuditLog } from "@/shared/server/audit";

const defaultRedirect = "/workspace/eventos";

export async function createEventAction(formData: FormData) {
  const session = await requirePermission("events.manage");
  const redirectTo = getRedirectTarget(formData);
  let feedback: EventFeedbackCode = "event-created";

  try {
    const input = parseEventInput(formData);
    await createEvent(input);
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "event.create",
      entityType: "event",
      entityId: input.slug,
      summary: `Criou o evento ${input.title}.`,
    });
    refreshWorkflowPages();
  } catch (error) {
    feedback = mapErrorToFeedback(error);
  }

  redirect(withFeedback(redirectTo, feedback));
}

export async function updateEventAction(formData: FormData) {
  const session = await requirePermission("events.manage");
  const redirectTo = getRedirectTarget(formData);
  const eventId = getRequiredString(formData, "eventId");
  let feedback: EventFeedbackCode = "event-updated";

  try {
    const input = parseEventInput(formData);
    await updateEvent(eventId, input);
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "event.update",
      entityType: "event",
      entityId: eventId,
      summary: `Atualizou o evento ${input.title}.`,
    });
    refreshWorkflowPages();
  } catch (error) {
    feedback = mapErrorToFeedback(error);
  }

  redirect(withFeedback(redirectTo, feedback));
}

export async function deleteEventAction(formData: FormData) {
  const session = await requirePermission("events.manage");
  const redirectTo = getRedirectTarget(formData);
  const eventId = getRequiredString(formData, "eventId");
  const eventTitle = getRequiredString(formData, "eventTitle");
  let feedback: EventFeedbackCode = "event-deleted";

  try {
    await deleteEvent(eventId);
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "event.delete",
      entityType: "event",
      entityId: eventId,
      summary: `Removeu o evento ${eventTitle}.`,
    });
    refreshWorkflowPages();
  } catch (error) {
    feedback = mapErrorToFeedback(error);
  }

  redirect(withFeedback(redirectTo, feedback));
}

export async function createRequirementAction(formData: FormData) {
  const session = await requirePermission("events.manage");
  const redirectTo = getRedirectTarget(formData);
  const eventId = getRequiredString(formData, "eventId");
  const eventTitle = getRequiredString(formData, "eventTitle");
  let feedback: EventFeedbackCode = "requirement-created";

  try {
    const input = parseRequirementInput(formData);
    await createRequirement(eventId, input);
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "requirement.create",
      entityType: "event_requirement",
      entityId: `${eventId}:${input.teamId}`,
      summary: `Criou requisito para ${eventTitle}.`,
    });
    refreshWorkflowPages();
  } catch (error) {
    feedback = mapErrorToFeedback(error);
  }

  redirect(withFeedback(redirectTo, feedback));
}

export async function updateRequirementAction(formData: FormData) {
  const session = await requirePermission("events.manage");
  const redirectTo = getRedirectTarget(formData);
  const requirementId = getRequiredString(formData, "requirementId");
  const eventTitle = getRequiredString(formData, "eventTitle");
  let feedback: EventFeedbackCode = "requirement-updated";

  try {
    const input = parseRequirementInput(formData);
    await updateRequirement(requirementId, input);
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "requirement.update",
      entityType: "event_requirement",
      entityId: requirementId,
      summary: `Atualizou requisito de ${eventTitle}.`,
    });
    refreshWorkflowPages();
  } catch (error) {
    feedback = mapErrorToFeedback(error);
  }

  redirect(withFeedback(redirectTo, feedback));
}

export async function deleteRequirementAction(formData: FormData) {
  const session = await requirePermission("events.manage");
  const redirectTo = getRedirectTarget(formData);
  const requirementId = getRequiredString(formData, "requirementId");
  const eventTitle = getRequiredString(formData, "eventTitle");
  let feedback: EventFeedbackCode = "requirement-deleted";

  try {
    await deleteRequirement(requirementId);
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "requirement.delete",
      entityType: "event_requirement",
      entityId: requirementId,
      summary: `Removeu requisito de ${eventTitle}.`,
    });
    refreshWorkflowPages();
  } catch (error) {
    feedback = mapErrorToFeedback(error);
  }

  redirect(withFeedback(redirectTo, feedback));
}

export async function createAssignmentAction(formData: FormData) {
  const session = await requirePermission("events.manage");
  const redirectTo = getRedirectTarget(formData);
  const eventId = getRequiredString(formData, "eventId");
  const eventTitle = getRequiredString(formData, "eventTitle");
  let feedback: EventFeedbackCode = "assignment-created";

  try {
    const input = parseAssignmentInput(formData);
    await createAssignment(eventId, input);
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "assignment.create",
      entityType: "assignment",
      entityId: `${eventId}:${input.memberId}:${input.teamId}`,
      summary: `Criou alocação em ${eventTitle}.`,
    });
    refreshWorkflowPages();
  } catch (error) {
    feedback = mapErrorToFeedback(error);
  }

  redirect(withFeedback(redirectTo, feedback));
}

export async function updateAssignmentAction(formData: FormData) {
  const session = await requirePermission("events.manage");
  const redirectTo = getRedirectTarget(formData);
  const assignmentId = getRequiredString(formData, "assignmentId");
  const eventTitle = getRequiredString(formData, "eventTitle");
  let feedback: EventFeedbackCode = "assignment-updated";

  try {
    const input = parseAssignmentInput(formData);
    await updateAssignment(assignmentId, input);
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "assignment.update",
      entityType: "assignment",
      entityId: assignmentId,
      summary: `Atualizou alocação em ${eventTitle}.`,
    });
    refreshWorkflowPages();
  } catch (error) {
    feedback = mapErrorToFeedback(error);
  }

  redirect(withFeedback(redirectTo, feedback));
}

export async function deleteAssignmentAction(formData: FormData) {
  const session = await requirePermission("events.manage");
  const redirectTo = getRedirectTarget(formData);
  const assignmentId = getRequiredString(formData, "assignmentId");
  const eventTitle = getRequiredString(formData, "eventTitle");
  let feedback: EventFeedbackCode = "assignment-deleted";

  try {
    await deleteAssignment(assignmentId);
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "assignment.delete",
      entityType: "assignment",
      entityId: assignmentId,
      summary: `Removeu alocação em ${eventTitle}.`,
    });
    refreshWorkflowPages();
  } catch (error) {
    feedback = mapErrorToFeedback(error);
  }

  redirect(withFeedback(redirectTo, feedback));
}

export async function queueEventRemindersAction(formData: FormData) {
  const session = await requirePermission("operations.manage");
  const redirectTo = getRedirectTarget(formData, "/workspace/operacao");
  const eventId = getRequiredString(formData, "eventId");
  const eventTitle = getRequiredString(formData, "eventTitle");
  let feedback: EventFeedbackCode = "asset-created";

  try {
    await queueEventReminders(eventId, session.organization.id);
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "notification.queue_reminders",
      entityType: "event",
      entityId: eventId,
      summary: `Enfileirou lembretes de confirmacao para ${eventTitle}.`,
    });
    refreshWorkflowPages();
  } catch (error) {
    feedback = mapErrorToFeedback(error);
  }

  redirect(withFeedback(redirectTo, feedback));
}

export async function queueCoordinatorDigestAction(formData: FormData) {
  const session = await requirePermission("operations.manage");
  const redirectTo = getRedirectTarget(formData, "/workspace/operacao");
  const eventId = getRequiredString(formData, "eventId");
  const eventTitle = getRequiredString(formData, "eventTitle");
  let feedback: EventFeedbackCode = "asset-created";

  try {
    await queueCoordinatorDigest(eventId, session.organization.id);
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "notification.queue_digest",
      entityType: "event",
      entityId: eventId,
      summary: `Enfileirou digest operacional para ${eventTitle}.`,
    });
    refreshWorkflowPages();
  } catch (error) {
    feedback = mapErrorToFeedback(error);
  }

  redirect(withFeedback(redirectTo, feedback));
}

export async function queueBulkEventRemindersAction(formData: FormData) {
  const session = await requirePermission("operations.manage");
  const redirectTo = getRedirectTarget(formData, "/workspace/eventos");
  const eventIds = uniqueValues(formData.getAll("eventIds").map((value) => String(value)).filter(Boolean));
  let feedback: EventFeedbackCode = "bulk-reminders-queued";

  try {
    if (!eventIds.length) {
      throw new Error("INVALID_FORM");
    }

    for (const eventId of eventIds) {
      await queueEventReminders(eventId, session.organization.id);
    }

    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "notification.queue_reminders.bulk",
      entityType: "event_batch",
      entityId: `events:${eventIds.length}`,
      summary: `Enfileirou lembretes para ${eventIds.length} evento(s).`,
    });
    refreshWorkflowPages();
  } catch (error) {
    feedback = mapErrorToFeedback(error);
  }

  redirect(withFeedback(redirectTo, feedback));
}

export async function queueBulkCoordinatorDigestAction(formData: FormData) {
  const session = await requirePermission("operations.manage");
  const redirectTo = getRedirectTarget(formData, "/workspace/eventos");
  const eventIds = uniqueValues(formData.getAll("eventIds").map((value) => String(value)).filter(Boolean));
  let feedback: EventFeedbackCode = "bulk-digests-queued";

  try {
    if (!eventIds.length) {
      throw new Error("INVALID_FORM");
    }

    for (const eventId of eventIds) {
      await queueCoordinatorDigest(eventId, session.organization.id);
    }

    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "notification.queue_digest.bulk",
      entityType: "event_batch",
      entityId: `events:${eventIds.length}`,
      summary: `Enfileirou digests para ${eventIds.length} evento(s).`,
    });
    refreshWorkflowPages();
  } catch (error) {
    feedback = mapErrorToFeedback(error);
  }

  redirect(withFeedback(redirectTo, feedback));
}

export async function respondAssignmentAction(formData: FormData) {
  const session = await requireSession();
  const redirectTo = getRedirectTarget(formData, "/workspace/operacao");
  const assignmentId = getRequiredString(formData, "assignmentId");
  let feedback: EventFeedbackCode = "confirmation-confirmed";

  try {
    const input = parseConfirmationInput(formData);
    await assertCanRespondToAssignment(session.user.id, session.user.role, assignmentId);
    await respondToAssignment(assignmentId, input);
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "assignment.respond",
      entityType: "assignment_confirmation",
      entityId: assignmentId,
      summary:
        input.status === "confirmed"
          ? "Confirmou presença na escala."
          : "Recusou presença na escala.",
    });
    refreshWorkflowPages();
    feedback =
      input.status === "confirmed"
        ? "confirmation-confirmed"
        : "confirmation-declined";
  } catch (error) {
    feedback = mapErrorToFeedback(error);
  }

  redirect(withFeedback(redirectTo, feedback));
}

export async function createEventAssetAction(formData: FormData) {
  const session = await requirePermission("operations.manage");
  const redirectTo = getRedirectTarget(formData, "/workspace/operacao");
  const eventId = getRequiredString(formData, "eventId");
  const eventTitle = getRequiredString(formData, "eventTitle");
  let feedback: EventFeedbackCode = "asset-created";

  try {
    const input = parseAssetInput(formData);
    await createEventAsset(eventId, input);
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "asset.create",
      entityType: "event_asset",
      entityId: `${eventId}:${input.label}`,
      summary: `Adicionou material operacional em ${eventTitle}.`,
    });
    refreshWorkflowPages();
  } catch (error) {
    feedback = mapErrorToFeedback(error);
  }

  redirect(withFeedback(redirectTo, feedback));
}

export async function deleteEventAssetAction(formData: FormData) {
  const session = await requirePermission("operations.manage");
  const redirectTo = getRedirectTarget(formData, "/workspace/operacao");
  const assetId = getRequiredString(formData, "assetId");
  const eventTitle = getRequiredString(formData, "eventTitle");
  let feedback: EventFeedbackCode = "asset-deleted";

  try {
    await deleteEventAsset(assetId);
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "asset.delete",
      entityType: "event_asset",
      entityId: assetId,
      summary: `Removeu material operacional de ${eventTitle}.`,
    });
    refreshWorkflowPages();
  } catch (error) {
    feedback = mapErrorToFeedback(error);
  }

  redirect(withFeedback(redirectTo, feedback));
}

export async function createChecklistItemAction(formData: FormData) {
  const session = await requirePermission("operations.manage");
  const redirectTo = getRedirectTarget(formData, "/workspace/operacao");
  const eventId = getRequiredString(formData, "eventId");
  const eventTitle = getRequiredString(formData, "eventTitle");
  let feedback: EventFeedbackCode = "checklist-created";

  try {
    const input = parseChecklistInput(formData);
    await createChecklistItem(eventId, input);
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "checklist.create",
      entityType: "event_checklist_item",
      entityId: `${eventId}:${input.label}`,
      summary: `Criou checklist operacional em ${eventTitle}.`,
    });
    refreshWorkflowPages();
  } catch (error) {
    feedback = mapErrorToFeedback(error);
  }

  redirect(withFeedback(redirectTo, feedback));
}

export async function updateChecklistItemAction(formData: FormData) {
  const session = await requireSession();
  const redirectTo = getRedirectTarget(formData, "/workspace/operacao");
  const checklistId = getRequiredString(formData, "checklistId");
  const checked = getRequiredString(formData, "done") === "true";
  let feedback: EventFeedbackCode = "checklist-updated";

  try {
    if (!hasPermission(session.user.role, "operations.manage", session.user.platformRole)) {
      throw new Error("FORBIDDEN");
    }

    await updateChecklistItem(checklistId, checked);
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "checklist.update",
      entityType: "event_checklist_item",
      entityId: checklistId,
      summary: checked ? "Marcou checklist como concluído." : "Reabriu item de checklist.",
    });
    refreshWorkflowPages();
  } catch (error) {
    feedback = mapErrorToFeedback(error);
  }

  redirect(withFeedback(redirectTo, feedback));
}

export async function deleteChecklistItemAction(formData: FormData) {
  const session = await requirePermission("operations.manage");
  const redirectTo = getRedirectTarget(formData, "/workspace/operacao");
  const checklistId = getRequiredString(formData, "checklistId");
  const eventTitle = getRequiredString(formData, "eventTitle");
  let feedback: EventFeedbackCode = "checklist-deleted";

  try {
    await deleteChecklistItem(checklistId);
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "checklist.delete",
      entityType: "event_checklist_item",
      entityId: checklistId,
      summary: `Removeu checklist de ${eventTitle}.`,
    });
    refreshWorkflowPages();
  } catch (error) {
    feedback = mapErrorToFeedback(error);
  }

  redirect(withFeedback(redirectTo, feedback));
}

function parseEventInput(formData: FormData): EventMutationInput {
  return {
    slug: normalizeSlug(getRequiredString(formData, "slug")),
    title: getRequiredString(formData, "title"),
    eventType: getRequiredString(formData, "eventType"),
    status: parseEventStatus(getRequiredString(formData, "status")),
    startsAt: getRequiredString(formData, "startsAt"),
    endsAt: getRequiredString(formData, "endsAt"),
    location: getRequiredString(formData, "location"),
    notes: getRequiredString(formData, "notes"),
    operationFocus: getRequiredString(formData, "operationFocus"),
  };
}

function parseRequirementInput(formData: FormData): RequirementMutationInput {
  return {
    teamId: getRequiredString(formData, "teamId"),
    requiredCount: parseInteger(formData, "requiredCount", 1, 20),
    instructions: getRequiredString(formData, "instructions"),
  };
}

function parseAssignmentInput(formData: FormData): AssignmentMutationInput {
  return {
    teamId: getRequiredString(formData, "teamId"),
    memberId: getRequiredString(formData, "memberId"),
    roleLabel: getRequiredString(formData, "roleLabel"),
    notes: getRequiredString(formData, "notes"),
  };
}

function parseConfirmationInput(formData: FormData): ConfirmationMutationInput {
  return {
    status: parseConfirmationStatus(getRequiredString(formData, "status")),
    responseNote: getOptionalString(formData, "responseNote"),
  };
}

function parseAssetInput(formData: FormData): EventAssetMutationInput {
  return {
    kind: parseAssetKind(getRequiredString(formData, "kind")),
    label: getRequiredString(formData, "label"),
    url: getRequiredString(formData, "url"),
    audience: parseAssetAudience(getRequiredString(formData, "audience")),
  };
}

function parseChecklistInput(formData: FormData): ChecklistMutationInput {
  return {
    section: getRequiredString(formData, "section"),
    label: getRequiredString(formData, "label"),
    ownerTeamId: getOptionalString(formData, "ownerTeamId"),
  };
}

function refreshWorkflowPages() {
  revalidatePath("/");
  revalidatePath("/workspace");
  revalidatePath("/workspace/eventos");
  revalidatePath("/workspace/operacao");
  revalidatePath("/workspace/insights");
  revalidatePath("/workspace/admin");
  revalidatePath("/workspace/organizacao");
}

async function assertCanRespondToAssignment(
  userId: string,
  role: string,
  assignmentId: string,
) {
  if (role === "admin" || role === "coordinator") {
    return;
  }

  const owner = await findAssignmentOwner(assignmentId);

  if (!owner) {
    throw new Error("FORBIDDEN");
  }

  const people = await listPeopleData();
  const member = people.members.find((candidate) => candidate.id === owner.memberId);

  if (!member || member.linkedUserId !== userId) {
    throw new Error("FORBIDDEN");
  }
}

function parseEventStatus(value: string): EventStatus {
  if (
    value === "draft" ||
    value === "scheduled" ||
    value === "published" ||
    value === "completed"
  ) {
    return value;
  }

  throw new Error("INVALID_FORM");
}

function parseConfirmationStatus(value: string): ConfirmationStatus {
  if (value === "pending" || value === "confirmed" || value === "declined") {
    return value;
  }

  throw new Error("INVALID_FORM");
}

function parseAssetKind(value: string): EventAssetKind {
  if (value === "link" || value === "document" || value === "lyric" || value === "reference") {
    return value;
  }

  throw new Error("INVALID_FORM");
}

function parseAssetAudience(value: string): EventAssetAudience {
  if (value === "all" || value === "leaders" || value === "team") {
    return value;
  }

  throw new Error("INVALID_FORM");
}

function parseInteger(
  formData: FormData,
  key: string,
  min: number,
  max: number,
) {
  const rawValue = getRequiredString(formData, key);
  const parsed = Number.parseInt(rawValue, 10);

  if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
    throw new Error("INVALID_FORM");
  }

  return parsed;
}

function getRedirectTarget(formData: FormData, fallback = defaultRedirect) {
  const redirectTo = getOptionalString(formData, "redirectTo");

  if (!redirectTo || !redirectTo.startsWith("/workspace")) {
    return fallback;
  }

  return redirectTo.split("#")[0];
}

function getRequiredString(formData: FormData, key: string) {
  const value = formData.get(key);

  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error("INVALID_FORM");
  }

  return value.trim();
}

function getOptionalString(formData: FormData, key: string) {
  const value = formData.get(key);

  if (typeof value !== "string") {
    return undefined;
  }

  const normalized = value.trim();
  return normalized.length ? normalized : undefined;
}

function normalizeSlug(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function uniqueValues(values: string[]) {
  return Array.from(new Set(values));
}

function withFeedback(pathname: string, feedback: EventFeedbackCode) {
  const separator = pathname.includes("?") ? "&" : "?";
  return `${pathname}${separator}feedback=${feedback}`;
}

function mapErrorToFeedback(error: unknown): EventFeedbackCode {
  if (error instanceof Error) {
    if (error.message === "ASSIGNMENT_UNAVAILABLE") {
      return "assignment-unavailable";
    }

    if (error.message === "FORBIDDEN") {
      return "forbidden";
    }

    if (
      error.message.includes("UNIQUE") ||
      error.message.includes("unique") ||
      error.message.includes("constraint")
    ) {
      return "duplicate-record";
    }
  }

  return "invalid-form";
}
