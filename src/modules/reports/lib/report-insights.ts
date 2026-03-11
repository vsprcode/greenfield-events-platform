import "server-only";

import { getEventsWorkspaceSnapshot } from "@/modules/events/lib/event-insights";
import { listOperationalData } from "@/modules/events/server/event-store";
import { buildDeliveryHealthSnapshot, buildRolloutChecklist } from "@/modules/platform/lib/production-rollout";
import {
  listDeliveryAttempts,
  listDeliveryChannels,
  listEventTemplates,
  listExportJobs,
  listNotificationJobs,
  listTenantDomains,
} from "@/modules/platform/server/organization-store";
import { getOrganizationSummary } from "@/modules/platform/server/organization-store";
import { getInfrastructureSnapshot, listBackupSnapshots } from "@/shared/server/infrastructure";

export async function getReportInsightsSnapshot(
  organizationId?: string | null,
  userId?: string,
) {
  const workspace = await getEventsWorkspaceSnapshot({}, userId);
  const operational = await listOperationalData(organizationId);
  const templates = await listEventTemplates(organizationId);
  const notificationJobs = await listNotificationJobs({ organizationId, limit: 12 });
  const exportJobs = await listExportJobs({ organizationId, limit: 12 });
  const organization = organizationId ? await getOrganizationSummary(organizationId) : null;
  const tenantDomains = await listTenantDomains(organizationId);
  const deliveryChannels = await listDeliveryChannels(organizationId);
  const deliveryAttempts = await listDeliveryAttempts({ organizationId, limit: 20 });
  const rolloutChecklist = organization
    ? buildRolloutChecklist({
        organization,
        domains: tenantDomains,
        channels: deliveryChannels,
      })
    : { percent: 0 };
  const deliveryHealth = buildDeliveryHealthSnapshot({
    jobs: notificationJobs,
    attempts: deliveryAttempts,
    channels: deliveryChannels,
  });
  const infrastructure = await getInfrastructureSnapshot();
  const backups = listBackupSnapshots(4);
  const assignmentsPerMember = new Map<string, number>();
  const confirmationsPerMember = new Map<string, { confirmed: number; total: number }>();

  for (const assignment of operational.assignments) {
    assignmentsPerMember.set(
      assignment.memberId,
      (assignmentsPerMember.get(assignment.memberId) ?? 0) + 1,
    );
  }

  for (const confirmation of operational.confirmations) {
    const assignment = operational.assignments.find(
      (candidate) => candidate.id === confirmation.assignmentId,
    );

    if (!assignment) {
      continue;
    }

    const current = confirmationsPerMember.get(assignment.memberId) ?? {
      confirmed: 0,
      total: 0,
    };

    current.total += 1;

    if (confirmation.status === "confirmed") {
      current.confirmed += 1;
    }

    confirmationsPerMember.set(assignment.memberId, current);
  }

  const teamMetrics = operational.teams
    .map((team) => {
      const teamRequirements = operational.requirements.filter(
        (requirement) => requirement.teamId === team.id,
      );
      const teamAssignments = operational.assignments.filter(
        (assignment) => assignment.teamId === team.id,
      );
      const requiredSlots = teamRequirements.reduce(
        (sum, requirement) => sum + requirement.requiredCount,
        0,
      );
      const filledSlots = teamAssignments.length;

      return {
        id: team.id,
        name: team.name,
        requiredSlots,
        filledSlots,
        openSlots: Math.max(requiredSlots - filledSlots, 0),
        coverageRate: requiredSlots ? Math.round((filledSlots / requiredSlots) * 100) : 0,
      };
    })
    .sort((left, right) => right.openSlots - left.openSlots);

  const memberMetrics = operational.members
    .map((member) => {
      const confirmation = confirmationsPerMember.get(member.id);
      const confirmed = confirmation?.confirmed ?? 0;
      const total = confirmation?.total ?? 0;

      return {
        id: member.id,
        name: member.name,
        primaryTeam: member.primaryTeam.name,
        totalAssignments: assignmentsPerMember.get(member.id) ?? 0,
        responseRate: total ? Math.round((confirmed / total) * 100) : 0,
      };
    })
    .sort((left, right) => right.totalAssignments - left.totalAssignments);

  const totalRequiredSlots = teamMetrics.reduce((sum, team) => sum + team.requiredSlots, 0);
  const totalFilledSlots = teamMetrics.reduce((sum, team) => sum + team.filledSlots, 0);
  const totalConfirmations = operational.confirmations.length;
  const confirmedCount = operational.confirmations.filter(
    (confirmation) => confirmation.status === "confirmed",
  ).length;
  const declinedCount = operational.confirmations.filter(
    (confirmation) => confirmation.status === "declined",
  ).length;

  return {
    coverageRate: totalRequiredSlots
      ? Math.round((totalFilledSlots / totalRequiredSlots) * 100)
      : 0,
    confirmationRate: totalConfirmations
      ? Math.round((confirmedCount / totalConfirmations) * 100)
      : 0,
    declinedCount,
    pendingCount: operational.confirmations.filter(
      (confirmation) => confirmation.status === "pending",
    ).length,
    templatesCount: templates.length,
    queuedJobs:
      notificationJobs.filter((job) => job.status === "queued").length +
      exportJobs.filter((job) => job.status === "queued").length,
    rolloutPercent: rolloutChecklist.percent,
    liveDomains: tenantDomains.filter((domain) => domain.status === "live").length,
    liveChannels: deliveryChannels.filter((channel) => channel.status === "live").length,
    deliveryHealth: deliveryHealth.successRate,
    backupCount: backups.length,
    appEnv: infrastructure.appEnv,
    teamMetrics,
    memberMetrics,
    eventMetrics: workspace.events.map((event) => ({
      id: event.id,
      title: event.title,
      statusLabel: event.statusLabel,
      coverageRate: event.requiredSlots
        ? Math.round((event.filledSlots / event.requiredSlots) * 100)
        : 0,
      pendingConfirmations: event.pendingConfirmations,
      openSlots: event.openSlots,
    })),
  };
}
