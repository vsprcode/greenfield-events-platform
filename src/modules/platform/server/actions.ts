"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requirePermission, requireSession, refreshSession } from "@/modules/auth/server/session";
import {
  createTenantDomain,
  createBrandingRevision,
  completeQueuedExportJobs,
  listTenantDomains,
  markDeliveryChannelTested,
  recordRolloutEvent,
  createEventTemplate,
  createExportJob,
  createRecurringPattern,
  createVolunteerTrack,
  generateEventFromPattern,
  getOrganizationSummary,
  processQueuedNotificationJobs,
  restoreBrandingRevision,
  syncTenantDomainsFromSettings,
  updateTenantDomainLifecycle,
  upsertDeliveryChannel,
  updateOrganizationBranding,
  updateOrganizationSettings,
} from "./organization-store";
import {
  storeOrganizationCoverUpload,
  storeOrganizationDarkLogoUpload,
  storeOrganizationFaviconUpload,
  storeOrganizationHorizontalDarkLogoUpload,
  storeOrganizationHorizontalLogoUpload,
  storeOrganizationLogoUpload,
} from "./logo-storage";
import {
  applyBrandingPreset,
  auditBrandingContrast,
  getBrandingPreset,
} from "../lib/branding-governance";
import { recordAuditLog } from "@/shared/server/audit";
import { createDatabaseBackupSnapshot } from "@/shared/server/infrastructure";

const defaultRedirect = "/workspace/organizacao";

export async function updateOrganizationBrandingAction(formData: FormData) {
  const session = await requirePermission("organization.manage");
  let feedback = "branding-updated";

  try {
    const currentOrganization = await getOrganizationSummary(session.organization.id);
    const appName = required(formData, "appName");
    const shortName = required(formData, "shortName");
    const heroTitle = required(formData, "heroTitle");
    const heroSubtitle = required(formData, "heroSubtitle");
    const brandingInput = {
      appName,
      shortName,
      logoMark: await resolveLogoMarkValue(formData, session.organization.id),
      logoMarkDark: await resolveLogoMarkDarkValue(formData, session.organization.id),
      logoHorizontalMark: await resolveHorizontalLogoMarkValue(formData, session.organization.id),
      logoHorizontalMarkDark: await resolveHorizontalLogoMarkDarkValue(
        formData,
        session.organization.id,
      ),
      faviconMark: await resolveFaviconMarkValue(formData, session.organization.id),
      coverImage: await resolveCoverImageValue(formData, session.organization.id),
      heroTitle,
      heroSubtitle,
      welcomeMessage: optional(formData, "welcomeMessage") ?? heroSubtitle,
      publicBlurb: optional(formData, "publicBlurb") ?? heroSubtitle,
      metadataTitle: optional(formData, "metadataTitle") ?? appName,
      metadataDescription: optional(formData, "metadataDescription") ?? heroSubtitle,
      announcementFooter:
        optional(formData, "announcementFooter") ?? `Equipe ${appName} · ${session.organization.settings.supportEmail}`,
      exportPrefix: optional(formData, "exportPrefix") ?? shortName,
      presetKey: optional(formData, "presetKey") ?? "custom",
      accentColor: required(formData, "accentColor"),
      accentStrongColor: required(formData, "accentStrongColor"),
      backgroundColor: required(formData, "backgroundColor"),
      backgroundSoftColor: required(formData, "backgroundSoftColor"),
      surfaceColor: required(formData, "surfaceColor"),
      surfaceStrongColor: required(formData, "surfaceStrongColor"),
      foregroundColor: required(formData, "foregroundColor"),
      foregroundSoftColor: required(formData, "foregroundSoftColor"),
    };
    const contrastAudit = auditBrandingContrast(brandingInput);

    if (!contrastAudit.allPass) {
      throw new Error("BRANDING_CONTRAST");
    }

    await createBrandingRevision({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      summary: "Checkpoint antes da atualizacao manual do branding.",
      snapshot: toBrandingInput(currentOrganization),
    });
    await updateOrganizationBranding(session.organization.id, brandingInput);
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "organization.branding.update",
      entityType: "organization_branding",
      entityId: session.organization.id,
      summary: "Atualizou identidade visual da organizacao.",
    });
    await recordRolloutEvent({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      eventKey: "branding.updated",
      summary: "Branding do tenant atualizado.",
      metadata: {
        presetKey: brandingInput.presetKey,
        metadataTitle: brandingInput.metadataTitle,
      },
    });
    await refreshSession(undefined, session.organization.id);
    refreshPlatformPages();
  } catch (error) {
    feedback = error instanceof Error && error.message === "BRANDING_CONTRAST"
      ? "branding-contrast-error"
      : "organization-error";
  }

  redirect(withFeedback(defaultRedirect, feedback));
}

