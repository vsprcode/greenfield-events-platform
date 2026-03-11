"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requirePermission } from "@/modules/auth/server/session";
import {
  createExportJob,
  queueAnnouncementJob,
} from "@/modules/platform/server/organization-store";
import {
  createMember,
  createTeam,
  deleteMember,
  deleteTeam,
  updateMember,
  updateTeam,
  type MemberMutationInput,
  type TeamMutationInput,
} from "./people-store";
import type {
  MemberAvailability,
  MemberReadiness,
  MemberStatus,
} from "../model/member";
import type { PeopleFeedbackCode } from "../model/feedback";
import { recordAuditLog } from "@/shared/server/audit";

const defaultRedirect = "/workspace/membros";

export async function createMemberAction(formData: FormData) {
  const session = await requirePermission("members.manage");

  const redirectTo = getRedirectTarget(formData);
  let feedback: PeopleFeedbackCode = "member-created";

  try {
    const input = parseMemberInput(formData);
    await createMember(input);
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "member.create",
      entityType: "member",
      entityId: input.email,
      summary: `Criou o membro ${input.name}.`,
    });
    refreshPeoplePages();
  } catch (error) {
    feedback = mapErrorToFeedback(error);
  }

  redirect(withFeedback(redirectTo, feedback));
}

export async function updateMemberAction(formData: FormData) {
  const session = await requirePermission("members.manage");

  const redirectTo = getRedirectTarget(formData);
  const memberId = getRequiredString(formData, "memberId");
  let feedback: PeopleFeedbackCode = "member-updated";

  try {
    const input = parseMemberInput(formData);
    await updateMember(memberId, input);
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "member.update",
      entityType: "member",
      entityId: memberId,
      summary: `Atualizou o membro ${input.name}.`,
    });
    refreshPeoplePages();
  } catch (error) {
    feedback = mapErrorToFeedback(error);
  }

  redirect(withFeedback(redirectTo, feedback));
}

export async function deleteMemberAction(formData: FormData) {
  const session = await requirePermission("members.manage");

  const redirectTo = getRedirectTarget(formData);
  const memberId = getRequiredString(formData, "memberId");
  let feedback: PeopleFeedbackCode = "member-deleted";

  try {
    await deleteMember(memberId);
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "member.delete",
      entityType: "member",
      entityId: memberId,
      summary: "Removeu um membro do catalogo.",
    });
    refreshPeoplePages();
  } catch (error) {
    feedback = mapErrorToFeedback(error);
  }

  redirect(withFeedback(redirectTo, feedback));
}

export async function createTeamAction(formData: FormData) {
  const session = await requirePermission("members.manage");

  const redirectTo = getRedirectTarget(formData);
  let feedback: PeopleFeedbackCode = "team-created";

  try {
    const input = parseTeamInput(formData);
    await createTeam(input);
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "team.create",
      entityType: "team",
      entityId: input.slug,
      summary: `Criou a equipe ${input.name}.`,
    });
    refreshPeoplePages();
  } catch (error) {
    feedback = mapErrorToFeedback(error);
  }

  redirect(withFeedback(redirectTo, feedback));
}

export async function updateTeamAction(formData: FormData) {
  const session = await requirePermission("members.manage");

  const redirectTo = getRedirectTarget(formData);
  const teamId = getRequiredString(formData, "teamId");
  let feedback: PeopleFeedbackCode = "team-updated";

  try {
    const input = parseTeamInput(formData);
    await updateTeam(teamId, input);
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "team.update",
      entityType: "team",
      entityId: teamId,
      summary: `Atualizou a equipe ${input.name}.`,
    });
    refreshPeoplePages();
  } catch (error) {
    feedback = mapErrorToFeedback(error);
  }

  redirect(withFeedback(redirectTo, feedback));
}

export async function deleteTeamAction(formData: FormData) {
  const session = await requirePermission("members.manage");

  const redirectTo = getRedirectTarget(formData);
  const teamId = getRequiredString(formData, "teamId");
  let feedback: PeopleFeedbackCode = "team-deleted";

  try {
    await deleteTeam(teamId);
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "team.delete",
      entityType: "team",
      entityId: teamId,
      summary: "Removeu uma equipe do tenant.",
    });
    refreshPeoplePages();
  } catch (error) {
    feedback = mapErrorToFeedback(error);
  }

  redirect(withFeedback(redirectTo, feedback));
}

export async function queueBulkMemberFollowupsAction(formData: FormData) {
  const session = await requirePermission("members.manage");
  const redirectTo = getRedirectTarget(formData);
  const memberPairs = uniqueMemberPairs(formData);
  let feedback: PeopleFeedbackCode = "followups-queued";

  try {
    if (!memberPairs.length) {
      throw new Error("INVALID_FORM");
    }

    for (const member of memberPairs) {
      await queueAnnouncementJob({
        organizationId: session.organization.id,
        kind: "followup",
        channel: "internal",
        payloadSummary: `Follow-up de disponibilidade para ${member.name}.`,
      });
    }

    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "member.followup.bulk",
      entityType: "member_batch",
      entityId: `members:${memberPairs.length}`,
      summary: `Enfileirou follow-up para ${memberPairs.length} membro(s).`,
    });
    refreshPeoplePages();
  } catch (error) {
    feedback = mapErrorToFeedback(error);
  }

  redirect(withFeedback(redirectTo, feedback));
}

