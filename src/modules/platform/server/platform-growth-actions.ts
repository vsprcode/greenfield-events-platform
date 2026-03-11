"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requirePermission } from "@/modules/auth/server/session";
import { recordAuditLog } from "@/shared/server/audit";
import {
  createBiExportSnapshot,
  createIncidentRecord,
  createPublicApiClient,
  createTenantWebhookSubscription,
  emitTenantWebhookEvent,
  getTenantQuota,
  importMembersFromCsv,
  listPublicApiClients,
  listTenantWebhookSubscriptions,
  recordObservabilitySignal,
  retryFailedNotificationJobs,
  runDeliveryAutomationRules,
  toggleFeatureFlag,
  updateBillingProfile,
  updateIncidentStatus,
  updateOnboardingStepStatus,
  updateReleaseControl,
  updateTenantQuota,
  upsertDeliveryAutomationRule,
  updateTenantWebhookSubscriptionStatus,
} from "./platform-growth-store";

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

export async function upsertAutomationRuleAction(formData: FormData) {
  const session = await requirePermission("organization.manage");
  let feedback = "automation-saved";

  try {
    const ruleId = String(formData.get("ruleId") || "").trim();
    const id = await upsertDeliveryAutomationRule(session.organization.id, {
      id: ruleId || undefined,
      label: required(formData, "label"),
      eventKey: required(formData, "eventKey"),
      channel: required(formData, "channel") as "email" | "whatsapp" | "internal",
      cadenceKey: required(formData, "cadenceKey") as "hourly" | "daily" | "weekly",
      targetHref: required(formData, "targetHref"),
      payloadTemplate: required(formData, "payloadTemplate"),
      enabled: checked(formData, "enabled"),
    });
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "automation.rule.upsert",
      entityType: "delivery_automation_rule",
      entityId: id,
      summary: "Atualizou regra de automação do tenant.",
    });
    revalidatePath("/workspace/rollout");
  } catch {
    feedback = "rollout-error";
  }

  redirect(withFeedback("/workspace/rollout", feedback));
}

export async function runAutomationRulesAction() {
  const session = await requirePermission("organization.manage");
  let feedback = "automation-ran";

  try {
    const processed = await runDeliveryAutomationRules(session.organization.id);
    await emitTenantWebhookEvent({
      organizationId: session.organization.id,
      eventKey: "automation.manual_run",
      summary: `${processed} regra(s) executadas manualmente.`,
    });
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "automation.rule.run",
      entityType: "delivery_automation_rule",
      entityId: session.organization.id,
      summary: `Executou ${processed} regra(s) de automação.`,
    });
    revalidatePath("/workspace/rollout");
  } catch {
    feedback = "rollout-error";
  }

  redirect(withFeedback("/workspace/rollout", feedback));
}

export async function retryFailedNotificationsAction() {
  const session = await requirePermission("organization.manage");
  let feedback = "retries-queued";

  try {
    const retried = await retryFailedNotificationJobs(session.organization.id);
    await recordObservabilitySignal({
      organizationId: session.organization.id,
      level: "warning",
      source: "delivery-retry",
      summary: `${retried} job(s) voltaram para a fila.`,
      metadata: { retried },
    });
    revalidatePath("/workspace/rollout");
  } catch {
    feedback = "rollout-error";
  }

  redirect(withFeedback("/workspace/rollout", feedback));
}

export async function updateOnboardingStepAction(formData: FormData) {
  const session = await requirePermission("organization.manage");
  let feedback = "onboarding-updated";

  try {
    await updateOnboardingStepStatus({
      organizationId: session.organization.id,
      stepId: required(formData, "stepId"),
      status: required(formData, "status") as "todo" | "doing" | "done",
    });
    revalidatePath("/workspace/onboarding");
  } catch {
    feedback = "onboarding-error";
  }

  redirect(withFeedback("/workspace/onboarding", feedback));
}