export async function updateOrganizationSettingsAction(formData: FormData) {
  const session = await requirePermission("organization.manage");
  let feedback = "settings-updated";

  try {
    await updateOrganizationSettings(session.organization.id, {
      teamLabel: required(formData, "teamLabel"),
      teamLabelPlural: required(formData, "teamLabelPlural"),
      memberLabel: required(formData, "memberLabel"),
      memberLabelPlural: required(formData, "memberLabelPlural"),
      eventLabel: required(formData, "eventLabel"),
      eventLabelPlural: required(formData, "eventLabelPlural"),
      scheduleLabel: required(formData, "scheduleLabel"),
      serviceLabel: required(formData, "serviceLabel"),
      primaryUseCase: required(formData, "primaryUseCase"),
      supportEmail: required(formData, "supportEmail"),
      defaultVenue: required(formData, "defaultVenue"),
      primaryDomain: optional(formData, "primaryDomain") ?? "",
      domainAliases: optional(formData, "domainAliases") ?? "",
      starterPack: optional(formData, "starterPack") ?? "church-media",
      enableAutomation: checked(formData, "enableAutomation"),
      enableNotifications: checked(formData, "enableNotifications"),
      enableTrainingTracks: checked(formData, "enableTrainingTracks"),
      enableExports: checked(formData, "enableExports"),
    });
    await syncTenantDomainsFromSettings(session.organization.id);
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "organization.settings.update",
      entityType: "organization_settings",
      entityId: session.organization.id,
      summary: "Atualizou terminologia e modulos da organizacao.",
    });
    await recordRolloutEvent({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      eventKey: "rollout.settings_updated",
      summary: "Configuracoes de rollout do tenant foram sincronizadas.",
      metadata: {
        primaryDomain: optional(formData, "primaryDomain") ?? "",
        starterPack: optional(formData, "starterPack") ?? "church-media",
      },
    });
    await refreshSession(undefined, session.organization.id);
    refreshPlatformPages();
  } catch {
    feedback = "organization-error";
  }

  redirect(withFeedback(defaultRedirect, feedback));
}

export async function applyBrandingPresetAction(formData: FormData) {
  const session = await requirePermission("organization.manage");
  let feedback = "preset-applied";

  try {
    const presetKey = required(formData, "presetKey");
    const preset = getBrandingPreset(presetKey);

    if (!preset) {
      throw new Error("INVALID_PRESET");
    }

    const currentOrganization = await getOrganizationSummary(session.organization.id);
    const nextBranding = applyBrandingPreset(currentOrganization.branding, preset.key);

    await createBrandingRevision({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      summary: `Checkpoint antes de aplicar o preset ${preset.label}.`,
      snapshot: toBrandingInput(currentOrganization),
    });
    await updateOrganizationBranding(session.organization.id, toBrandingInput({
      ...currentOrganization,
      branding: nextBranding,
    }));
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "organization.branding.preset",
      entityType: "organization_branding",
      entityId: session.organization.id,
      summary: `Aplicou o preset visual ${preset.label}.`,
    });
    await recordRolloutEvent({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      eventKey: "branding.preset_applied",
      summary: `Preset ${preset.label} aplicado no tenant.`,
      metadata: {
        presetKey: preset.key,
      },
    });
    await refreshSession(undefined, session.organization.id);
    refreshPlatformPages();
  } catch {
    feedback = "organization-error";
  }

  redirect(withFeedback(defaultRedirect, feedback));
}

