export interface ExternalServiceProfile {
  id: string;
  organizationId: string;
  serviceType:
    | "database"
    | "storage"
    | "queue"
    | "deploy"
    | "observability"
    | "auth"
    | "email"
    | "whatsapp";
  providerKey: string;
  label: string;
  mode: "local" | "managed" | "hybrid";
  status: "draft" | "ready" | "live" | "error";
  endpoint: string;
  configurationJson: string;
  lastValidatedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DeploymentRun {
  id: string;
  organizationId: string;
  environmentKey: "staging" | "production";
  targetLabel: string;
  versionLabel: string;
  status: "planned" | "running" | "succeeded" | "rollback";
  notes: string;
  triggeredByName: string;
  createdAt: string;
  deployedAt?: string;
}

export interface SecurityGuardrail {
  organizationId: string;
  allowMagicLinks: boolean;
  requireMfaForAdmins: boolean;
  requireMfaForPlatform: boolean;
  webhookSigningRequired: boolean;
  strictDomainAllowlist: boolean;
  sessionAbsoluteMinutes: number;
  sessionIdleMinutes: number;
  domainAllowlistCsv: string;
  updatedAt: string;
}

export interface AccessEvent {
  id: string;
  organizationId: string;
  actorEmail: string;
  eventType:
    | "password_sign_in"
    | "organization_switch"
    | "invite_accepted"
    | "password_reset"
    | "magic_link";
  riskLevel: "low" | "medium" | "high";
  ipAddress: string;
  userAgent: string;
  summary: string;
  createdAt: string;
}

export interface CommercialLifecycle {
  organizationId: string;
  lifecycleStage: "lead" | "trial" | "implementation" | "live" | "expansion" | "risk";
  trialEndsAt?: string;
  goLiveTargetAt?: string;
  goLiveAt?: string;
  csmOwnerName: string;
  billingStatus: "trial" | "active" | "past_due";
  planTier: string;
  contractStatus: "draft" | "signed" | "renewal_due";
  healthScore: number;
  updatedAt: string;
}

export interface OutboundWebhookDelivery {
  id: string;
  organizationId: string;
  subscriptionId?: string;
  eventKey: string;
  targetUrl: string;
  status: "sent" | "failed" | "sandbox";
  responseSummary: string;
  createdAt: string;
}

export interface SupportPlaybook {
  id: string;
  organizationId?: string;
  title: string;
  areaKey: "delivery" | "security" | "go_live" | "mobile" | "billing";
  severity: "low" | "medium" | "high";
  checklistText: string;
  ownerName: string;
  status: "draft" | "active";
  updatedAt: string;
}

export interface SupportCase {
  id: string;
  organizationId?: string;
  title: string;
  channel: "email" | "whatsapp" | "internal";
  priority: "p1" | "p2" | "p3";
  status: "open" | "monitoring" | "closed";
  ownerName: string;
  summary: string;
  createdAt: string;
  updatedAt: string;
}

export interface QuotaUsageSnapshot {
  members: number;
  eventsThisMonth: number;
  apiClients: number;
  webhooks: number;
  storageBytes: number;
}

export interface InboxItem {
  id: string;
  kind: "event" | "job" | "incident" | "support" | "member";
  title: string;
  subtitle: string;
  href: string;
  tone: "default" | "warning" | "critical";
}
