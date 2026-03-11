import "server-only";

import { createHash, randomUUID } from "node:crypto";
import type {
  BiExportSnapshot,
  BillingProfile,
  CalendarIntegration,
  DeliveryAutomationRule,
  DeliveryWebhookEvent,
  FeatureFlag,
  IncidentRecord,
  ObservabilitySignal,
  OnboardingImportBatch,
  OnboardingRun,
  OnboardingStepProgress,
  PublicApiClient,
  ReleaseControl,
  TenantQuota,
  TenantWebhookSubscription,
} from "../model/platform-growth";
import { listOperationalData } from "@/modules/events/server/event-store";
import {
  createMember,
  createTeam,
  listPeopleData,
  listTeamOptions,
} from "@/modules/members/server/people-store";
import { getDatabase } from "@/shared/server/sqlite";
import {
  getOrganizationSummary,
  listDeliveryChannels,
  queueAnnouncementJob,
  resolveOrganizationId,
} from "./organization-store";

function hashOpaqueToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function makeSecret(prefix: string) {
  return `${prefix}_${randomUUID().replace(/-/g, "")}${randomUUID().replace(/-/g, "")}`;
}

function previewSecret(secret: string) {
  return `${secret.slice(0, 8)}...${secret.slice(-4)}`;
}