export async function rollbackBrandingRevisionAction(formData: FormData) {
  const session = await requirePermission("organization.manage");
  let feedback = "branding-rolled-back";

  try {
    const revisionId = required(formData, "revisionId");
    const currentOrganization = await getOrganizationSummary(session.organization.id);

    await createBrandingRevision({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      summary: "Checkpoint antes do rollback de branding.",
      snapshot: toBrandingInput(currentOrganization),
    });
    await restoreBrandingRevision({
      organizationId: session.organization.id,
      revisionId,
    });
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "organization.branding.rollback",
      entityType: "branding_revision",
      entityId: revisionId,
      summary: "Restaurou um checkpoint anterior de branding.",
    });
    await recordRolloutEvent({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      eventKey: "branding.rollback",
      summary: "Checkpoint de branding restaurado.",
      metadata: {
        revisionId,
      },
    });
    await refreshSession(undefined, session.organization.id);
    refreshPlatformPages();
  } catch {
    feedback = "organization-error";
  }

  redirect(withFeedback(defaultRedirect, feedback));
}

export async function createEventTemplateAction(formData: FormData) {
  const session = await requirePermission("organization.manage");
  let feedback = "template-created";

  try {
    await createEventTemplate(session.organization.id, {
      slug: normalizeSlug(required(formData, "slug")),
      name: required(formData, "name"),
      eventType: required(formData, "eventType"),
      titlePattern: required(formData, "titlePattern"),
      defaultLocation: required(formData, "defaultLocation"),
      operationFocus: required(formData, "operationFocus"),
      notes: required(formData, "notes"),
      defaultDurationMinutes: boundedInteger(formData, "defaultDurationMinutes", 30, 480),
      requirements: parseTemplateRequirements(required(formData, "requirements")),
    });
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "template.create",
      entityType: "event_template",
      entityId: required(formData, "slug"),
      summary: "Criou um novo template operacional.",
    });
    refreshPlatformPages();
  } catch {
    feedback = "organization-error";
  }

  redirect(withFeedback(defaultRedirect, feedback));
}

export async function createRecurringPatternAction(formData: FormData) {
  const session = await requirePermission("organization.manage");
  let feedback = "pattern-created";

  try {
    await createRecurringPattern(session.organization.id, {
      name: required(formData, "name"),
      weekday: boundedInteger(formData, "weekday", 0, 6),
      startTime: required(formData, "startTime"),
      durationMinutes: boundedInteger(formData, "durationMinutes", 30, 480),
      location: required(formData, "location"),
      eventType: required(formData, "eventType"),
      templateId: optional(formData, "templateId"),
      active: checked(formData, "active"),
    });
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "pattern.create",
      entityType: "recurring_pattern",
      entityId: required(formData, "name"),
      summary: "Criou um padrao recorrente de geracao de eventos.",
    });
    refreshPlatformPages();
  } catch {
    feedback = "organization-error";
  }

  redirect(withFeedback(defaultRedirect, feedback));
}

export async function generateRecurringEventAction(formData: FormData) {
  const session = await requirePermission("organization.manage");
  const patternId = required(formData, "patternId");
  let feedback = "pattern-generated";

  try {
    await generateEventFromPattern(patternId);
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "pattern.generate_event",
      entityType: "recurring_pattern",
      entityId: patternId,
      summary: "Gerou um novo evento a partir de um padrao recorrente.",
    });
    refreshPlatformPages();
  } catch {
    feedback = "organization-error";
  }

  redirect(withFeedback(defaultRedirect, feedback));
}

export async function createVolunteerTrackAction(formData: FormData) {
  const session = await requirePermission("organization.manage");
  let feedback = "track-created";

  try {
    await createVolunteerTrack(session.organization.id, {
      teamId: optional(formData, "teamId"),
      name: required(formData, "name"),
      stageLabel: required(formData, "stageLabel"),
      description: required(formData, "description"),
      targetDays: boundedInteger(formData, "targetDays", 1, 365),
      shadowEventsRequired: boundedInteger(formData, "shadowEventsRequired", 0, 20),
    });
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "volunteer_track.create",
      entityType: "volunteer_track",
      entityId: required(formData, "name"),
      summary: "Criou uma trilha de onboarding para a organizacao.",
    });
    refreshPlatformPages();
  } catch {
    feedback = "organization-error";
  }

  redirect(withFeedback(defaultRedirect, feedback));
}

