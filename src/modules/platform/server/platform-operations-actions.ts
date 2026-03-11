"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requirePermission, requireSession } from "@/modules/auth/server/session";
import { recordAuditLog } from "@/shared/server/audit";
import { recordObservabilitySignal } from "./platform-growth-store";
import {
  createDeploymentRun,
  createSupportCase,
  getCommercialLifecycle,
  getSecurityGuardrail,
  triggerTenantWebhookSmokeTest,
  updateCommercialLifecycle,
  updateSecurityGuardrail,
  updateSupportCaseStatus,
  updateSupportPlaybook,
  upsertExternalServiceProfile,
} from "./platform-operations-store";

function required(formData: FormData, key: string) {
  const value = String(formData.get(key) || "").trim();

  if (!value) {
    throw new Error(`MISSING_${key.toUpperCase()}`);
  }

  return value;
}

function checked(formData: FormData, key: string) {
  return formData.get(key) === "on";
}

function withFeedback(path: string, feedback: string) {
  const separator = path.includes("?") ? "&" : "?";
  return `${path}${separator}feedback=${feedback}`;
}

export async function upsertExternalServiceProfileAction(formData: FormData) {
  const session = await requirePermission("organization.manage");
  let feedback = "service-saved";

  try {
    const serviceType = required(formData, "serviceType");
    await upsertExternalServiceProfile(session.organization.id, {
      serviceType: serviceType as
        | "database"
        | "storage"
        | "queue"
        | "deploy"
        | "observability"
        | "auth"
        | "email"
        | "whatsapp",
      providerKey: required(formData, "providerKey"),
      label: required(formData, "label"),
      mode: required(formData, "mode") as "local" | "managed" | "hybrid",
      status: required(formData, "status") as "draft" | "ready" | "live" | "error",
      endpoint: required(formData, "endpoint"),
      configurationJson: String(formData.get("configurationJson") || "{}"),
    });
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "platform.service.upsert",
      entityType: "external_service_profile",
      entityId: serviceType,
      summary: `Atualizou o profile externo ${serviceType}.`,
    });
    await recordObservabilitySignal({
      organizationId: session.organization.id,
      level: "info",
      source: "external-service",
      summary: `${serviceType} revisado para produção externa.`,
      metadata: { serviceType },
    });
    revalidatePath("/workspace/producao");
  } catch {
    feedback = "production-error";
  }

  redirect(withFeedback("/workspace/producao", feedback));
}

export async function createDeploymentRunAction(formData: FormData) {
  const session = await requirePermission("organization.manage");
  let feedback = "deployment-created";

  try {
    const deploymentId = await createDeploymentRun({
      organizationId: session.organization.id,
      environmentKey: required(formData, "environmentKey") as "staging" | "production",
      targetLabel: required(formData, "targetLabel"),
      versionLabel: required(formData, "versionLabel"),
      status: required(formData, "status") as "planned" | "running" | "succeeded" | "rollback",
      notes: required(formData, "notes"),
      triggeredByName: session.user.name,
    });
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "platform.deployment.create",
      entityType: "deployment_run",
      entityId: deploymentId,
      summary: "Registrou um novo deployment do tenant.",
    });
    revalidatePath("/workspace/producao");
  } catch {
    feedback = "production-error";
  }

  redirect(withFeedback("/workspace/producao", feedback));
}

export async function updateSecurityGuardrailAction(formData: FormData) {
  const session = await requirePermission("organization.manage");
  let feedback = "security-updated";

  try {
    const current = await getSecurityGuardrail(session.organization.id);
    await updateSecurityGuardrail(session.organization.id, {
      ...current,
      allowMagicLinks: checked(formData, "allowMagicLinks"),
      requireMfaForAdmins: checked(formData, "requireMfaForAdmins"),
      requireMfaForPlatform: checked(formData, "requireMfaForPlatform"),
      webhookSigningRequired: checked(formData, "webhookSigningRequired"),
      strictDomainAllowlist: checked(formData, "strictDomainAllowlist"),
      domainAllowlistCsv: String(formData.get("domainAllowlistCsv") || "").trim(),
    });
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "security.guardrail.update",
      entityType: "security_guardrail",
      entityId: session.organization.id,
      summary: "Atualizou guardrails de segurança do tenant.",
    });
    revalidatePath("/workspace/acesso");
  } catch {
    feedback = "access-error";
  }

  redirect(withFeedback("/workspace/acesso", feedback));
}

