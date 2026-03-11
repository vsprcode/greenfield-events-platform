"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSession } from "@/modules/auth/server/session";
import { recordAuditLog } from "@/shared/server/audit";
import { automationActionMeta, type AutomationActionKey } from "../model/automation";
import type { ProductivityModuleKey } from "../model/productivity";
import {
  createAutomationPreset,
  deleteAutomationPreset,
  getAutomationPreset,
  markAutomationPresetRun,
  runAutomationRecipe,
  setAutomationPresetActive,
} from "./automation-store";
import {
  deleteModuleView,
  sanitizeModuleHref,
  saveModuleDefaultHref,
  saveModuleView,
} from "./user-preferences";

export async function saveModuleDefaultViewAction(formData: FormData) {
  const session = await requireSession();
  const moduleKey = parseModuleKey(required(formData, "moduleKey"));
  const redirectTo = getRedirectTarget(formData, moduleKey);
  let feedback = getModuleFeedback(moduleKey, "default");

  try {
    const href = await saveModuleDefaultHref({
      userId: session.user.id,
      organizationId: session.organization.id,
      moduleKey,
      href: required(formData, "href"),
    });
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "workspace_view.default.save",
      entityType: "user_module_preference",
      entityId: `${moduleKey}:${session.user.id}`,
      summary: `Definiu ${href} como visão padrão de ${getModuleLabel(moduleKey)}.`,
    });
    refreshProductivityPages();
  } catch {
    feedback = getModuleFeedback(moduleKey, "error");
  }

  redirect(withFeedback(redirectTo, feedback));
}

export async function saveModuleViewAction(formData: FormData) {
  const session = await requireSession();
  const moduleKey = parseModuleKey(required(formData, "moduleKey"));
  const redirectTo = getRedirectTarget(formData, moduleKey);
  let feedback = getModuleFeedback(moduleKey, "saved");

  try {
    const href = sanitizeModuleHref(moduleKey, required(formData, "href"));
    const label = required(formData, "label");

    await saveModuleView({
      userId: session.user.id,
      organizationId: session.organization.id,
      moduleKey,
      label,
      href,
    });
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "workspace_view.save",
      entityType: "user_saved_view",
      entityId: `${moduleKey}:${session.user.id}`,
      summary: `Salvou o atalho ${label} em ${getModuleLabel(moduleKey)}.`,
    });
    refreshProductivityPages();
  } catch {
    feedback = getModuleFeedback(moduleKey, "error");
  }

  redirect(withFeedback(redirectTo, feedback));
}

export async function deleteModuleViewAction(formData: FormData) {
  const session = await requireSession();
  const moduleKey = parseModuleKey(required(formData, "moduleKey"));
  const redirectTo = getRedirectTarget(formData, moduleKey);
  let feedback = getModuleFeedback(moduleKey, "deleted");

  try {
    await deleteModuleView({
      userId: session.user.id,
      organizationId: session.organization.id,
      moduleKey,
      viewId: required(formData, "viewId"),
    });
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "workspace_view.delete",
      entityType: "user_saved_view",
      entityId: `${moduleKey}:${session.user.id}`,
      summary: `Removeu um atalho salvo de ${getModuleLabel(moduleKey)}.`,
    });
    refreshProductivityPages();
  } catch {
    feedback = getModuleFeedback(moduleKey, "error");
  }

  redirect(withFeedback(redirectTo, feedback));
}

export async function createAutomationPresetAction(formData: FormData) {
  const session = await requireSession();
  const actionKey = parseActionKey(required(formData, "actionKey"));
  const redirectTo = getFlexibleRedirectTarget(formData, "/workspace");
  let feedback = "automation-created";

  try {
    const href = required(formData, "href");
    const label = required(formData, "label");

    await createAutomationPreset({
      userId: session.user.id,
      organizationId: session.organization.id,
      actionKey,
      label,
      href,
    });
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "automation_preset.create",
      entityType: "automation_preset",
      entityId: `${actionKey}:${session.user.id}`,
      summary: `Criou o playbook ${label}.`,
    });
    refreshProductivityPages();
  } catch (error) {
    feedback = mapAutomationErrorToFeedback(error);
  }

  redirect(withFeedback(redirectTo, feedback));
}

export async function runWorkflowRecipeAction(formData: FormData) {
  const session = await requireSession();
  const actionKey = parseActionKey(required(formData, "actionKey"));
  const redirectTo = getFlexibleRedirectTarget(formData, "/workspace");
  let feedback = "automation-ran";

  try {
    const result = await runAutomationRecipe({
      session,
      actionKey,
      href: required(formData, "href"),
      label: required(formData, "label"),
    });
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "automation_recipe.run",
      entityType: "automation_recipe",
      entityId: actionKey,
      summary: `Executou ${result.actionLabel} com ${result.queuedCount} item(ns).`,
    });
    refreshProductivityPages();
  } catch (error) {
    feedback = mapAutomationErrorToFeedback(error);
  }

  redirect(withFeedback(redirectTo, feedback));
}

