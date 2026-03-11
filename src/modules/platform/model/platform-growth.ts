export interface DeliveryAutomationRule {
  id: string;
  organizationId: string;
  label: string;
  eventKey: string;
  channel: "email" | "whatsapp" | "internal";
  cadenceKey: "hourly" | "daily" | "weekly";
  targetHref: string;
  payloadTemplate: string;
  enabled: boolean;
  lastRunAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DeliveryWebhookEvent {
  id: string;
  organizationId: string;
  deliveryChannelId?: string;
  providerKey: string;
  eventType: string;
  status: "received" | "processed" | "ignored";
  externalReference?: string;
  payloadJson: string;
  receivedAt: string;
  processedAt?: string;
}

export interface OnboardingRun {
  id: string;
  organizationId: string;
  status: "draft" | "active" | "completed";
  currentPhase: string;
  completionPercent: number;
  startedAt: string;
  completedAt?: string;
  updatedAt: string;
}

export interface OnboardingStepProgress {
  id: string;
  onboardingRunId: string;
  stepKey: string;
  label: string;
  status: "todo" | "doing" | "done";
  ownerLabel: string;
  completedAt?: string;
  updatedAt: string;
}

export interface OnboardingImportBatch {
  id: string;
  organizationId: string;
  kind: "members" | "teams";
  status: "queued" | "processed" | "failed";
  sourceSummary: string;
  createdByUserId?: string;
  createdByName: string;
  totalRows: number;
  importedRows: number;
  failedRows: number;
  notes: string;
  createdAt: string;
  processedAt?: string;
}

export interface PublicApiClient {
  id: string;
  organizationId: string;
  label: string;
  tokenPreview: string;
  scopesCsv: string;
  status: "active" | "revoked";
  lastUsedAt?: string;
  createdByUserId?: string;
  createdByName: string;
  createdAt: string;
}

export interface TenantWebhookSubscription {
  id: string;
  organizationId: string;
  label: string;
  targetUrl: string;
  secretPreview: string;
  eventKeysCsv: string;
  status: "active" | "paused";
  lastDeliveredAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CalendarIntegration {
  id: string;
  organizationId: string;
  label: string;
  providerKey: "ics" | "google" | "outlook";
  feedToken: string;
  status: "active" | "paused";
  lastSyncedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BiExportSnapshot {
  id: string;
  organizationId: string;
  requestedByUserId?: string;
  requestedByName: string;
  kind: "ops" | "adoption" | "delivery";
  status: "queued" | "completed";
  fileName?: string;
  createdAt: string;
  completedAt?: string;
}

export interface ObservabilitySignal {
  id: string;
  organizationId?: string;
  level: "info" | "warning" | "error";
  source: string;
  summary: string;
  metadataJson: string;
  createdAt: string;
}

export interface TenantQuota {
  organizationId: string;
  maxMembers: number;
  maxEventsPerMonth: number;
  maxApiClients: number;
  maxWebhooks: number;
  maxStorageMb: number;
  updatedAt: string;
}

export interface BillingProfile {
  organizationId: string;
  planKey: string;
  status: "trial" | "active" | "past_due";
  trialEndsAt?: string;
  renewalAt?: string;
  seatsIncluded: number;
  priceLabel: string;
  updatedAt: string;
}

export interface IncidentRecord {
  id: string;
  organizationId?: string;
  severity: "sev1" | "sev2" | "sev3";
  title: string;
  status: "open" | "mitigated" | "resolved";
  ownerName: string;
  summary: string;
  startedAt: string;
  resolvedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface FeatureFlag {
  id: string;
  organizationId?: string;
  key: string;
  label: string;
  scope: "platform" | "tenant";
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ReleaseControl {
  id: string;
  channelKey: string;
  versionLabel: string;
  status: "draft" | "active" | "rollback";
  notes: string;
  createdAt: string;
  updatedAt: string;
}