export async function updateCommercialLifecycleAction(formData: FormData) {
  const session = await requirePermission("organization.manage");
  let feedback = "commercial-updated";

  try {
    const current = await getCommercialLifecycle(session.organization.id);
    await updateCommercialLifecycle(session.organization.id, {
      ...current,
      lifecycleStage: required(formData, "lifecycleStage") as
        | "lead"
        | "trial"
        | "implementation"
        | "live"
        | "expansion"
        | "risk",
      trialEndsAt: String(formData.get("trialEndsAt") || "").trim() || undefined,
      goLiveTargetAt: String(formData.get("goLiveTargetAt") || "").trim() || undefined,
      goLiveAt: String(formData.get("goLiveAt") || "").trim() || undefined,
      csmOwnerName: required(formData, "csmOwnerName"),
      billingStatus: required(formData, "billingStatus") as "trial" | "active" | "past_due",
      planTier: required(formData, "planTier"),
      contractStatus: required(formData, "contractStatus") as
        | "draft"
        | "signed"
        | "renewal_due",
      healthScore: Number(required(formData, "healthScore")),
    });
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "commercial.lifecycle.update",
      entityType: "commercial_lifecycle",
      entityId: session.organization.id,
      summary: "Atualizou o estágio comercial do tenant.",
    });
    revalidatePath("/workspace/comercial");
    revalidatePath("/workspace/onboarding");
  } catch {
    feedback = "commercial-error";
  }

  redirect(withFeedback("/workspace/comercial", feedback));
}

export async function triggerWebhookSmokeTestAction() {
  const session = await requirePermission("organization.manage");
  let feedback = "webhook-smoke";

  try {
    const delivered = await triggerTenantWebhookSmokeTest(session.organization.id);
    await recordObservabilitySignal({
      organizationId: session.organization.id,
      level: "info",
      source: "tenant-webhook-smoke",
      summary: `${delivered} subscription(s) receberam smoke test.`,
      metadata: { delivered },
    });
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "integration.webhook.smoke_test",
      entityType: "tenant_webhook_subscription",
      entityId: session.organization.id,
      summary: `Disparou smoke test para ${delivered} subscription(s).`,
    });
    revalidatePath("/workspace/integracoes");
    revalidatePath("/workspace/producao");
  } catch {
    feedback = "integration-error";
  }

  redirect(withFeedback("/workspace/integracoes", feedback));
}

export async function createSupportCaseAction(formData: FormData) {
  const session = await requirePermission("organization.manage");
  let feedback = "support-created";

  try {
    const supportCaseId = await createSupportCase({
      organizationId: checked(formData, "platformWide") ? null : session.organization.id,
      title: required(formData, "title"),
      channel: required(formData, "channel") as "email" | "whatsapp" | "internal",
      priority: required(formData, "priority") as "p1" | "p2" | "p3",
      ownerName: required(formData, "ownerName"),
      summary: required(formData, "summary"),
    });
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "support.case.create",
      entityType: "support_case",
      entityId: supportCaseId,
      summary: "Criou um novo caso operacional de suporte.",
    });
    revalidatePath("/workspace/suporte");
  } catch {
    feedback = "support-error";
  }

  redirect(withFeedback("/workspace/suporte", feedback));
}

export async function updateSupportCaseStatusAction(formData: FormData) {
  await requirePermission("organization.manage");
  let feedback = "support-updated";

  try {
    await updateSupportCaseStatus({
      supportCaseId: required(formData, "supportCaseId"),
      status: required(formData, "status") as "open" | "monitoring" | "closed",
    });
    revalidatePath("/workspace/suporte");
  } catch {
    feedback = "support-error";
  }

  redirect(withFeedback("/workspace/suporte", feedback));
}

export async function updateSupportPlaybookAction(formData: FormData) {
  const session = await requirePermission("organization.manage");
  let feedback = "playbook-updated";

  try {
    await updateSupportPlaybook({
      playbookId: required(formData, "playbookId"),
      checklistText: required(formData, "checklistText"),
      status: required(formData, "status") as "draft" | "active",
    });
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "support.playbook.update",
      entityType: "support_playbook",
      entityId: required(formData, "playbookId"),
      summary: "Atualizou um playbook operacional.",
    });
    revalidatePath("/workspace/suporte");
  } catch {
    feedback = "support-error";
  }

  redirect(withFeedback("/workspace/suporte", feedback));
}

export async function markInboxQuickReviewAction() {
  const session = await requireSession();
  await recordObservabilitySignal({
    organizationId: session.organization.id,
    level: "info",
    source: "inbox",
    summary: "Inbox operacional revisada.",
    metadata: { userId: session.user.id },
  });
  redirect(withFeedback("/workspace/inbox", "inbox-reviewed"));
}