export async function processNotificationJobsAction(formData?: FormData) {
  const session = await requirePermission("admin.manage");
  let redirectTo = defaultRedirect;
  let feedback = "jobs-processed";

  try {
    await processQueuedNotificationJobs(session.organization.id);
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "notification.process",
      entityType: "notification_job",
      entityId: session.organization.id,
      summary: "Processou a fila de notificacoes da organizacao.",
    });
    await recordRolloutEvent({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      eventKey: "delivery.batch_processed",
      summary: "Fila de notificacoes processada com delivery attempts.",
    });
    refreshPlatformPages();
  } catch {
    feedback = "organization-error";
  }

  redirectTo = getOptionalRedirectTarget(formData, defaultRedirect);
  redirect(withFeedback(redirectTo, feedback));
}

export async function requestExportJobAction(formData: FormData) {
  const session = await requireSession();
  let feedback = "export-requested";

  try {
    await createExportJob({
      organizationId: session.organization.id,
      requestedByUserId: session.user.id,
      requestedByName: session.user.name,
      kind: parseExportKind(required(formData, "kind")),
      payloadSummary: `Export solicitado em ${session.organization.branding.appName}.`,
    });
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "export.request",
      entityType: "export_job",
      entityId: required(formData, "kind"),
      summary: "Solicitou um export operacional.",
    });
    await recordRolloutEvent({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      eventKey: "exports.requested",
      summary: "Novo export solicitado para o tenant.",
      metadata: {
        kind: parseExportKind(required(formData, "kind")),
      },
    });
    refreshPlatformPages();
  } catch {
    feedback = "organization-error";
  }

  redirect(withFeedback(defaultRedirect, feedback));
}

export async function completeExportJobsAction(formData?: FormData) {
  const session = await requirePermission("admin.manage");
  let redirectTo = defaultRedirect;
  let feedback = "export-completed";

  try {
    await completeQueuedExportJobs(session.organization.id);
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "export.complete",
      entityType: "export_job",
      entityId: session.organization.id,
      summary: "Concluiu exports pendentes da organizacao.",
    });
    await recordRolloutEvent({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      eventKey: "exports.completed",
      summary: "Fila de exports concluida.",
    });
    refreshPlatformPages();
  } catch {
    feedback = "organization-error";
  }

  redirectTo = getOptionalRedirectTarget(formData, defaultRedirect);
  redirect(withFeedback(redirectTo, feedback));
}

export async function createTenantDomainAction(formData: FormData) {
  const session = await requirePermission("organization.manage");
  let feedback = "domain-created";
  const redirectTo = getOptionalRedirectTarget(formData, "/workspace/rollout");

  try {
    await createTenantDomain(session.organization.id, {
      host: required(formData, "host"),
      role: parseDomainRole(required(formData, "role")),
      verificationMethod: parseVerificationMethod(required(formData, "verificationMethod")),
    });
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "rollout.domain.create",
      entityType: "tenant_domain",
      entityId: required(formData, "host"),
      summary: "Adicionou um dominio ao rollout do tenant.",
    });
    await recordRolloutEvent({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      eventKey: "rollout.domain_created",
      summary: `Dominio ${required(formData, "host")} entrou na trilha de rollout.`,
    });
    refreshPlatformPages();
  } catch {
    feedback = "organization-error";
  }

  redirect(withFeedback(redirectTo, feedback));
}

export async function updateTenantDomainLifecycleAction(formData: FormData) {
  const session = await requirePermission("organization.manage");
  let feedback = "domain-updated";
  const redirectTo = getOptionalRedirectTarget(formData, "/workspace/rollout");

  try {
    const domainId = required(formData, "domainId");
    const nextStatus = parseDomainStatus(required(formData, "status"));
    const nextSslStatus = parseSslStatus(required(formData, "sslStatus"));
    const domains = await listTenantDomains(session.organization.id);
    const domain = domains.find((item) => item.id === domainId);

    await updateTenantDomainLifecycle({
      organizationId: session.organization.id,
      domainId,
      status: nextStatus,
      sslStatus: nextSslStatus,
    });
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "rollout.domain.update",
      entityType: "tenant_domain",
      entityId: domainId,
      summary: "Atualizou o status de rollout de um dominio.",
    });
    await recordRolloutEvent({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      eventKey: "rollout.domain_updated",
      summary: `Dominio ${domain?.host ?? domainId} atualizado para ${nextStatus}.`,
      metadata: {
        domainId,
        status: nextStatus,
        sslStatus: nextSslStatus,
      },
    });
    refreshPlatformPages();
  } catch {
    feedback = "organization-error";
  }

  redirect(withFeedback(redirectTo, feedback));
}

