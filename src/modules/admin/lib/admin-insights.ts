import "server-only";

import type { AuthSession } from "@/modules/auth/model/auth-session";
import { permissionMatrix } from "@/modules/auth/model/permissions";
import { listOperationalData } from "@/modules/events/server/event-store";
import {
  auditBrandingContrast,
  buildBrandingChecklist,
} from "@/modules/platform/lib/branding-governance";
import {
  buildDeliveryHealthSnapshot,
  buildRolloutChecklist,
} from "@/modules/platform/lib/production-rollout";
import {
  listDeliveryAttempts,
  listDeliveryChannels,
  listEventTemplates,
  listExportJobs,
  listNotificationJobs,
  listOrganizationsOverview,
  listRecurringPatterns,
  listRolloutEvents,
  listTenantDomains,
  listVolunteerTracks,
} from "@/modules/platform/server/organization-store";
import {
  getBillingProfile,
  getTenantQuota,
  listFeatureFlags,
  listIncidentRecords,
  listObservabilitySignals,
  listPublicApiClients,
  listReleaseControls,
  listTenantWebhookSubscriptions,
} from "@/modules/platform/server/platform-growth-store";
import { listRecentAuditLogs } from "@/shared/server/audit";
import { getInfrastructureSnapshot, listBackupSnapshots } from "@/shared/server/infrastructure";

export async function getAdminWorkspaceSnapshot(session: AuthSession) {
  const operational = await listOperationalData(session.organization.id);
  const eventTemplates = await listEventTemplates(session.organization.id);
  const recurringPatterns = await listRecurringPatterns(session.organization.id);
  const volunteerTracks = await listVolunteerTracks(session.organization.id);
  const notificationJobs = await listNotificationJobs({
    organizationId: session.organization.id,
    limit: 12,
  });
  const exportJobs = await listExportJobs({
    organizationId: session.organization.id,
    limit: 12,
  });
  const domains = await listTenantDomains(session.organization.id);
  const deliveryChannels = await listDeliveryChannels(session.organization.id);
  const deliveryAttempts = await listDeliveryAttempts({
    organizationId: session.organization.id,
    limit: 20,
  });
  const rolloutEvents = await listRolloutEvents(session.organization.id, 8);
  const infrastructure = await getInfrastructureSnapshot();
  const backups = listBackupSnapshots(8);
  const quota = await getTenantQuota(session.organization.id);
  const billing = await getBillingProfile(session.organization.id);
  const incidents = await listIncidentRecords(session.organization.id, 10);
  const featureFlags = await listFeatureFlags(session.organization.id);
  const releases = await listReleaseControls();
  const signals = await listObservabilitySignals(session.organization.id, 10);
  const apiClients = await listPublicApiClients(session.organization.id);
  const webhookSubscriptions = await listTenantWebhookSubscriptions(session.organization.id);
  const checklist = buildBrandingChecklist(session.organization);
  const contrastAudit = auditBrandingContrast(session.organization.branding);
  const rolloutChecklist = buildRolloutChecklist({
    organization: session.organization,
    domains,
    channels: deliveryChannels,
  });
  const deliveryHealth = buildDeliveryHealthSnapshot({
    jobs: notificationJobs,
    attempts: deliveryAttempts,
    channels: deliveryChannels,
  });
  const linkedMembers = operational.members.filter((member) => member.linkedUserId).length;
  const unlinkedMembers = operational.members.length - linkedMembers;

  return {
    totals: {
      events: operational.events.length,
      assignments: operational.assignments.length,
      assets: operational.assets.length,
      checklistItems: operational.checklistItems.length,
      linkedMembers,
      unlinkedMembers,
      templates: eventTemplates.length,
      recurringPatterns: recurringPatterns.length,
      volunteerTracks: volunteerTracks.length,
      brandingPercent: checklist.percent,
      brandingCompleted: checklist.completed,
      brandingTotal: checklist.total,
      contrastHealthy: contrastAudit.allPass,
      rolloutPercent: rolloutChecklist.percent,
      liveDomains: domains.filter((domain) => domain.status === "live").length,
      liveChannels: deliveryChannels.filter((channel) => channel.status === "live").length,
      deliverySuccessRate: deliveryHealth.successRate,
      backups: backups.length,
      apiClients: apiClients.filter((client) => client.status === "active").length,
      webhookSubscriptions: webhookSubscriptions.filter((subscription) => subscription.status === "active").length,
      openIncidents: incidents.filter((incident) => incident.status !== "resolved").length,
      queuedJobs:
        notificationJobs.filter((job) => job.status === "queued").length +
        exportJobs.filter((job) => job.status === "queued").length,
    },
    permissionMatrix,
    recentAuditLogs: listRecentAuditLogs(18, session.organization.id),
    notificationJobs,
    exportJobs,
    rolloutEvents,
    infrastructure,
    backups,
    quota,
    billing,
    incidents,
    featureFlags,
    releases,
    signals,
    apiClients,
    webhookSubscriptions,
    currentOrganization: {
      appName: session.organization.branding.appName,
      supportEmail: session.organization.settings.supportEmail,
      primaryUseCase: session.organization.settings.primaryUseCase,
      primaryDomain: session.organization.settings.primaryDomain,
      starterPack: session.organization.settings.starterPack,
    },
    platformOverview:
      session.user.platformRole === "platform_admin"
        ? await listOrganizationsOverview()
        : [],
  };
}