function normalizeSlug(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function parseCsvList(value: string) {
  return value
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function mapAutomationRow(row: {
  id: string;
  organization_id: string;
  label: string;
  event_key: string;
  channel: DeliveryAutomationRule["channel"];
  cadence_key: DeliveryAutomationRule["cadenceKey"];
  target_href: string;
  payload_template: string;
  enabled: number;
  last_run_at: string | null;
  created_at: string;
  updated_at: string;
}): DeliveryAutomationRule {
  return {
    id: row.id,
    organizationId: row.organization_id,
    label: row.label,
    eventKey: row.event_key,
    channel: row.channel,
    cadenceKey: row.cadence_key,
    targetHref: row.target_href,
    payloadTemplate: row.payload_template,
    enabled: Boolean(row.enabled),
    lastRunAt: row.last_run_at ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listDeliveryAutomationRules(
  organizationId?: string | null,
): Promise<DeliveryAutomationRule[]> {
  const resolvedOrganizationId = await resolveOrganizationId(organizationId);
  const db = getDatabase();
  const rows = db
    .prepare(
      [
        "SELECT id, organization_id, label, event_key, channel, cadence_key, target_href, payload_template,",
        "enabled, last_run_at, created_at, updated_at",
        "FROM delivery_automation_rules",
        "WHERE organization_id = ?",
        "ORDER BY enabled DESC, label ASC",
      ].join(" "),
    )
    .all(resolvedOrganizationId) as Array<{
    id: string;
    organization_id: string;
    label: string;
    event_key: string;
    channel: DeliveryAutomationRule["channel"];
    cadence_key: DeliveryAutomationRule["cadenceKey"];
    target_href: string;
    payload_template: string;
    enabled: number;
    last_run_at: string | null;
    created_at: string;
    updated_at: string;
  }>;

  return rows.map(mapAutomationRow);
}

export async function upsertDeliveryAutomationRule(
  organizationId: string,
  input: {
    id?: string;
    label: string;
    eventKey: string;
    channel: DeliveryAutomationRule["channel"];
    cadenceKey: DeliveryAutomationRule["cadenceKey"];
    targetHref: string;
    payloadTemplate: string;
    enabled: boolean;
  },
) {
  const db = getDatabase();

  if (input.id) {
    db.prepare(
      [
        "UPDATE delivery_automation_rules",
        "SET label = ?, event_key = ?, channel = ?, cadence_key = ?, target_href = ?, payload_template = ?,",
        "enabled = ?, updated_at = datetime('now')",
        "WHERE id = ? AND organization_id = ?",
      ].join(" "),
    ).run(
      input.label,
      input.eventKey,
      input.channel,
      input.cadenceKey,
      input.targetHref,
      input.payloadTemplate,
      Number(input.enabled),
      input.id,
      organizationId,
    );
    return input.id;
  }

  const id = `arule_${randomUUID()}`;
  db.prepare(
    [
      "INSERT INTO delivery_automation_rules (",
      "  id, organization_id, label, event_key, channel, cadence_key, target_href, payload_template,",
      "  enabled, last_run_at, created_at, updated_at",
      ") VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, datetime('now'), datetime('now'))",
    ].join(" "),
  ).run(
    id,
    organizationId,
    input.label,
    input.eventKey,
    input.channel,
    input.cadenceKey,
    input.targetHref,
    input.payloadTemplate,
    Number(input.enabled),
  );

  return id;
}

export async function runDeliveryAutomationRules(organizationId: string) {
  const db = getDatabase();
  const rules = await listDeliveryAutomationRules(organizationId);
  const activeRules = rules.filter((rule) => rule.enabled);

  for (const rule of activeRules) {
    const kind =
      rule.eventKey === "assignment_pending"
        ? "assignment_reminder"
        : rule.eventKey === "delivery_digest"
          ? "digest"
          : "followup";

    await queueAnnouncementJob({
      organizationId,
      channel: rule.channel,
      kind,
      payloadSummary: `${rule.label} · ${rule.payloadTemplate}`,
    });

    db.prepare(
      [
        "UPDATE delivery_automation_rules",
        "SET last_run_at = datetime('now'), updated_at = datetime('now')",
        "WHERE id = ?",
      ].join(" "),
    ).run(rule.id);
  }

  return activeRules.length;
}

export async function listDeliveryWebhookEvents(
  organizationId?: string | null,
  limit = 20,
): Promise<DeliveryWebhookEvent[]> {
  const resolvedOrganizationId = await resolveOrganizationId(organizationId);
  const db = getDatabase();
  const rows = db
    .prepare(
      [
        "SELECT id, organization_id, delivery_channel_id, provider_key, event_type, status,",
        "external_reference, payload_json, received_at, processed_at",
        "FROM delivery_webhook_events",
        "WHERE organization_id = ?",
        "ORDER BY datetime(received_at) DESC",
        "LIMIT ?",
      ].join(" "),
    )
    .all(resolvedOrganizationId, limit) as Array<{
    id: string;
    organization_id: string;
    delivery_channel_id: string | null;
    provider_key: string;
    event_type: string;
    status: DeliveryWebhookEvent["status"];
    external_reference: string | null;
    payload_json: string;
    received_at: string;
    processed_at: string | null;
  }>;

  return rows.map((row) => ({
    id: row.id,
    organizationId: row.organization_id,
    deliveryChannelId: row.delivery_channel_id ?? undefined,
    providerKey: row.provider_key,
    eventType: row.event_type,
    status: row.status,
    externalReference: row.external_reference ?? undefined,
    payloadJson: row.payload_json,
    receivedAt: row.received_at,
    processedAt: row.processed_at ?? undefined,
  }));
}

export async function recordDeliveryWebhookEvent(options: {
  organizationId: string;
  providerKey: string;
  eventType: string;
  status: DeliveryWebhookEvent["status"];
  payloadJson: string;
  externalReference?: string | null;
}) {
  const db = getDatabase();
  const channel = await listDeliveryChannels(options.organizationId).then((channels) =>
    channels.find((item) => item.providerKey === options.providerKey),
  );

  db.prepare(
    [
      "INSERT INTO delivery_webhook_events (",
      "  id, organization_id, delivery_channel_id, provider_key, event_type, status, external_reference,",
      "  payload_json, received_at, processed_at",
      ") VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), ?)",
    ].join(" "),
  ).run(
    `dweb_${randomUUID()}`,
    options.organizationId,
    channel?.id ?? null,
    options.providerKey,
    options.eventType,
    options.status,
    options.externalReference ?? null,
    options.payloadJson,
    options.status === "processed" ? new Date().toISOString() : null,
  );

  if (options.externalReference) {
    db.prepare(
      [
        "UPDATE notification_jobs",
        "SET status = CASE WHEN ? = 'processed' THEN 'sent' ELSE status END,",
        "external_reference = COALESCE(external_reference, ?),",
        "processed_at = CASE WHEN ? = 'processed' THEN datetime('now') ELSE processed_at END",
        "WHERE external_reference = ? OR id = ?",
      ].join(" "),
    ).run(
      options.status,
      options.externalReference,
      options.status,
      options.externalReference,
      options.externalReference,
    );
  }
}

export async function retryFailedNotificationJobs(organizationId: string) {
  const db = getDatabase();
  const pending = db
    .prepare(
      [
        "SELECT COUNT(*) AS total",
        "FROM notification_jobs",
        "WHERE organization_id = ? AND status = 'failed'",
      ].join(" "),
    )
    .get(organizationId) as { total: number };

  db.prepare(
    [
      "UPDATE notification_jobs",
      "SET status = 'queued', next_retry_at = NULL, last_error = NULL",
      "WHERE organization_id = ? AND status = 'failed'",
    ].join(" "),
  ).run(organizationId);

  return pending.total;
}

export async function getOnboardingSnapshot(organizationId?: string | null) {
  const resolvedOrganizationId = await resolveOrganizationId(organizationId);
  const db = getDatabase();
  const run = db
    .prepare(
      [
        "SELECT id, organization_id, status, current_phase, completion_percent, started_at, completed_at, updated_at",
        "FROM onboarding_runs",
        "WHERE organization_id = ?",
        "ORDER BY datetime(updated_at) DESC",
        "LIMIT 1",
      ].join(" "),
    )
    .get(resolvedOrganizationId) as
    | {
        id: string;
        organization_id: string;
        status: OnboardingRun["status"];
        current_phase: string;
        completion_percent: number;
        started_at: string;
        completed_at: string | null;
        updated_at: string;
      }
    | undefined;

  const steps = run
    ? (db
        .prepare(
          [
            "SELECT id, onboarding_run_id, step_key, label, status, owner_label, completed_at, updated_at",
            "FROM onboarding_step_progress",
            "WHERE onboarding_run_id = ?",
            "ORDER BY rowid ASC",
          ].join(" "),
        )
        .all(run.id) as Array<{
          id: string;
          onboarding_run_id: string;
          step_key: string;
          label: string;
          status: OnboardingStepProgress["status"];
          owner_label: string;
          completed_at: string | null;
          updated_at: string;
        }>)
    : [];
  const imports = await listOnboardingImportBatches(resolvedOrganizationId, 8);

  return {
    run: run
      ? {
          id: run.id,
          organizationId: run.organization_id,
          status: run.status,
          currentPhase: run.current_phase,
          completionPercent: run.completion_percent,
          startedAt: run.started_at,
          completedAt: run.completed_at ?? undefined,
          updatedAt: run.updated_at,
        }
      : null,
    steps: steps.map((step) => ({
      id: step.id,
      onboardingRunId: step.onboarding_run_id,
      stepKey: step.step_key,
      label: step.label,
      status: step.status,
      ownerLabel: step.owner_label,
      completedAt: step.completed_at ?? undefined,
      updatedAt: step.updated_at,
    })),
    imports,
  };
}

async function refreshOnboardingProgress(organizationId: string) {
  const db = getDatabase();
  const run = db
    .prepare("SELECT id FROM onboarding_runs WHERE organization_id = ? ORDER BY datetime(updated_at) DESC LIMIT 1")
    .get(organizationId) as { id: string } | undefined;

  if (!run) {
    return;
  }

  const steps = db
    .prepare("SELECT id, status FROM onboarding_step_progress WHERE onboarding_run_id = ?")
    .all(run.id) as Array<{ id: string; status: OnboardingStepProgress["status"] }>;
  const completed = steps.filter((step) => step.status === "done").length;
  const percent = steps.length ? Math.round((completed / steps.length) * 100) : 0;
  const nextPhase = completed === steps.length ? "go-live" : percent >= 50 ? "activation" : "setup";

  db.prepare(
    [
      "UPDATE onboarding_runs",
      "SET status = ?, current_phase = ?, completion_percent = ?, completed_at = ?, updated_at = datetime('now')",
      "WHERE id = ?",
    ].join(" "),
  ).run(
    completed === steps.length ? "completed" : "active",
    nextPhase,
    percent,
    completed === steps.length ? new Date().toISOString() : null,
    run.id,
  );
}

export async function updateOnboardingStepStatus(options: {
  organizationId: string;
  stepId: string;
  status: OnboardingStepProgress["status"];
}) {
  const db = getDatabase();
  db.prepare(
    [
      "UPDATE onboarding_step_progress",
      "SET status = ?, completed_at = CASE WHEN ? = 'done' THEN datetime('now') ELSE NULL END, updated_at = datetime('now')",
      "WHERE id = ? AND onboarding_run_id IN (SELECT id FROM onboarding_runs WHERE organization_id = ?)",
    ].join(" "),
  ).run(options.status, options.status, options.stepId, options.organizationId);

  await refreshOnboardingProgress(options.organizationId);
}

export async function listOnboardingImportBatches(
  organizationId?: string | null,
  limit = 12,
): Promise<OnboardingImportBatch[]> {
  const resolvedOrganizationId = await resolveOrganizationId(organizationId);
  const db = getDatabase();
  const rows = db
    .prepare(
      [
        "SELECT id, organization_id, kind, status, source_summary, created_by_user_id, created_by_name,",
        "total_rows, imported_rows, failed_rows, notes, created_at, processed_at",
        "FROM onboarding_import_batches",
        "WHERE organization_id = ?",
        "ORDER BY datetime(created_at) DESC",
        "LIMIT ?",
      ].join(" "),
    )
    .all(resolvedOrganizationId, limit) as Array<{
    id: string;
    organization_id: string;
    kind: OnboardingImportBatch["kind"];
    status: OnboardingImportBatch["status"];
    source_summary: string;
    created_by_user_id: string | null;
    created_by_name: string;
    total_rows: number;
    imported_rows: number;
    failed_rows: number;
    notes: string;
    created_at: string;
    processed_at: string | null;
  }>;

  return rows.map((row) => ({
    id: row.id,
    organizationId: row.organization_id,
    kind: row.kind,
    status: row.status,
    sourceSummary: row.source_summary,
    createdByUserId: row.created_by_user_id ?? undefined,
    createdByName: row.created_by_name,
    totalRows: row.total_rows,
    importedRows: row.imported_rows,
    failedRows: row.failed_rows,
    notes: row.notes,
    createdAt: row.created_at,
    processedAt: row.processed_at ?? undefined,
  }));
}

export async function importMembersFromCsv(options: {
  organizationId: string;
  csvText: string;
  createdByUserId?: string | null;
  createdByName: string;
}) {
  const lines = options.csvText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const batchId = `import_${randomUUID()}`;
  const db = getDatabase();

  let importedRows = 0;
  let failedRows = 0;

  db.prepare(
    [
      "INSERT INTO onboarding_import_batches (",
      "  id, organization_id, kind, status, source_summary, created_by_user_id, created_by_name,",
      "  total_rows, imported_rows, failed_rows, notes, created_at, processed_at",
      ") VALUES (?, ?, 'members', 'queued', ?, ?, ?, ?, 0, 0, '', datetime('now'), NULL)",
    ].join(" "),
  ).run(
    batchId,
    options.organizationId,
    `CSV com ${lines.length} linha(s)`,
    options.createdByUserId ?? null,
    options.createdByName,
    lines.length,
  );

  const existingTeams = await listTeamOptions(options.organizationId);
  const teamMap = new Map(existingTeams.map((team) => [team.name.toLowerCase(), team]));

  for (const line of lines) {
    const [name, email, phone, teamName = "Geral", roleLabel = "Voluntário"] = line.split(",").map((part) => part.trim());

    if (!name || !email) {
      failedRows += 1;
      continue;
    }

    try {
      let team = teamMap.get(teamName.toLowerCase());

      if (!team) {
        await createTeam(
          {
            slug: normalizeSlug(teamName) || `team-${randomUUID().slice(0, 8)}`,
            name: teamName,
            mission: `Cobertura base para ${teamName}.`,
            lead: options.createdByName,
            targetCapacity: 6,
            minimumPerEvent: 2,
            onboardingTrack: "Ramp-up inicial",
            focusLabel: "Cobertura",
            requiredSkills: [],
          },
          options.organizationId,
        );

        const refreshed = await listTeamOptions(options.organizationId);
        for (const option of refreshed) {
          teamMap.set(option.name.toLowerCase(), option);
        }
        team = teamMap.get(teamName.toLowerCase());
      }

      if (!team) {
        failedRows += 1;
        continue;
      }

      await createMember(
        {
          name,
          email,
          phone: phone || "",
          roleLabel: roleLabel || "Voluntário",
          primaryTeamId: team.id,
          teamIds: [team.id],
          skills: [],
          status: "active",
          readiness: "shadow",
          availability: "available",
          assignmentsLast30Days: 0,
          confirmationRate: 100,
          lastServedLabel: "Ainda não serviu",
          nextAvailabilityLabel: "Disponível para onboarding",
          note: "Importado pelo onboarding.",
          trainingFocus: "Shadowing inicial",
        },
        options.organizationId,
      );
      importedRows += 1;
    } catch {
      failedRows += 1;
    }
  }

  db.prepare(
    [
      "UPDATE onboarding_import_batches",
      "SET status = ?, imported_rows = ?, failed_rows = ?, notes = ?, processed_at = datetime('now')",
      "WHERE id = ?",
    ].join(" "),
  ).run(
    failedRows > 0 ? "processed" : "processed",
    importedRows,
    failedRows,
    failedRows > 0 ? "Algumas linhas falharam na importação." : "Importação concluída.",
    batchId,
  );

  const onboarding = await getOnboardingSnapshot(options.organizationId);
  const importStep = onboarding.steps.find((step) => step.stepKey === "import_roster");
  if (importStep) {
    await updateOnboardingStepStatus({
      organizationId: options.organizationId,
      stepId: importStep.id,
      status: importedRows > 0 ? "done" : "doing",
    });
  }

  return { batchId, importedRows, failedRows, totalRows: lines.length };
}

export async function listPublicApiClients(
  organizationId?: string | null,
): Promise<PublicApiClient[]> {
  const resolvedOrganizationId = await resolveOrganizationId(organizationId);
  const db = getDatabase();
  const rows = db
    .prepare(
      [
        "SELECT id, organization_id, label, token_preview, scopes_csv, status, last_used_at,",
        "created_by_user_id, created_by_name, created_at",
        "FROM public_api_clients",
        "WHERE organization_id = ?",
        "ORDER BY datetime(created_at) DESC",
      ].join(" "),
    )
    .all(resolvedOrganizationId) as Array<{
    id: string;
    organization_id: string;
    label: string;
    token_preview: string;
    scopes_csv: string;
    status: PublicApiClient["status"];
    last_used_at: string | null;
    created_by_user_id: string | null;
    created_by_name: string;
    created_at: string;
  }>;

  return rows.map((row) => ({
    id: row.id,
    organizationId: row.organization_id,
    label: row.label,
    tokenPreview: row.token_preview,
    scopesCsv: row.scopes_csv,
    status: row.status,
    lastUsedAt: row.last_used_at ?? undefined,
    createdByUserId: row.created_by_user_id ?? undefined,
    createdByName: row.created_by_name,
    createdAt: row.created_at,
  }));
}

export async function createPublicApiClient(options: {
  organizationId: string;
  label: string;
  scopesCsv: string;
  createdByUserId?: string | null;
  createdByName: string;
}) {
  const db = getDatabase();
  const rawToken = makeSecret("api");
  const id = `api_${randomUUID()}`;

  db.prepare(
    [
      "INSERT INTO public_api_clients (",
      "  id, organization_id, label, token_hash, token_preview, scopes_csv, status, last_used_at,",
      "  created_by_user_id, created_by_name, created_at",
      ") VALUES (?, ?, ?, ?, ?, ?, 'active', NULL, ?, ?, datetime('now'))",
    ].join(" "),
  ).run(
    id,
    options.organizationId,
    options.label,
    hashOpaqueToken(rawToken),
    previewSecret(rawToken),
    options.scopesCsv,
    options.createdByUserId ?? null,
    options.createdByName,
  );

  return {
    clientId: id,
    rawToken,
    tokenPreview: previewSecret(rawToken),
  };
}

export async function revokePublicApiClient(clientId: string, organizationId: string) {
  const db = getDatabase();
  db.prepare(
    [
      "UPDATE public_api_clients",
      "SET status = 'revoked'",
      "WHERE id = ? AND organization_id = ?",
    ].join(" "),
  ).run(clientId, organizationId);
}

export async function authenticatePublicApiClient(rawToken: string) {
  const db = getDatabase();
  const row = db
    .prepare(
      [
        "SELECT id, organization_id, scopes_csv, status",
        "FROM public_api_clients",
        "WHERE token_hash = ?",
        "LIMIT 1",
      ].join(" "),
    )
    .get(hashOpaqueToken(rawToken)) as
    | {
        id: string;
        organization_id: string;
        scopes_csv: string;
        status: PublicApiClient["status"];
      }
    | undefined;

  if (!row || row.status !== "active") {
    return null;
  }

  db.prepare(
    [
      "UPDATE public_api_clients",
      "SET last_used_at = datetime('now')",
      "WHERE id = ?",
    ].join(" "),
  ).run(row.id);

  return {
    clientId: row.id,
    organizationId: row.organization_id,
    scopes: parseCsvList(row.scopes_csv),
  };
}

export async function listTenantWebhookSubscriptions(
  organizationId?: string | null,
): Promise<TenantWebhookSubscription[]> {
  const resolvedOrganizationId = await resolveOrganizationId(organizationId);
  const db = getDatabase();
  const rows = db
    .prepare(
      [
        "SELECT id, organization_id, label, target_url, secret_preview, event_keys_csv, status,",
        "last_delivered_at, created_at, updated_at",
        "FROM tenant_webhook_subscriptions",
        "WHERE organization_id = ?",
        "ORDER BY datetime(created_at) DESC",
      ].join(" "),
    )
    .all(resolvedOrganizationId) as Array<{
    id: string;
    organization_id: string;
    label: string;
    target_url: string;
    secret_preview: string;
    event_keys_csv: string;
    status: TenantWebhookSubscription["status"];
    last_delivered_at: string | null;
    created_at: string;
    updated_at: string;
  }>;

  return rows.map((row) => ({
    id: row.id,
    organizationId: row.organization_id,
    label: row.label,
    targetUrl: row.target_url,
    secretPreview: row.secret_preview,
    eventKeysCsv: row.event_keys_csv,
    status: row.status,
    lastDeliveredAt: row.last_delivered_at ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}

export async function createTenantWebhookSubscription(options: {
  organizationId: string;
  label: string;
  targetUrl: string;
  eventKeysCsv: string;
}) {
  const db = getDatabase();
  const rawSecret = makeSecret("whsec");
  const id = `whsub_${randomUUID()}`;

  db.prepare(
    [
      "INSERT INTO tenant_webhook_subscriptions (",
      "  id, organization_id, label, target_url, secret_hash, secret_preview, event_keys_csv, status,",
      "  last_delivered_at, created_at, updated_at",
      ") VALUES (?, ?, ?, ?, ?, ?, ?, 'active', NULL, datetime('now'), datetime('now'))",
    ].join(" "),
  ).run(
    id,
    options.organizationId,
    options.label,
    options.targetUrl,
    hashOpaqueToken(rawSecret),
    previewSecret(rawSecret),
    options.eventKeysCsv,
  );

  return {
    subscriptionId: id,
    rawSecret,
  };
}

export async function updateTenantWebhookSubscriptionStatus(
  subscriptionId: string,
  organizationId: string,
  status: TenantWebhookSubscription["status"],
) {
  const db = getDatabase();
  db.prepare(
    [
      "UPDATE tenant_webhook_subscriptions",
      "SET status = ?, updated_at = datetime('now')",
      "WHERE id = ? AND organization_id = ?",
    ].join(" "),
  ).run(status, subscriptionId, organizationId);
}

export async function emitTenantWebhookEvent(options: {
  organizationId: string;
  eventKey: string;
  summary: string;
}) {
  const db = getDatabase();
  const subscriptions = await listTenantWebhookSubscriptions(options.organizationId);
  const active = subscriptions.filter(
    (subscription) =>
      subscription.status === "active" &&
      parseCsvList(subscription.eventKeysCsv).includes(options.eventKey),
  );

  for (const subscription of active) {
    db.prepare(
      [
        "UPDATE tenant_webhook_subscriptions",
        "SET last_delivered_at = datetime('now'), updated_at = datetime('now')",
        "WHERE id = ?",
      ].join(" "),
    ).run(subscription.id);

    db.prepare(
      [
        "INSERT INTO outbound_webhook_deliveries (",
        "  id, organization_id, subscription_id, event_key, target_url, status, response_summary, created_at",
        ") VALUES (?, ?, ?, ?, ?, 'sandbox', ?, datetime('now'))",
      ].join(" "),
    ).run(
      `whout_${randomUUID()}`,
      options.organizationId,
      subscription.id,
      options.eventKey,
      subscription.targetUrl,
      `${options.eventKey} emitido em modo sandbox.`,
    );

    await recordObservabilitySignal({
      organizationId: options.organizationId,
      level: "info",
      source: "tenant-webhook",
      summary: `${options.eventKey} emitido para ${subscription.label}.`,
      metadata: {
        targetUrl: subscription.targetUrl,
        summary: options.summary,
      },
    });
  }

  return active.length;
}

export async function listCalendarIntegrations(
  organizationId?: string | null,
): Promise<CalendarIntegration[]> {
  const resolvedOrganizationId = await resolveOrganizationId(organizationId);
  const db = getDatabase();
  const rows = db
    .prepare(
      [
        "SELECT id, organization_id, label, provider_key, feed_token, status, last_synced_at, created_at, updated_at",
        "FROM calendar_integrations",
        "WHERE organization_id = ?",
        "ORDER BY datetime(created_at) DESC",
      ].join(" "),
    )
    .all(resolvedOrganizationId) as Array<{
    id: string;
    organization_id: string;
    label: string;
    provider_key: CalendarIntegration["providerKey"];
    feed_token: string;
    status: CalendarIntegration["status"];
    last_synced_at: string | null;
    created_at: string;
    updated_at: string;
  }>;

  return rows.map((row) => ({
    id: row.id,
    organizationId: row.organization_id,
    label: row.label,
    providerKey: row.provider_key,
    feedToken: row.feed_token,
    status: row.status,
    lastSyncedAt: row.last_synced_at ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}

export async function touchCalendarIntegration(feedToken: string) {
  const db = getDatabase();
  db.prepare(
    [
      "UPDATE calendar_integrations",
      "SET last_synced_at = datetime('now'), updated_at = datetime('now')",
      "WHERE feed_token = ? AND status = 'active'",
    ].join(" "),
  ).run(feedToken);
}

export async function findCalendarIntegrationByFeedToken(feedToken: string) {
  const db = getDatabase();
  const row = db
    .prepare(
      [
        "SELECT id, organization_id, label, provider_key, feed_token, status, last_synced_at, created_at, updated_at",
        "FROM calendar_integrations",
        "WHERE feed_token = ?",
        "LIMIT 1",
      ].join(" "),
    )
    .get(feedToken) as
    | {
        id: string;
        organization_id: string;
        label: string;
        provider_key: CalendarIntegration["providerKey"];
        feed_token: string;
        status: CalendarIntegration["status"];
        last_synced_at: string | null;
        created_at: string;
        updated_at: string;
      }
    | undefined;

  return row
    ? {
        id: row.id,
        organizationId: row.organization_id,
        label: row.label,
        providerKey: row.provider_key,
        feedToken: row.feed_token,
        status: row.status,
        lastSyncedAt: row.last_synced_at ?? undefined,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      }
    : null;
}

export async function listBiExportSnapshots(
  organizationId?: string | null,
): Promise<BiExportSnapshot[]> {
  const resolvedOrganizationId = await resolveOrganizationId(organizationId);
  const db = getDatabase();
  const rows = db
    .prepare(
      [
        "SELECT id, organization_id, requested_by_user_id, requested_by_name, kind, status, file_name,",
        "created_at, completed_at",
        "FROM bi_export_snapshots",
        "WHERE organization_id = ?",
        "ORDER BY datetime(created_at) DESC",
      ].join(" "),
    )
    .all(resolvedOrganizationId) as Array<{
    id: string;
    organization_id: string;
    requested_by_user_id: string | null;
    requested_by_name: string;
    kind: BiExportSnapshot["kind"];
    status: BiExportSnapshot["status"];
    file_name: string | null;
    created_at: string;
    completed_at: string | null;
  }>;

  return rows.map((row) => ({
    id: row.id,
    organizationId: row.organization_id,
    requestedByUserId: row.requested_by_user_id ?? undefined,
    requestedByName: row.requested_by_name,
    kind: row.kind,
    status: row.status,
    fileName: row.file_name ?? undefined,
    createdAt: row.created_at,
    completedAt: row.completed_at ?? undefined,
  }));
}

export async function createBiExportSnapshot(options: {
  organizationId: string;
  requestedByUserId?: string | null;
  requestedByName: string;
  kind: BiExportSnapshot["kind"];
}) {
  const db = getDatabase();
  const id = `biex_${randomUUID()}`;
  const organization = await getOrganizationSummary(options.organizationId);
  const fileName = `${organization.slug}-${options.kind}-${id.replace(/^biex_/, "")}.csv`;

  db.prepare(
    [
      "INSERT INTO bi_export_snapshots (",
      "  id, organization_id, requested_by_user_id, requested_by_name, kind, status, file_name, created_at, completed_at",
      ") VALUES (?, ?, ?, ?, ?, 'completed', ?, datetime('now'), datetime('now'))",
    ].join(" "),
  ).run(
    id,
    options.organizationId,
    options.requestedByUserId ?? null,
    options.requestedByName,
    options.kind,
    fileName,
  );

  return { snapshotId: id, fileName };
}

export async function listObservabilitySignals(
  organizationId?: string | null,
  limit = 20,
): Promise<ObservabilitySignal[]> {
  const db = getDatabase();
  const rows = organizationId
    ? (db
        .prepare(
          [
            "SELECT id, organization_id, level, source, summary, metadata_json, created_at",
            "FROM observability_signals",
            "WHERE organization_id = ?",
            "ORDER BY datetime(created_at) DESC",
            "LIMIT ?",
          ].join(" "),
        )
        .all(organizationId, limit) as Array<{
          id: string;
          organization_id: string | null;
          level: ObservabilitySignal["level"];
          source: string;
          summary: string;
          metadata_json: string;
          created_at: string;
        }>)
    : (db
        .prepare(
          [
            "SELECT id, organization_id, level, source, summary, metadata_json, created_at",
            "FROM observability_signals",
            "ORDER BY datetime(created_at) DESC",
            "LIMIT ?",
          ].join(" "),
        )
        .all(limit) as Array<{
          id: string;
          organization_id: string | null;
          level: ObservabilitySignal["level"];
          source: string;
          summary: string;
          metadata_json: string;
          created_at: string;
        }>);

  return rows.map((row) => ({
    id: row.id,
    organizationId: row.organization_id ?? undefined,
    level: row.level,
    source: row.source,
    summary: row.summary,
    metadataJson: row.metadata_json,
    createdAt: row.created_at,
  }));
}

export async function recordObservabilitySignal(options: {
  organizationId?: string | null;
  level: ObservabilitySignal["level"];
  source: string;
  summary: string;
  metadata?: Record<string, unknown>;
}) {
  const db = getDatabase();
  db.prepare(
    [
      "INSERT INTO observability_signals (",
      "  id, organization_id, level, source, summary, metadata_json, created_at",
      ") VALUES (?, ?, ?, ?, ?, ?, datetime('now'))",
    ].join(" "),
  ).run(
    `obs_${randomUUID()}`,
    options.organizationId ?? null,
    options.level,
    options.source,
    options.summary,
    JSON.stringify(options.metadata ?? {}),
  );
}

export async function getTenantQuota(organizationId: string): Promise<TenantQuota> {
  const db = getDatabase();
  const row = db
    .prepare(
      [
        "SELECT organization_id, max_members, max_events_per_month, max_api_clients, max_webhooks, max_storage_mb, updated_at",
        "FROM tenant_quotas",
        "WHERE organization_id = ?",
      ].join(" "),
    )
    .get(organizationId) as {
    organization_id: string;
    max_members: number;
    max_events_per_month: number;
    max_api_clients: number;
    max_webhooks: number;
    max_storage_mb: number;
    updated_at: string;
  };

  return {
    organizationId: row.organization_id,
    maxMembers: row.max_members,
    maxEventsPerMonth: row.max_events_per_month,
    maxApiClients: row.max_api_clients,
    maxWebhooks: row.max_webhooks,
    maxStorageMb: row.max_storage_mb,
    updatedAt: row.updated_at,
  };
}

export async function updateTenantQuota(
  organizationId: string,
  input: Omit<TenantQuota, "organizationId" | "updatedAt">,
) {
  const db = getDatabase();
  db.prepare(
    [
      "UPDATE tenant_quotas",
      "SET max_members = ?, max_events_per_month = ?, max_api_clients = ?, max_webhooks = ?, max_storage_mb = ?, updated_at = datetime('now')",
      "WHERE organization_id = ?",
    ].join(" "),
  ).run(
    input.maxMembers,
    input.maxEventsPerMonth,
    input.maxApiClients,
    input.maxWebhooks,
    input.maxStorageMb,
    organizationId,
  );
}

export async function getBillingProfile(organizationId: string): Promise<BillingProfile> {
  const db = getDatabase();
  const row = db
    .prepare(
      [
        "SELECT organization_id, plan_key, status, trial_ends_at, renewal_at, seats_included, price_label, updated_at",
        "FROM billing_profiles",
        "WHERE organization_id = ?",
      ].join(" "),
    )
    .get(organizationId) as {
    organization_id: string;
    plan_key: string;
    status: BillingProfile["status"];
    trial_ends_at: string | null;
    renewal_at: string | null;
    seats_included: number;
    price_label: string;
    updated_at: string;
  };

  return {
    organizationId: row.organization_id,
    planKey: row.plan_key,
    status: row.status,
    trialEndsAt: row.trial_ends_at ?? undefined,
    renewalAt: row.renewal_at ?? undefined,
    seatsIncluded: row.seats_included,
    priceLabel: row.price_label,
    updatedAt: row.updated_at,
  };
}

export async function updateBillingProfile(
  organizationId: string,
  input: Omit<BillingProfile, "organizationId" | "updatedAt">,
) {
  const db = getDatabase();
  db.prepare(
    [
      "UPDATE billing_profiles",
      "SET plan_key = ?, status = ?, trial_ends_at = ?, renewal_at = ?, seats_included = ?, price_label = ?, updated_at = datetime('now')",
      "WHERE organization_id = ?",
    ].join(" "),
  ).run(
    input.planKey,
    input.status,
    input.trialEndsAt ?? null,
    input.renewalAt ?? null,
    input.seatsIncluded,
    input.priceLabel,
    organizationId,
  );
}

export async function listIncidentRecords(
  organizationId?: string | null,
  limit = 12,
): Promise<IncidentRecord[]> {
  const db = getDatabase();
  const rows = organizationId
    ? (db
        .prepare(
          [
            "SELECT id, organization_id, severity, title, status, owner_name, summary, started_at, resolved_at, created_at, updated_at",
            "FROM incident_records",
            "WHERE organization_id = ? OR organization_id IS NULL",
            "ORDER BY datetime(updated_at) DESC",
            "LIMIT ?",
          ].join(" "),
        )
        .all(organizationId, limit) as Array<{
          id: string;
          organization_id: string | null;
          severity: IncidentRecord["severity"];
          title: string;
          status: IncidentRecord["status"];
          owner_name: string;
          summary: string;
          started_at: string;
          resolved_at: string | null;
          created_at: string;
          updated_at: string;
        }>)
    : (db
        .prepare(
          [
            "SELECT id, organization_id, severity, title, status, owner_name, summary, started_at, resolved_at, created_at, updated_at",
            "FROM incident_records",
            "ORDER BY datetime(updated_at) DESC",
            "LIMIT ?",
          ].join(" "),
        )
        .all(limit) as Array<{
          id: string;
          organization_id: string | null;
          severity: IncidentRecord["severity"];
          title: string;
          status: IncidentRecord["status"];
          owner_name: string;
          summary: string;
          started_at: string;
          resolved_at: string | null;
          created_at: string;
          updated_at: string;
        }>);

  return rows.map((row) => ({
    id: row.id,
    organizationId: row.organization_id ?? undefined,
    severity: row.severity,
    title: row.title,
    status: row.status,
    ownerName: row.owner_name,
    summary: row.summary,
    startedAt: row.started_at,
    resolvedAt: row.resolved_at ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}

export async function createIncidentRecord(options: {
  organizationId?: string | null;
  severity: IncidentRecord["severity"];
  title: string;
  ownerName: string;
  summary: string;
}) {
  const db = getDatabase();
  db.prepare(
    [
      "INSERT INTO incident_records (",
      "  id, organization_id, severity, title, status, owner_name, summary, started_at, resolved_at, created_at, updated_at",
      ") VALUES (?, ?, ?, ?, 'open', ?, ?, datetime('now'), NULL, datetime('now'), datetime('now'))",
    ].join(" "),
  ).run(
    `incident_${randomUUID()}`,
    options.organizationId ?? null,
    options.severity,
    options.title,
    options.ownerName,
    options.summary,
  );
}

export async function updateIncidentStatus(
  incidentId: string,
  status: IncidentRecord["status"],
) {
  const db = getDatabase();
  db.prepare(
    [
      "UPDATE incident_records",
      "SET status = ?, resolved_at = CASE WHEN ? = 'resolved' THEN datetime('now') ELSE resolved_at END, updated_at = datetime('now')",
      "WHERE id = ?",
    ].join(" "),
  ).run(status, status, incidentId);
}

export async function listFeatureFlags(
  organizationId?: string | null,
): Promise<FeatureFlag[]> {
  const db = getDatabase();
  const rows = organizationId
    ? (db
        .prepare(
          [
            "SELECT id, organization_id, key, label, scope, enabled, created_at, updated_at",
            "FROM feature_flags",
            "WHERE organization_id = ? OR organization_id IS NULL",
            "ORDER BY scope ASC, key ASC",
          ].join(" "),
        )
        .all(organizationId) as Array<{
          id: string;
          organization_id: string | null;
          key: string;
          label: string;
          scope: FeatureFlag["scope"];
          enabled: number;
          created_at: string;
          updated_at: string;
        }>)
    : (db
        .prepare(
          [
            "SELECT id, organization_id, key, label, scope, enabled, created_at, updated_at",
            "FROM feature_flags",
            "ORDER BY scope ASC, key ASC",
          ].join(" "),
        )
        .all() as Array<{
          id: string;
          organization_id: string | null;
          key: string;
          label: string;
          scope: FeatureFlag["scope"];
          enabled: number;
          created_at: string;
          updated_at: string;
        }>);

  return rows.map((row) => ({
    id: row.id,
    organizationId: row.organization_id ?? undefined,
    key: row.key,
    label: row.label,
    scope: row.scope,
    enabled: Boolean(row.enabled),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}

export async function toggleFeatureFlag(flagId: string, enabled: boolean) {
  const db = getDatabase();
  db.prepare(
    [
      "UPDATE feature_flags",
      "SET enabled = ?, updated_at = datetime('now')",
      "WHERE id = ?",
    ].join(" "),
  ).run(Number(enabled), flagId);
}

export async function listReleaseControls(): Promise<ReleaseControl[]> {
  const db = getDatabase();
  const rows = db
    .prepare(
      [
        "SELECT id, channel_key, version_label, status, notes, created_at, updated_at",
        "FROM release_controls",
        "ORDER BY channel_key ASC",
      ].join(" "),
    )
    .all() as Array<{
    id: string;
    channel_key: string;
    version_label: string;
    status: ReleaseControl["status"];
    notes: string;
    created_at: string;
    updated_at: string;
  }>;

  return rows.map((row) => ({
    id: row.id,
    channelKey: row.channel_key,
    versionLabel: row.version_label,
    status: row.status,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}

export async function updateReleaseControl(options: {
  releaseId: string;
  versionLabel: string;
  status: ReleaseControl["status"];
  notes: string;
}) {
  const db = getDatabase();
  db.prepare(
    [
      "UPDATE release_controls",
      "SET version_label = ?, status = ?, notes = ?, updated_at = datetime('now')",
      "WHERE id = ?",
    ].join(" "),
  ).run(options.versionLabel, options.status, options.notes, options.releaseId);
}

export async function getPublicApiSnapshot(organizationId: string) {
  const organization = await getOrganizationSummary(organizationId);
  const operational = await listOperationalData(organizationId);
  const people = await listPeopleData(organizationId);

  return {
    organization,
    events: operational.events,
    members: people.members,
    teams: people.teams,
  };
}