export async function saveDeliveryChannelAction(formData: FormData) {
  const session = await requirePermission("organization.manage");
  let feedback = "channel-updated";
  const redirectTo = getOptionalRedirectTarget(formData, "/workspace/rollout");

  try {
    const channel = parseChannel(required(formData, "channel"));
    await upsertDeliveryChannel(session.organization.id, {
      channel,
      providerKey: required(formData, "providerKey"),
      fromName: required(formData, "fromName"),
      fromAddress: required(formData, "fromAddress"),
      webhookUrl: optional(formData, "webhookUrl") ?? "",
      status: parseChannelStatus(required(formData, "status")),
      notes: optional(formData, "notes") ?? "",
    });
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "rollout.channel.update",
      entityType: "delivery_channel",
      entityId: channel,
      summary: "Atualizou configuracao de um canal de entrega.",
    });
    await recordRolloutEvent({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      eventKey: "rollout.channel_updated",
      summary: `Canal ${channel} atualizado para ${required(formData, "providerKey")}.`,
      metadata: {
        channel,
        providerKey: required(formData, "providerKey"),
        status: parseChannelStatus(required(formData, "status")),
      },
    });
    refreshPlatformPages();
  } catch {
    feedback = "organization-error";
  }

  redirect(withFeedback(redirectTo, feedback));
}

export async function testDeliveryChannelAction(formData: FormData) {
  const session = await requirePermission("organization.manage");
  let feedback = "channel-tested";
  const redirectTo = getOptionalRedirectTarget(formData, "/workspace/rollout");

  try {
    const channel = parseChannel(required(formData, "channel"));
    await markDeliveryChannelTested(session.organization.id, channel);
    await recordRolloutEvent({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      eventKey: "rollout.channel_tested",
      summary: `Canal ${channel} recebeu checkpoint de teste.`,
      metadata: {
        channel,
      },
    });
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "rollout.channel.test",
      entityType: "delivery_channel",
      entityId: channel,
      summary: "Executou um checkpoint de teste do canal.",
    });
    refreshPlatformPages();
  } catch {
    feedback = "organization-error";
  }

  redirect(withFeedback(redirectTo, feedback));
}

export async function createInfrastructureBackupAction(formData?: FormData) {
  const session = await requirePermission("admin.manage");
  let feedback = "backup-created";
  const redirectTo = getOptionalRedirectTarget(formData, "/workspace/rollout");

  try {
    const snapshot = await createDatabaseBackupSnapshot({
      requestedByUserId: session.user.id,
      requestedByName: session.user.name,
    });
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "infrastructure.backup.create",
      entityType: "backup_snapshot",
      entityId: snapshot.id,
      summary: "Gerou um snapshot de backup da base oficial.",
    });
    await recordRolloutEvent({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      eventKey: "infrastructure.backup_created",
      summary: `Backup ${snapshot.fileName} gerado para ${snapshot.environment}.`,
      metadata: {
        snapshotId: snapshot.id,
        sizeBytes: snapshot.sizeBytes,
      },
    });
    refreshPlatformPages();
  } catch {
    feedback = "organization-error";
  }

  redirect(withFeedback(redirectTo, feedback));
}

function refreshPlatformPages() {
  revalidatePath("/");
  revalidatePath("/login");
  revalidatePath("/workspace");
  revalidatePath("/workspace/eventos");
  revalidatePath("/workspace/organizacao");
  revalidatePath("/workspace/rollout");
  revalidatePath("/workspace/admin");
  revalidatePath("/workspace/insights");
}

function required(formData: FormData, key: string) {
  const value = formData.get(key);

  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error("INVALID_FORM");
  }

  return value.trim();
}

function optional(formData: FormData, key: string) {
  const value = formData.get(key);

  if (typeof value !== "string") {
    return undefined;
  }

  const normalized = value.trim();
  return normalized.length ? normalized : undefined;
}

