import "server-only";

import { randomUUID } from "node:crypto";
import { statSync } from "node:fs";
import type {
  AccessEvent,
  CommercialLifecycle,
  DeploymentRun,
  ExternalServiceProfile,
  InboxItem,
  OutboundWebhookDelivery,
  QuotaUsageSnapshot,
  SecurityGuardrail,
  SupportCase,
  SupportPlaybook,
} from "../model/platform-operations";
import { listOperationalData } from "@/modules/events/server/event-store";
import {
  getBillingProfile,
  getTenantQuota,
  listIncidentRecords,
  listPublicApiClients,
  listTenantWebhookSubscriptions,
} from "./platform-growth-store";
import {
  listNotificationJobs,
  listTenantDomains,
  resolveOrganizationId,
} from "./organization-store";
import { getDatabase, getDatabaseFilePath } from "@/shared/server/sqlite";

function mapExternalProfileRow(row: {
  id: string;
  organization_id: string;
  service_type: ExternalServiceProfile["serviceType"];
  provider_key: string;
  label: string;
  mode: ExternalServiceProfile["mode"];
  status: ExternalServiceProfile["status"];
  endpoint: string;
  configuration_json: string;
  last_validated_at: string | null;
  created_at: string;
  updated_at: string;
}): ExternalServiceProfile {
  return {
    id: row.id,
    organizationId: row.organization_id,
    serviceType: row.service_type,
    providerKey: row.provider_key,
    label: row.label,
    mode: row.mode,
    status: row.status,
    endpoint: row.endpoint,
    configurationJson: row.configuration_json,
    lastValidatedAt: row.last_validated_at ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listExternalServiceProfiles(
  organizationId?: string | null,
): Promise<ExternalServiceProfile[]> {
  const resolvedOrganizationId = await resolveOrganizationId(organizationId);
  const db = getDatabase();
  const rows = db
    .prepare(
      [
        "SELECT id, organization_id, service_type, provider_key, label, mode, status, endpoint, configuration_json,",
        "last_validated_at, created_at, updated_at",
        "FROM external_service_profiles",
        "WHERE organization_id = ?",
        "ORDER BY CASE service_type",
        "  WHEN 'database' THEN 0",
        "  WHEN 'storage' THEN 1",
        "  WHEN 'queue' THEN 2",
        "  WHEN 'deploy' THEN 3",
        "  WHEN 'observability' THEN 4",
        "  WHEN 'auth' THEN 5",
        "  WHEN 'email' THEN 6",
        "  ELSE 7 END, label ASC",
      ].join(" "),
    )
    .all(resolvedOrganizationId) as Array<{
    id: string;
    organization_id: string;
    service_type: ExternalServiceProfile["serviceType"];
    provider_key: string;
    label: string;
    mode: ExternalServiceProfile["mode"];
    status: ExternalServiceProfile["status"];
    endpoint: string;
    configuration_json: string;
    last_validated_at: string | null;
    created_at: string;
    updated_at: string;
  }>;

  return rows.map(mapExternalProfileRow);
}

export async function upsertExternalServiceProfile(
  organizationId: string,
  input: Omit<
    ExternalServiceProfile,
    "id" | "organizationId" | "lastValidatedAt" | "createdAt" | "updatedAt"
  >,
) {
  const db = getDatabase();
  const existing = db
    .prepare(
      [
        "SELECT id FROM external_service_profiles",
        "WHERE organization_id = ? AND service_type = ?",
      ].join(" "),
    )
    .get(organizationId, input.serviceType) as { id: string } | undefined;

  if (existing) {
    db.prepare(
      [
        "UPDATE external_service_profiles",
        "SET provider_key = ?, label = ?, mode = ?, status = ?, endpoint = ?, configuration_json = ?,",
        "last_validated_at = CASE WHEN ? IN ('ready', 'live') THEN datetime('now') ELSE last_validated_at END,",
        "updated_at = datetime('now')",
        "WHERE id = ?",
      ].join(" "),
    ).run(
      input.providerKey,
      input.label,
      input.mode,
      input.status,
      input.endpoint,
      input.configurationJson,
      input.status,
      existing.id,
    );
    return existing.id;
  }

  const id = `svc_${randomUUID()}`;
  db.prepare(
    [
      "INSERT INTO external_service_profiles (",
      "  id, organization_id, service_type, provider_key, label, mode, status, endpoint, configuration_json,",
      "  last_validated_at, created_at, updated_at",
      ") VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))",
    ].join(" "),
  ).run(
    id,
    organizationId,
    input.serviceType,
    input.providerKey,
    input.label,
    input.mode,
    input.status,
    input.endpoint,
    input.configurationJson,
    input.status === "ready" || input.status === "live" ? new Date().toISOString() : null,
  );

  return id;
}

export async function listDeploymentRuns(
  organizationId?: string | null,
  limit = 12,
): Promise<DeploymentRun[]> {
  const resolvedOrganizationId = await resolveOrganizationId(organizationId);
  const db = getDatabase();
  const rows = db
    .prepare(
      [
        "SELECT id, organization_id, environment_key, target_label, version_label, status, notes, triggered_by_name, created_at, deployed_at",
        "FROM deployment_runs",
        "WHERE organization_id = ?",
        "ORDER BY datetime(created_at) DESC",
        "LIMIT ?",
      ].join(" "),
    )
    .all(resolvedOrganizationId, limit) as Array<{
    id: string;
    organization_id: string;
    environment_key: DeploymentRun["environmentKey"];
    target_label: string;
    version_label: string;
    status: DeploymentRun["status"];
    notes: string;
    triggered_by_name: string;
    created_at: string;
    deployed_at: string | null;
  }>;

  return rows.map((row) => ({
    id: row.id,
    organizationId: row.organization_id,
    environmentKey: row.environment_key,
    targetLabel: row.target_label,
    versionLabel: row.version_label,
    status: row.status,
    notes: row.notes,
    triggeredByName: row.triggered_by_name,
    createdAt: row.created_at,
    deployedAt: row.deployed_at ?? undefined,
  }));
}

export async function createDeploymentRun(options: {
  organizationId: string;
  environmentKey: DeploymentRun["environmentKey"];
  targetLabel: string;
  versionLabel: string;
  status: DeploymentRun["status"];
  notes: string;
  triggeredByName: string;
}) {
  const db = getDatabase();
  const id = `deploy_${randomUUID()}`;

  db.prepare(
    [
      "INSERT INTO deployment_runs (",
      "  id, organization_id, environment_key, target_label, version_label, status, notes, triggered_by_name, created_at, deployed_at",
      ") VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), ?)",
    ].join(" "),
  ).run(
    id,
    options.organizationId,
    options.environmentKey,
    options.targetLabel,
    options.versionLabel,
    options.status,
    options.notes,
    options.triggeredByName,
    options.status === "succeeded" ? new Date().toISOString() : null,
  );

  return id;
}

export async function getSecurityGuardrail(
  organizationId: string,
): Promise<SecurityGuardrail> {
  const db = getDatabase();
  const row = db
    .prepare(
      [
        "SELECT organization_id, allow_magic_links, require_mfa_for_admins, require_mfa_for_platform,",
        "webhook_signing_required, strict_domain_allowlist, session_absolute_minutes, session_idle_minutes,",
        "domain_allowlist_csv, updated_at",
        "FROM security_guardrails WHERE organization_id = ?",
      ].join(" "),
    )
    .get(organizationId) as {
    organization_id: string;
    allow_magic_links: number;
    require_mfa_for_admins: number;
    require_mfa_for_platform: number;
    webhook_signing_required: number;
    strict_domain_allowlist: number;
    session_absolute_minutes: number;
    session_idle_minutes: number;
    domain_allowlist_csv: string;
    updated_at: string;
  };

  return {
    organizationId: row.organization_id,
    allowMagicLinks: Boolean(row.allow_magic_links),
    requireMfaForAdmins: Boolean(row.require_mfa_for_admins),
    requireMfaForPlatform: Boolean(row.require_mfa_for_platform),
    webhookSigningRequired: Boolean(row.webhook_signing_required),
    strictDomainAllowlist: Boolean(row.strict_domain_allowlist),
    sessionAbsoluteMinutes: row.session_absolute_minutes,
    sessionIdleMinutes: row.session_idle_minutes,
    domainAllowlistCsv: row.domain_allowlist_csv,
    updatedAt: row.updated_at,
  };
}

export async function updateSecurityGuardrail(
  organizationId: string,
  input: Omit<SecurityGuardrail, "organizationId" | "updatedAt">,
) {
  const db = getDatabase();
  db.prepare(
    [
      "UPDATE security_guardrails",
      "SET allow_magic_links = ?, require_mfa_for_admins = ?, require_mfa_for_platform = ?,",
      "webhook_signing_required = ?, strict_domain_allowlist = ?, session_absolute_minutes = ?,",
      "session_idle_minutes = ?, domain_allowlist_csv = ?, updated_at = datetime('now')",
      "WHERE organization_id = ?",
    ].join(" "),
  ).run(
    Number(input.allowMagicLinks),
    Number(input.requireMfaForAdmins),
    Number(input.requireMfaForPlatform),
    Number(input.webhookSigningRequired),
    Number(input.strictDomainAllowlist),
    input.sessionAbsoluteMinutes,
    input.sessionIdleMinutes,
    input.domainAllowlistCsv,
    organizationId,
  );
}

export async function listAccessEvents(
  organizationId?: string | null,
  limit = 16,
): Promise<AccessEvent[]> {
  const resolvedOrganizationId = await resolveOrganizationId(organizationId);
  const db = getDatabase();
  const rows = db
    .prepare(
      [
        "SELECT id, organization_id, actor_email, event_type, risk_level, ip_address, user_agent, summary, created_at",
        "FROM access_events",
        "WHERE organization_id = ?",
        "ORDER BY datetime(created_at) DESC",
        "LIMIT ?",
      ].join(" "),
    )
    .all(resolvedOrganizationId, limit) as Array<{
    id: string;
    organization_id: string;
    actor_email: string;
    event_type: AccessEvent["eventType"];
    risk_level: AccessEvent["riskLevel"];
    ip_address: string;
    user_agent: string;
    summary: string;
    created_at: string;
  }>;

  return rows.map((row) => ({
    id: row.id,
    organizationId: row.organization_id,
    actorEmail: row.actor_email,
    eventType: row.event_type,
    riskLevel: row.risk_level,
    ipAddress: row.ip_address,
    userAgent: row.user_agent,
    summary: row.summary,
    createdAt: row.created_at,
  }));
}

export async function recordAccessEvent(options: {
  organizationId: string;
  actorEmail: string;
  eventType: AccessEvent["eventType"];
  riskLevel: AccessEvent["riskLevel"];
  ipAddress?: string | null;
  userAgent?: string | null;
  summary: string;
}) {
  const db = getDatabase();
  db.prepare(
    [
      "INSERT INTO access_events (",
      "  id, organization_id, actor_email, event_type, risk_level, ip_address, user_agent, summary, created_at",
      ") VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))",
    ].join(" "),
  ).run(
    `access_${randomUUID()}`,
    options.organizationId,
    options.actorEmail,
    options.eventType,
    options.riskLevel,
    options.ipAddress ?? "unknown",
    options.userAgent ?? "unknown",
    options.summary,
  );
}

export async function getCommercialLifecycle(
  organizationId: string,
): Promise<CommercialLifecycle> {
  const db = getDatabase();
  const row = db
    .prepare(
      [
        "SELECT organization_id, lifecycle_stage, trial_ends_at, go_live_target_at, go_live_at, csm_owner_name,",
        "billing_status, plan_tier, contract_status, health_score, updated_at",
        "FROM commercial_lifecycles WHERE organization_id = ?",
      ].join(" "),
    )
    .get(organizationId) as {
    organization_id: string;
    lifecycle_stage: CommercialLifecycle["lifecycleStage"];
    trial_ends_at: string | null;
    go_live_target_at: string | null;
    go_live_at: string | null;
    csm_owner_name: string;
    billing_status: CommercialLifecycle["billingStatus"];
    plan_tier: string;
    contract_status: CommercialLifecycle["contractStatus"];
    health_score: number;
    updated_at: string;
  };

  return {
    organizationId: row.organization_id,
    lifecycleStage: row.lifecycle_stage,
    trialEndsAt: row.trial_ends_at ?? undefined,
    goLiveTargetAt: row.go_live_target_at ?? undefined,
    goLiveAt: row.go_live_at ?? undefined,
    csmOwnerName: row.csm_owner_name,
    billingStatus: row.billing_status,
    planTier: row.plan_tier,
    contractStatus: row.contract_status,
    healthScore: row.health_score,
    updatedAt: row.updated_at,
  };
}

export async function updateCommercialLifecycle(
  organizationId: string,
  input: Omit<CommercialLifecycle, "organizationId" | "updatedAt">,
) {
  const db = getDatabase();
  db.prepare(
    [
      "UPDATE commercial_lifecycles",
      "SET lifecycle_stage = ?, trial_ends_at = ?, go_live_target_at = ?, go_live_at = ?, csm_owner_name = ?,",
      "billing_status = ?, plan_tier = ?, contract_status = ?, health_score = ?, updated_at = datetime('now')",
      "WHERE organization_id = ?",
    ].join(" "),
  ).run(
    input.lifecycleStage,
    input.trialEndsAt ?? null,
    input.goLiveTargetAt ?? null,
    input.goLiveAt ?? null,
    input.csmOwnerName,
    input.billingStatus,
    input.planTier,
    input.contractStatus,
    input.healthScore,
    organizationId,
  );
}

export async function listOutboundWebhookDeliveries(
  organizationId?: string | null,
  limit = 16,
): Promise<OutboundWebhookDelivery[]> {
  const resolvedOrganizationId = await resolveOrganizationId(organizationId);
  const db = getDatabase();
  const rows = db
    .prepare(
      [
        "SELECT id, organization_id, subscription_id, event_key, target_url, status, response_summary, created_at",
        "FROM outbound_webhook_deliveries",
        "WHERE organization_id = ?",
        "ORDER BY datetime(created_at) DESC",
        "LIMIT ?",
      ].join(" "),
    )
    .all(resolvedOrganizationId, limit) as Array<{
    id: string;
    organization_id: string;
    subscription_id: string | null;
    event_key: string;
    target_url: string;
    status: OutboundWebhookDelivery["status"];
    response_summary: string;
    created_at: string;
  }>;

  return rows.map((row) => ({
    id: row.id,
    organizationId: row.organization_id,
    subscriptionId: row.subscription_id ?? undefined,
    eventKey: row.event_key,
    targetUrl: row.target_url,
    status: row.status,
    responseSummary: row.response_summary,
    createdAt: row.created_at,
  }));
}

export async function recordOutboundWebhookDelivery(options: {
  organizationId: string;
  subscriptionId?: string | null;
  eventKey: string;
  targetUrl: string;
  status: OutboundWebhookDelivery["status"];
  responseSummary: string;
}) {
  const db = getDatabase();
  db.prepare(
    [
      "INSERT INTO outbound_webhook_deliveries (",
      "  id, organization_id, subscription_id, event_key, target_url, status, response_summary, created_at",
      ") VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))",
    ].join(" "),
  ).run(
    `whout_${randomUUID()}`,
    options.organizationId,
    options.subscriptionId ?? null,
    options.eventKey,
    options.targetUrl,
    options.status,
    options.responseSummary,
  );
}

export async function triggerTenantWebhookSmokeTest(organizationId: string) {
  const subscriptions = await listTenantWebhookSubscriptions(organizationId);
  let count = 0;

  for (const subscription of subscriptions.filter((item) => item.status === "active")) {
    await recordOutboundWebhookDelivery({
      organizationId,
      subscriptionId: subscription.id,
      eventKey: "tenant.smoke_test",
      targetUrl: subscription.targetUrl,
      status: "sandbox",
      responseSummary: `Smoke test entregue para ${subscription.label}.`,
    });
    count += 1;
  }

  return count;
}

export async function listSupportPlaybooks(
  organizationId?: string | null,
): Promise<SupportPlaybook[]> {
  const resolvedOrganizationId = await resolveOrganizationId(organizationId);
  const db = getDatabase();
  const rows = db
    .prepare(
      [
        "SELECT id, organization_id, title, area_key, severity, checklist_text, owner_name, status, updated_at",
        "FROM support_playbooks",
        "WHERE organization_id = ? OR organization_id IS NULL",
        "ORDER BY area_key ASC, title ASC",
      ].join(" "),
    )
    .all(resolvedOrganizationId) as Array<{
    id: string;
    organization_id: string | null;
    title: string;
    area_key: SupportPlaybook["areaKey"];
    severity: SupportPlaybook["severity"];
    checklist_text: string;
    owner_name: string;
    status: SupportPlaybook["status"];
    updated_at: string;
  }>;

  return rows.map((row) => ({
    id: row.id,
    organizationId: row.organization_id ?? undefined,
    title: row.title,
    areaKey: row.area_key,
    severity: row.severity,
    checklistText: row.checklist_text,
    ownerName: row.owner_name,
    status: row.status,
    updatedAt: row.updated_at,
  }));
}

export async function updateSupportPlaybook(options: {
  playbookId: string;
  checklistText: string;
  status: SupportPlaybook["status"];
}) {
  const db = getDatabase();
  db.prepare(
    [
      "UPDATE support_playbooks",
      "SET checklist_text = ?, status = ?, updated_at = datetime('now')",
      "WHERE id = ?",
    ].join(" "),
  ).run(options.checklistText, options.status, options.playbookId);
}

export async function listSupportCases(
  organizationId?: string | null,
  limit = 14,
): Promise<SupportCase[]> {
  const resolvedOrganizationId = await resolveOrganizationId(organizationId);
  const db = getDatabase();
  const rows = db
    .prepare(
      [
        "SELECT id, organization_id, title, channel, priority, status, owner_name, summary, created_at, updated_at",
        "FROM support_cases",
        "WHERE organization_id = ? OR organization_id IS NULL",
        "ORDER BY CASE status WHEN 'open' THEN 0 WHEN 'monitoring' THEN 1 ELSE 2 END, datetime(updated_at) DESC",
        "LIMIT ?",
      ].join(" "),
    )
    .all(resolvedOrganizationId, limit) as Array<{
    id: string;
    organization_id: string | null;
    title: string;
    channel: SupportCase["channel"];
    priority: SupportCase["priority"];
    status: SupportCase["status"];
    owner_name: string;
    summary: string;
    created_at: string;
    updated_at: string;
  }>;

  return rows.map((row) => ({
    id: row.id,
    organizationId: row.organization_id ?? undefined,
    title: row.title,
    channel: row.channel,
    priority: row.priority,
    status: row.status,
    ownerName: row.owner_name,
    summary: row.summary,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}

export async function createSupportCase(options: {
  organizationId?: string | null;
  title: string;
  channel: SupportCase["channel"];
  priority: SupportCase["priority"];
  ownerName: string;
  summary: string;
}) {
  const db = getDatabase();
  const id = `scase_${randomUUID()}`;
  db.prepare(
    [
      "INSERT INTO support_cases (",
      "  id, organization_id, title, channel, priority, status, owner_name, summary, created_at, updated_at",
      ") VALUES (?, ?, ?, ?, ?, 'open', ?, ?, datetime('now'), datetime('now'))",
    ].join(" "),
  ).run(
    id,
    options.organizationId ?? null,
    options.title,
    options.channel,
    options.priority,
    options.ownerName,
    options.summary,
  );

  return id;
}

export async function updateSupportCaseStatus(options: {
  supportCaseId: string;
  status: SupportCase["status"];
}) {
  const db = getDatabase();
  db.prepare(
    [
      "UPDATE support_cases",
      "SET status = ?, updated_at = datetime('now')",
      "WHERE id = ?",
    ].join(" "),
  ).run(options.status, options.supportCaseId);
}

export async function buildQuotaUsageSnapshot(
  organizationId: string,
): Promise<QuotaUsageSnapshot> {
  const operational = await listOperationalData(organizationId);
  const apiClients = await listPublicApiClients(organizationId);
  const webhooks = await listTenantWebhookSubscriptions(organizationId);
  const currentMonth = new Date().toISOString().slice(0, 7);
  const databaseFile = getDatabaseFilePath();
  const db = getDatabase();
  const storageRow = db
    .prepare("SELECT SUM(size_bytes) AS total_size FROM backup_snapshots")
    .get() as { total_size: number | null };

  return {
    members: operational.members.length,
    eventsThisMonth: operational.events.filter((event) => event.startsAt.startsWith(currentMonth)).length,
    apiClients: apiClients.filter((client) => client.status === "active").length,
    webhooks: webhooks.filter((webhook) => webhook.status === "active").length,
    storageBytes: (storageRow.total_size ?? 0) + statSync(databaseFile).size,
  };
}

export async function getCommercialOverview(organizationId: string) {
  const [lifecycle, billing, domains, quota, usage] = await Promise.all([
    getCommercialLifecycle(organizationId),
    getBillingProfile(organizationId),
    listTenantDomains(organizationId),
    getTenantQuota(organizationId),
    buildQuotaUsageSnapshot(organizationId),
  ]);

  const quotaPressure = [
    usage.members / Math.max(quota.maxMembers, 1),
    usage.eventsThisMonth / Math.max(quota.maxEventsPerMonth, 1),
    usage.apiClients / Math.max(quota.maxApiClients, 1),
    usage.webhooks / Math.max(quota.maxWebhooks, 1),
  ];
  const pressurePercent = Math.round(Math.max(...quotaPressure) * 100);

  return {
    lifecycle,
    billing,
    domains,
    quota,
    usage,
    pressurePercent,
  };
}

export async function getProductionOperationsSnapshot(organizationId: string) {
  const [services, deployments, deliveries, incidents] = await Promise.all([
    listExternalServiceProfiles(organizationId),
    listDeploymentRuns(organizationId, 10),
    listOutboundWebhookDeliveries(organizationId, 12),
    listIncidentRecords(organizationId, 8),
  ]);

  return {
    services,
    deployments,
    deliveries,
    incidents,
    liveServices: services.filter((service) => service.status === "live").length,
    readyServices: services.filter((service) => service.status === "ready").length,
    openIncidents: incidents.filter((incident) => incident.status !== "resolved").length,
  };
}

export async function getInboxSnapshot(options: {
  organizationId: string;
  userId?: string | null;
  query?: string | null;
}) {
  const [operational, jobs, incidents, supportCases, accessEvents] = await Promise.all([
    listOperationalData(options.organizationId),
    listNotificationJobs({ organizationId: options.organizationId, limit: 14 }),
    listIncidentRecords(options.organizationId, 10),
    listSupportCases(options.organizationId, 10),
    listAccessEvents(options.organizationId, 10),
  ]);
  const query = options.query?.trim().toLowerCase() ?? "";
  const ownMember = operational.members.find((member) => member.linkedUserId === options.userId);
  const ownAssignments = ownMember
    ? operational.assignments.filter((assignment) => assignment.memberId === ownMember.id)
    : [];
  const ownEventIds = new Set(ownAssignments.map((assignment) => assignment.eventId));
  const ownEvents = operational.events.filter((event) => ownEventIds.has(event.id));

  let items: InboxItem[] = [
    ...ownEvents.slice(0, 3).map((event) => {
      const tone: InboxItem["tone"] = event.status === "published" ? "default" : "warning";
      const item: InboxItem = {
        id: event.id,
        kind: "event",
        title: event.title,
        subtitle: `${event.eventType} · ${new Date(event.startsAt).toLocaleString("pt-BR")}`,
        href: `/workspace/eventos?event=${event.id}`,
        tone,
      };
      return item;
    }),
    ...jobs.slice(0, 4).map((job) => {
      const tone: InboxItem["tone"] =
        job.status === "failed" ? "critical" : job.status === "queued" ? "warning" : "default";
      const item: InboxItem = {
        id: job.id,
        kind: "job",
        title: `${job.kind} · ${job.channel}`,
        subtitle: job.payloadSummary,
        href: "/workspace/rollout",
        tone,
      };
      return item;
    }),
    ...incidents.slice(0, 3).map((incident) => {
      const tone: InboxItem["tone"] =
        incident.status === "open" && incident.severity === "sev1"
          ? "critical"
          : incident.status === "open"
            ? "warning"
            : "default";
      const item: InboxItem = {
        id: incident.id,
        kind: "incident",
        title: incident.title,
        subtitle: `${incident.severity} · ${incident.status}`,
        href: "/workspace/admin",
        tone,
      };
      return item;
    }),
    ...supportCases.slice(0, 3).map((supportCase) => {
      const tone: InboxItem["tone"] = supportCase.status === "open" ? "warning" : "default";
      const item: InboxItem = {
        id: supportCase.id,
        kind: "support",
        title: supportCase.title,
        subtitle: `${supportCase.channel} · ${supportCase.priority} · ${supportCase.status}`,
        href: "/workspace/suporte",
        tone,
      };
      return item;
    }),
    ...operational.members.slice(0, 3).map((member) => {
      const tone: InboxItem["tone"] = member.readiness === "shadow" ? "warning" : "default";
      const item: InboxItem = {
        id: member.id,
        kind: "member",
        title: member.name,
        subtitle: `${member.roleLabel} · ${member.primaryTeam.name}`,
        href: `/workspace/membros?view=roster&selected=${member.id}`,
        tone,
      };
      return item;
    }),
  ];

  if (query) {
    items = items.filter((item) =>
      [item.title, item.subtitle, item.kind].some((field) =>
        field.toLowerCase().includes(query),
      ),
    );
  }

  return {
    ownProfile: ownMember ?? null,
    ownEvents,
    jobs,
    incidents,
    supportCases,
    accessEvents,
    items,
  };
}