export async function importMembersFromCsvAction(formData: FormData) {
  const session = await requirePermission("organization.manage");
  let feedback = "import-finished";

  try {
    const result = await importMembersFromCsv({
      organizationId: session.organization.id,
      csvText: required(formData, "csvText"),
      createdByUserId: session.user.id,
      createdByName: session.user.name,
    });
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "onboarding.import.members",
      entityType: "onboarding_import_batch",
      entityId: result.batchId,
      summary: `Importou ${result.importedRows}/${result.totalRows} linhas de onboarding.`,
    });
    revalidatePath("/workspace/onboarding");
  } catch {
    feedback = "onboarding-error";
  }

  redirect(withFeedback("/workspace/onboarding", feedback));
}

export async function createPublicApiClientAction(formData: FormData) {
  const session = await requirePermission("organization.manage");
  let feedback = "api-client-created";

  try {
    const [quota, currentClients] = await Promise.all([
      getTenantQuota(session.organization.id),
      listPublicApiClients(session.organization.id),
    ]);
    const activeClients = currentClients.filter((client) => client.status === "active").length;

    if (activeClients >= quota.maxApiClients) {
      throw new Error("API_CLIENT_QUOTA");
    }

    const client = await createPublicApiClient({
      organizationId: session.organization.id,
      label: required(formData, "label"),
      scopesCsv: required(formData, "scopesCsv"),
      createdByUserId: session.user.id,
      createdByName: session.user.name,
    });
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "integration.api_client.create",
      entityType: "public_api_client",
      entityId: client.clientId,
      summary: "Criou um novo cliente de API pública.",
    });
    revalidatePath("/workspace/integracoes");
    redirect(`${withFeedback("/workspace/integracoes", feedback)}&apiToken=${encodeURIComponent(client.rawToken)}`);
  } catch {
    feedback = "integration-error";
  }

  redirect(withFeedback("/workspace/integracoes", feedback));
}

export async function createWebhookSubscriptionAction(formData: FormData) {
  const session = await requirePermission("organization.manage");
  let feedback = "webhook-created";

  try {
    const [quota, currentSubscriptions] = await Promise.all([
      getTenantQuota(session.organization.id),
      listTenantWebhookSubscriptions(session.organization.id),
    ]);
    const activeSubscriptions = currentSubscriptions.filter(
      (subscription) => subscription.status === "active",
    ).length;

    if (activeSubscriptions >= quota.maxWebhooks) {
      throw new Error("WEBHOOK_QUOTA");
    }

    const subscription = await createTenantWebhookSubscription({
      organizationId: session.organization.id,
      label: required(formData, "label"),
      targetUrl: required(formData, "targetUrl"),
      eventKeysCsv: required(formData, "eventKeysCsv"),
    });
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "integration.webhook.create",
      entityType: "tenant_webhook_subscription",
      entityId: subscription.subscriptionId,
      summary: "Criou subscription de webhook do tenant.",
    });
    revalidatePath("/workspace/integracoes");
    redirect(`${withFeedback("/workspace/integracoes", feedback)}&webhookSecret=${encodeURIComponent(subscription.rawSecret)}`);
  } catch {
    feedback = "integration-error";
  }

  redirect(withFeedback("/workspace/integracoes", feedback));
}

export async function updateWebhookSubscriptionStatusAction(formData: FormData) {
  const session = await requirePermission("organization.manage");
  let feedback = "webhook-updated";

  try {
    await updateTenantWebhookSubscriptionStatus(
      required(formData, "subscriptionId"),
      session.organization.id,
      required(formData, "status") as "active" | "paused",
    );
    revalidatePath("/workspace/integracoes");
  } catch {
    feedback = "integration-error";
  }

  redirect(withFeedback("/workspace/integracoes", feedback));
}