export async function requestRosterExportAction(formData: FormData) {
  const session = await requirePermission("members.manage");
  const redirectTo = getRedirectTarget(formData);
  let feedback: PeopleFeedbackCode = "roster-export-requested";

  try {
    const summary = getRequiredString(formData, "summary");

    await createExportJob({
      organizationId: session.organization.id,
      requestedByUserId: session.user.id,
      requestedByName: session.user.name,
      kind: "roster",
      payloadSummary: summary,
    });

    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "member.export.request",
      entityType: "export_job",
      entityId: "roster",
      summary,
    });
    refreshPeoplePages();
  } catch (error) {
    feedback = mapErrorToFeedback(error);
  }

  redirect(withFeedback(redirectTo, feedback));
}

function parseMemberInput(formData: FormData): MemberMutationInput {
  const primaryTeamId = getRequiredString(formData, "primaryTeamId");
  const teamIds = uniqueValues([
    primaryTeamId,
    ...formData
      .getAll("teamIds")
      .map((value) => String(value))
      .filter(Boolean),
  ]);

  return {
    name: getRequiredString(formData, "name"),
    email: getRequiredString(formData, "email").toLowerCase(),
    phone: getRequiredString(formData, "phone"),
    roleLabel: getRequiredString(formData, "roleLabel"),
    linkedUserId: getOptionalString(formData, "linkedUserId"),
    primaryTeamId,
    teamIds,
    skills: parseCsvList(formData, "skills"),
    status: parseMemberStatus(getRequiredString(formData, "status")),
    readiness: parseMemberReadiness(getRequiredString(formData, "readiness")),
    availability: parseMemberAvailability(getRequiredString(formData, "availability")),
    assignmentsLast30Days: parseInteger(formData, "assignmentsLast30Days", 0, 99),
    confirmationRate: parseInteger(formData, "confirmationRate", 0, 100),
    lastServedLabel: getRequiredString(formData, "lastServedLabel"),
    nextAvailabilityLabel: getRequiredString(formData, "nextAvailabilityLabel"),
    note: getRequiredString(formData, "note"),
    trainingFocus: getOptionalString(formData, "trainingFocus"),
  };
}

function parseTeamInput(formData: FormData): TeamMutationInput {
  return {
    slug: normalizeSlug(getRequiredString(formData, "slug")),
    name: getRequiredString(formData, "name"),
    mission: getRequiredString(formData, "mission"),
    lead: getRequiredString(formData, "lead"),
    targetCapacity: parseInteger(formData, "targetCapacity", 1, 100),
    minimumPerEvent: parseInteger(formData, "minimumPerEvent", 1, 20),
    onboardingTrack: getRequiredString(formData, "onboardingTrack"),
    focusLabel: getRequiredString(formData, "focusLabel"),
    requiredSkills: parseCsvList(formData, "requiredSkills"),
  };
}

function refreshPeoplePages() {
  revalidatePath("/");
  revalidatePath("/workspace");
  revalidatePath("/workspace/membros");
  revalidatePath("/workspace/admin");
  revalidatePath("/workspace/organizacao");
  revalidatePath("/workspace/insights");
}

function parseCsvList(formData: FormData, key: string) {
  const rawValue = getRequiredString(formData, key);

  return uniqueValues(
    rawValue
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
  );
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

function parseMemberStatus(value: string): MemberStatus {
  if (value === "active" || value === "ramp_up" || value === "inactive") {
    return value;
  }

  throw new Error("INVALID_FORM");
}

function parseMemberReadiness(value: string): MemberReadiness {
  if (value === "ready" || value === "shadow" || value === "paused") {
    return value;
  }

  throw new Error("INVALID_FORM");
}

function parseMemberAvailability(value: string): MemberAvailability {
  if (value === "available" || value === "attention" || value === "restricted") {
    return value;
  }

  throw new Error("INVALID_FORM");
}

function getRedirectTarget(formData: FormData) {
  const redirectTo = getOptionalString(formData, "redirectTo");

  if (!redirectTo || !redirectTo.startsWith("/workspace")) {
    return defaultRedirect;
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

function uniqueValues(values: string[]) {
  return Array.from(new Set(values));
}

function uniqueMemberPairs(formData: FormData) {
  const ids = formData.getAll("memberIds").map((value) => String(value).trim());
  const names = formData.getAll("memberNames").map((value) => String(value).trim());
  const uniquePairs = new Map<string, { id: string; name: string }>();

  ids.forEach((id, index) => {
    if (!id) {
      return;
    }

    uniquePairs.set(id, {
      id,
      name: names[index] || "Membro",
    });
  });

  return Array.from(uniquePairs.values());
}

function normalizeSlug(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function withFeedback(pathname: string, feedback: PeopleFeedbackCode) {
  const separator = pathname.includes("?") ? "&" : "?";
  return `${pathname}${separator}feedback=${feedback}`;
}

function mapErrorToFeedback(error: unknown): PeopleFeedbackCode {
  if (error instanceof Error) {
    if (error.message === "MEMBER_HAS_LINKED_ASSIGNMENTS") {
      return "member-linked";
    }

    if (error.message === "TEAM_HAS_LINKED_MEMBERS") {
      return "team-linked";
    }

    if (error.message === "INVALID_FORM") {
      return "invalid-form";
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