function optionalAssetReference(formData: FormData, key: string) {
  const value = optional(formData, key);

  if (!value) {
    return undefined;
  }

  if (
    value.startsWith("/") ||
    value.startsWith("http://") ||
    value.startsWith("https://") ||
    value.startsWith("data:image/")
  ) {
    return value;
  }

  throw new Error("INVALID_ASSET_REFERENCE");
}

async function resolveLogoMarkValue(formData: FormData, organizationId: string) {
  const uploadedFile = formData.get("logoMarkFile");

  if (uploadedFile instanceof File && uploadedFile.size > 0) {
    return storeOrganizationLogoUpload({
      organizationId,
      file: uploadedFile,
      previousLogoMark: optional(formData, "currentLogoMark"),
    });
  }

  return optional(formData, "logoMarkText") ?? required(formData, "currentLogoMark");
}

async function resolveLogoMarkDarkValue(formData: FormData, organizationId: string) {
  const uploadedFile = formData.get("logoMarkDarkFile");

  if (uploadedFile instanceof File && uploadedFile.size > 0) {
    return storeOrganizationDarkLogoUpload({
      organizationId,
      file: uploadedFile,
      previousLogoMark: optional(formData, "currentLogoMarkDark"),
    });
  }

  return (
    optionalAssetReference(formData, "logoMarkDarkText") ??
    optional(formData, "currentLogoMarkDark") ??
    ""
  );
}

async function resolveHorizontalLogoMarkValue(formData: FormData, organizationId: string) {
  const uploadedFile = formData.get("logoHorizontalMarkFile");

  if (uploadedFile instanceof File && uploadedFile.size > 0) {
    return storeOrganizationHorizontalLogoUpload({
      organizationId,
      file: uploadedFile,
      previousLogoMark: optional(formData, "currentLogoHorizontalMark"),
    });
  }

  return (
    optionalAssetReference(formData, "logoHorizontalMarkText") ??
    optional(formData, "currentLogoHorizontalMark") ??
    ""
  );
}

async function resolveHorizontalLogoMarkDarkValue(formData: FormData, organizationId: string) {
  const uploadedFile = formData.get("logoHorizontalMarkDarkFile");

  if (uploadedFile instanceof File && uploadedFile.size > 0) {
    return storeOrganizationHorizontalDarkLogoUpload({
      organizationId,
      file: uploadedFile,
      previousLogoMark: optional(formData, "currentLogoHorizontalMarkDark"),
    });
  }

  return (
    optionalAssetReference(formData, "logoHorizontalMarkDarkText") ??
    optional(formData, "currentLogoHorizontalMarkDark") ??
    ""
  );
}

async function resolveFaviconMarkValue(formData: FormData, organizationId: string) {
  const uploadedFile = formData.get("faviconMarkFile");

  if (uploadedFile instanceof File && uploadedFile.size > 0) {
    return storeOrganizationFaviconUpload({
      organizationId,
      file: uploadedFile,
      previousFaviconMark: optional(formData, "currentFaviconMark"),
    });
  }

  return (
    optionalAssetReference(formData, "faviconMarkText") ??
    optional(formData, "currentFaviconMark") ??
    ""
  );
}

async function resolveCoverImageValue(formData: FormData, organizationId: string) {
  const uploadedFile = formData.get("coverImageFile");

  if (uploadedFile instanceof File && uploadedFile.size > 0) {
    return storeOrganizationCoverUpload({
      organizationId,
      file: uploadedFile,
      previousCoverImage: optional(formData, "currentCoverImage"),
    });
  }

  return (
    optionalAssetReference(formData, "coverImageText") ??
    optional(formData, "currentCoverImage") ??
    ""
  );
}

function getOptionalRedirectTarget(formData: FormData | undefined, fallback: string) {
  if (!formData) {
    return fallback;
  }

  const value = formData.get("redirectTo");

  if (typeof value !== "string") {
    return fallback;
  }

  const normalized = value.trim().split("#")[0];

  if (
    normalized === "/workspace" ||
    normalized.startsWith("/workspace?") ||
    normalized.startsWith("/workspace/organizacao") ||
    normalized.startsWith("/workspace/rollout") ||
    normalized.startsWith("/workspace/admin")
  ) {
    return normalized;
  }

  return fallback;
}