export async function createBiExportSnapshotAction(formData: FormData) {
  const session = await requirePermission("organization.manage");
  let feedback = "bi-export-created";

  try {
    const snapshot = await createBiExportSnapshot({
      organizationId: session.organization.id,
      requestedByUserId: session.user.id,
      requestedByName: session.user.name,
      kind: required(formData, "kind") as "ops" | "adoption" | "delivery",
    });
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "integration.bi_export.create",
      entityType: "bi_export_snapshot",
      entityId: snapshot.snapshotId,
      summary: `Gerou snapshot BI ${snapshot.fileName}.`,
    });
    revalidatePath("/workspace/integracoes");
  } catch {
    feedback = "integration-error";
  }

  redirect(withFeedback("/workspace/integracoes", feedback));
}

export async function updateTenantQuotaAction(formData: FormData) {
  const session = await requirePermission("admin.manage");
  let feedback = "quota-updated";

  try {
    await updateTenantQuota(session.organization.id, {
      maxMembers: Number(required(formData, "maxMembers")),
      maxEventsPerMonth: Number(required(formData, "maxEventsPerMonth")),
      maxApiClients: Number(required(formData, "maxApiClients")),
      maxWebhooks: Number(required(formData, "maxWebhooks")),
      maxStorageMb: Number(required(formData, "maxStorageMb")),
    });
    revalidatePath("/workspace/admin");
  } catch {
    feedback = "admin-error";
  }

  redirect(withFeedback("/workspace/admin", feedback));
}

export async function updateBillingProfileAction(formData: FormData) {
  const session = await requirePermission("admin.manage");
  let feedback = "billing-updated";

  try {
    await updateBillingProfile(session.organization.id, {
      planKey: required(formData, "planKey"),
      status: required(formData, "status") as "trial" | "active" | "past_due",
      trialEndsAt: String(formData.get("trialEndsAt") || "").trim() || undefined,
      renewalAt: String(formData.get("renewalAt") || "").trim() || undefined,
      seatsIncluded: Number(required(formData, "seatsIncluded")),
      priceLabel: required(formData, "priceLabel"),
    });
    revalidatePath("/workspace/admin");
  } catch {
    feedback = "admin-error";
  }

  redirect(withFeedback("/workspace/admin", feedback));
}

export async function createIncidentRecordAction(formData: FormData) {
  const session = await requirePermission("admin.manage");
  let feedback = "incident-created";

  try {
    await createIncidentRecord({
      organizationId: checked(formData, "platformWide") ? null : session.organization.id,
      severity: required(formData, "severity") as "sev1" | "sev2" | "sev3",
      title: required(formData, "title"),
      ownerName: required(formData, "ownerName"),
      summary: required(formData, "summary"),
    });
    revalidatePath("/workspace/admin");
  } catch {
    feedback = "admin-error";
  }

  redirect(withFeedback("/workspace/admin", feedback));
}

export async function updateIncidentStatusAction(formData: FormData) {
  await requirePermission("admin.manage");
  let feedback = "incident-updated";

  try {
    await updateIncidentStatus(
      required(formData, "incidentId"),
      required(formData, "status") as "open" | "mitigated" | "resolved",
    );
    revalidatePath("/workspace/admin");
  } catch {
    feedback = "admin-error";
  }

  redirect(withFeedback("/workspace/admin", feedback));
}

export async function toggleFeatureFlagAction(formData: FormData) {
  await requirePermission("admin.manage");
  let feedback = "flag-updated";

  try {
    await toggleFeatureFlag(required(formData, "flagId"), checked(formData, "enabled"));
    revalidatePath("/workspace/admin");
  } catch {
    feedback = "admin-error";
  }

  redirect(withFeedback("/workspace/admin", feedback));
}

export async function updateReleaseControlAction(formData: FormData) {
  await requirePermission("admin.manage");
  let feedback = "release-updated";

  try {
    await updateReleaseControl({
      releaseId: required(formData, "releaseId"),
      versionLabel: required(formData, "versionLabel"),
      status: required(formData, "status") as "draft" | "active" | "rollback",
      notes: required(formData, "notes"),
    });
    revalidatePath("/workspace/admin");
  } catch {
    feedback = "admin-error";
  }

  redirect(withFeedback("/workspace/admin", feedback));
}