export async function runAutomationPresetAction(formData: FormData) {
  const session = await requireSession();
  const redirectTo = getFlexibleRedirectTarget(formData, "/workspace");
  let feedback = "automation-ran";

  try {
    const preset = await getAutomationPreset({
      userId: session.user.id,
      organizationId: session.organization.id,
      presetId: required(formData, "presetId"),
    });

    if (!preset) {
      throw new Error("INVALID_FORM");
    }

    const result = await runAutomationRecipe({
      session,
      actionKey: preset.actionKey,
      href: preset.href,
      label: preset.label,
    });
    await markAutomationPresetRun({
      userId: session.user.id,
      organizationId: session.organization.id,
      presetId: preset.id,
    });
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "automation_preset.run",
      entityType: "automation_preset",
      entityId: preset.id,
      summary: `Executou o playbook ${preset.label} com ${result.queuedCount} item(ns).`,
    });
    refreshProductivityPages();
  } catch (error) {
    feedback = mapAutomationErrorToFeedback(error);
  }

  redirect(withFeedback(redirectTo, feedback));
}

export async function toggleAutomationPresetAction(formData: FormData) {
  const session = await requireSession();
  const redirectTo = getFlexibleRedirectTarget(formData, "/workspace");
  let feedback = "automation-toggled";

  try {
    await setAutomationPresetActive({
      userId: session.user.id,
      organizationId: session.organization.id,
      presetId: required(formData, "presetId"),
      active: required(formData, "active") === "true",
    });
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "automation_preset.toggle",
      entityType: "automation_preset",
      entityId: required(formData, "presetId"),
      summary: "Atualizou o estado ativo de um playbook.",
    });
    refreshProductivityPages();
  } catch (error) {
    feedback = mapAutomationErrorToFeedback(error);
  }

  redirect(withFeedback(redirectTo, feedback));
}

export async function deleteAutomationPresetAction(formData: FormData) {
  const session = await requireSession();
  const redirectTo = getFlexibleRedirectTarget(formData, "/workspace");
  let feedback = "automation-deleted";

  try {
    await deleteAutomationPreset({
      userId: session.user.id,
      organizationId: session.organization.id,
      presetId: required(formData, "presetId"),
    });
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "automation_preset.delete",
      entityType: "automation_preset",
      entityId: required(formData, "presetId"),
      summary: "Removeu um playbook do dashboard.",
    });
    refreshProductivityPages();
  } catch (error) {
    feedback = mapAutomationErrorToFeedback(error);
  }

  redirect(withFeedback(redirectTo, feedback));
}

function parseModuleKey(value: string): ProductivityModuleKey {
  if (value === "events" || value === "members") {
    return value;
  }

  throw new Error("INVALID_FORM");
}

function parseActionKey(value: string): AutomationActionKey {
  if (value in automationActionMeta) {
    return value as AutomationActionKey;
  }

  throw new Error("INVALID_FORM");
}

function getModuleLabel(moduleKey: ProductivityModuleKey) {
  return moduleKey === "events" ? "Eventos" : "Membros";
}

function getModuleFeedback(
  moduleKey: ProductivityModuleKey,
  action: "saved" | "deleted" | "default" | "error",
) {
  if (moduleKey === "events") {
    return (
      {
        saved: "view-saved",
        deleted: "view-deleted",
        default: "view-default-saved",
        error: "invalid-form",
      } as const
    )[action];
  }

  return (
    {
      saved: "view-saved",
      deleted: "view-deleted",
      default: "view-default-saved",
      error: "invalid-form",
    } as const
  )[action];
}

function refreshProductivityPages() {
  revalidatePath("/workspace");
  revalidatePath("/workspace/eventos");
  revalidatePath("/workspace/membros");
  revalidatePath("/workspace/organizacao");
  revalidatePath("/workspace/admin");
  revalidatePath("/workspace/insights");
}

function getRedirectTarget(formData: FormData, moduleKey: ProductivityModuleKey) {
  const fallback = moduleKey === "events" ? "/workspace/eventos" : "/workspace/membros";
  const value = formData.get("redirectTo");

  if (typeof value !== "string" || value.trim().length === 0) {
    return fallback;
  }

  return sanitizeModuleHref(moduleKey, value);
}

function getFlexibleRedirectTarget(formData: FormData, fallback: string) {
  const value = formData.get("redirectTo");

  if (typeof value !== "string" || value.trim().length === 0) {
    return fallback;
  }

  const normalized = value.trim().split("#")[0];

  if (
    normalized === "/workspace" ||
    normalized.startsWith("/workspace?") ||
    normalized.startsWith("/workspace/eventos") ||
    normalized.startsWith("/workspace/membros")
  ) {
    return normalized;
  }

  return fallback;
}

function required(formData: FormData, key: string) {
  const value = formData.get(key);

  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error("INVALID_FORM");
  }

  return value.trim();
}

function withFeedback(href: string, feedback: string) {
  const url = new URL(href, "http://localhost");
  url.searchParams.set("feedback", feedback);
  return `${url.pathname}${url.search}`;
}

function mapAutomationErrorToFeedback(error: unknown) {
  if (error instanceof Error && error.message === "EMPTY_AUTOMATION") {
    return "automation-empty";
  }

  return "invalid-form";
}