function checked(formData: FormData, key: string) {
  return formData.get(key) === "on";
}

function boundedInteger(formData: FormData, key: string, min: number, max: number) {
  const value = Number.parseInt(required(formData, key), 10);

  if (!Number.isFinite(value) || value < min || value > max) {
    throw new Error("INVALID_FORM");
  }

  return value;
}

function normalizeSlug(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function parseTemplateRequirements(value: string) {
  const requirements = value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [teamId, requiredCount, ...instructionParts] = line.split("|").map((part) => part.trim());
      const parsedCount = Number.parseInt(requiredCount || "", 10);

      if (!teamId || !Number.isFinite(parsedCount) || !instructionParts.length) {
        throw new Error("INVALID_REQUIREMENTS");
      }

      return {
        teamId,
        requiredCount: parsedCount,
        instructions: instructionParts.join(" | "),
      };
    });

  if (!requirements.length) {
    throw new Error("INVALID_REQUIREMENTS");
  }

  return requirements;
}

function parseExportKind(value: string) {
  if (value === "roster" || value === "event_ops" || value === "insights" || value === "audit") {
    return value;
  }

  throw new Error("INVALID_EXPORT_KIND");
}

function parseChannel(value: string) {
  if (value === "email" || value === "whatsapp" || value === "internal") {
    return value;
  }

  throw new Error("INVALID_CHANNEL");
}

function parseChannelStatus(value: string) {
  if (value === "draft" || value === "ready" || value === "live" || value === "error") {
    return value;
  }

  throw new Error("INVALID_CHANNEL_STATUS");
}

function parseDomainRole(value: string) {
  if (value === "primary" || value === "alias" || value === "landing") {
    return value;
  }

  throw new Error("INVALID_DOMAIN_ROLE");
}

function parseVerificationMethod(value: string) {
  if (value === "cname" || value === "txt" || value === "manual") {
    return value;
  }

  throw new Error("INVALID_VERIFICATION_METHOD");
}

function parseDomainStatus(value: string) {
  if (value === "pending" || value === "verified" || value === "live") {
    return value;
  }

  throw new Error("INVALID_DOMAIN_STATUS");
}

function parseSslStatus(value: string) {
  if (value === "not_requested" || value === "pending" || value === "active" || value === "failed") {
    return value;
  }

  throw new Error("INVALID_SSL_STATUS");
}

function withFeedback(path: string, feedback: string) {
  const url = new URL(path, "http://localhost");
  url.searchParams.set("feedback", feedback);
  return `${url.pathname}?${url.searchParams.toString()}`;
}

function toBrandingInput(organization: Awaited<ReturnType<typeof getOrganizationSummary>>) {
  return {
    appName: organization.branding.appName,
    shortName: organization.branding.shortName,
    logoMark: organization.branding.logoMark,
    logoMarkDark: organization.branding.logoMarkDark,
    logoHorizontalMark: organization.branding.logoHorizontalMark,
    logoHorizontalMarkDark: organization.branding.logoHorizontalMarkDark,
    faviconMark: organization.branding.faviconMark,
    coverImage: organization.branding.coverImage,
    heroTitle: organization.branding.heroTitle,
    heroSubtitle: organization.branding.heroSubtitle,
    welcomeMessage: organization.branding.welcomeMessage,
    publicBlurb: organization.branding.publicBlurb,
    metadataTitle: organization.branding.metadataTitle,
    metadataDescription: organization.branding.metadataDescription,
    announcementFooter: organization.branding.announcementFooter,
    exportPrefix: organization.branding.exportPrefix,
    presetKey: organization.branding.presetKey,
    accentColor: organization.branding.accentColor,
    accentStrongColor: organization.branding.accentStrongColor,
    backgroundColor: organization.branding.backgroundColor,
    backgroundSoftColor: organization.branding.backgroundSoftColor,
    surfaceColor: organization.branding.surfaceColor,
    surfaceStrongColor: organization.branding.surfaceStrongColor,
    foregroundColor: organization.branding.foregroundColor,
    foregroundSoftColor: organization.branding.foregroundSoftColor,
  };
}
