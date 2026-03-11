"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { listPeopleData, updateMember } from "@/modules/members/server/people-store";
import { requireSession } from "@/modules/auth/server/session";
import { recordAuditLog } from "@/shared/server/audit";
import type { MemberAvailability } from "@/modules/members/model/member";
import type { ThemeMode } from "../model/user-experience";
import { saveUserExperiencePreferences } from "./user-experience-store";

export async function updateThemeModeAction(formData: FormData) {
  const session = await requireSession();
  const redirectTo = getRedirectTarget(formData);
  let feedback = "appearance-updated";

  try {
    const themeMode = parseThemeMode(getRequiredString(formData, "themeMode"));

    await saveUserExperiencePreferences({
      userId: session.user.id,
      organizationId: session.organization.id,
      themeMode,
    });

    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "user_experience.theme.update",
      entityType: "user_experience_preference",
      entityId: `${session.user.id}:${session.organization.id}`,
      summary: `Atualizou o modo visual para ${themeMode}.`,
    });
    refreshPreferencePages();
  } catch {
    feedback = "preferences-error";
  }

  redirect(withFeedback(redirectTo, feedback));
}

export async function updateOwnProfileAction(formData: FormData) {
  const session = await requireSession();
  const redirectTo = getRedirectTarget(formData);
  let feedback = "profile-updated";

  try {
    const { members } = await listPeopleData(session.organization.id);
    const ownProfile = members.find((member) => member.linkedUserId === session.user.id);

    if (!ownProfile) {
      throw new Error("PROFILE_NOT_LINKED");
    }

    const availability = parseAvailability(getRequiredString(formData, "availability"));
    const phone = normalizeText(getRequiredString(formData, "phone"), 7, 32);
    const nextAvailabilityLabel = normalizeText(
      getRequiredString(formData, "nextAvailabilityLabel"),
      2,
      60,
    );
    const note = normalizeText(getOptionalString(formData, "note") ?? "", 0, 240);

    await updateMember(
      ownProfile.id,
      {
        name: ownProfile.name,
        email: ownProfile.email,
        phone,
        roleLabel: ownProfile.roleLabel,
        linkedUserId: ownProfile.linkedUserId,
        primaryTeamId: ownProfile.primaryTeamId,
        teamIds: ownProfile.teamIds,
        skills: ownProfile.skills,
        status: ownProfile.status,
        readiness: ownProfile.readiness,
        availability,
        assignmentsLast30Days: ownProfile.assignmentsLast30Days,
        confirmationRate: ownProfile.confirmationRate,
        lastServedLabel: ownProfile.lastServedLabel,
        nextAvailabilityLabel,
        note,
        trainingFocus: ownProfile.trainingFocus,
      },
      session.organization.id,
    );

    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "member.self_profile.update",
      entityType: "member",
      entityId: ownProfile.id,
      summary: "Atualizou dados pessoais de contato e disponibilidade.",
    });
    refreshPreferencePages();
  } catch {
    feedback = "preferences-error";
  }

  redirect(withFeedback(redirectTo, feedback));
}

function refreshPreferencePages() {
  revalidatePath("/", "layout");
  revalidatePath("/workspace");
  revalidatePath("/workspace/opcoes");
  revalidatePath("/workspace/membros");
}

function getRedirectTarget(formData: FormData) {
  const value = getOptionalString(formData, "redirectTo");

  if (!value || !value.startsWith("/")) {
    return "/workspace/opcoes";
  }

  return value;
}

function withFeedback(redirectTo: string, feedback: string) {
  const url = new URL(redirectTo, "http://localhost");
  url.searchParams.set("feedback", feedback);
  const search = url.searchParams.toString();
  return `${url.pathname}${search ? `?${search}` : ""}`;
}

function parseThemeMode(value: string): ThemeMode {
  if (value === "light" || value === "dark") {
    return value;
  }

  throw new Error("INVALID_THEME_MODE");
}

function parseAvailability(value: string): MemberAvailability {
  if (value === "available" || value === "attention" || value === "restricted") {
    return value;
  }

  throw new Error("INVALID_AVAILABILITY");
}

function getRequiredString(formData: FormData, key: string) {
  const value = formData.get(key);

  if (typeof value !== "string" || !value.trim()) {
    throw new Error("INVALID_FORM");
  }

  return value.trim();
}

function getOptionalString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : null;
}

function normalizeText(value: string, min: number, max: number) {
  const normalized = value.trim().replace(/\s+/g, " ");

  if (normalized.length < min || normalized.length > max) {
    throw new Error("INVALID_FORM");
  }

  return normalized;
}
