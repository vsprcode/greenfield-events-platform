import type { UserRole } from "@/modules/auth/model/user-role";

export interface OrganizationBranding {
  appName: string;
  shortName: string;
  logoMark: string;
  logoMarkDark: string;
  logoHorizontalMark: string;
  logoHorizontalMarkDark: string;
  faviconMark: string;
  coverImage: string;
  heroTitle: string;
  heroSubtitle: string;
  welcomeMessage: string;
  publicBlurb: string;
  metadataTitle: string;
  metadataDescription: string;
  announcementFooter: string;
  exportPrefix: string;
  presetKey: string;
  accentColor: string;
  accentStrongColor: string;
  backgroundColor: string;
  backgroundSoftColor: string;
  surfaceColor: string;
  surfaceStrongColor: string;
  foregroundColor: string;
  foregroundSoftColor: string;
}

export interface OrganizationSettings {
  teamLabel: string;
  teamLabelPlural: string;
  memberLabel: string;
  memberLabelPlural: string;
  eventLabel: string;
  eventLabelPlural: string;
  scheduleLabel: string;
  serviceLabel: string;
  primaryUseCase: string;
  supportEmail: string;
  defaultVenue: string;
  primaryDomain: string;
  domainAliases: string;
  starterPack: string;
  enableAutomation: boolean;
  enableNotifications: boolean;
  enableTrainingTracks: boolean;
  enableExports: boolean;
}

export interface OrganizationSummary {
  id: string;
  slug: string;
  name: string;
  segment: string;
  regionLabel: string;
  defaultTimezone: string;
  branding: OrganizationBranding;
  settings: OrganizationSettings;
}

export interface OrganizationMembership {
  id: string;
  organizationId: string;
  organizationSlug: string;
  organizationName: string;
  appName: string;
  shortName: string;
  role: UserRole;
  isDefault: boolean;
}

export interface BrandingRevision {
  id: string;
  organizationId: string;
  actorUserId?: string;
  actorName: string;
  summary: string;
  createdAt: string;
}

export interface OrganizationDomain {
  id: string;
  organizationId: string;
  host: string;
  role: "primary" | "alias" | "landing";
  verificationMethod: "cname" | "txt" | "manual";
  verificationValue: string;
  status: "pending" | "verified" | "live";
  sslStatus: "not_requested" | "pending" | "active" | "failed";
  verifiedAt?: string;
  lastCheckedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DeliveryChannelConfig {
  id: string;
  organizationId: string;
  channel: "email" | "whatsapp" | "internal";
  providerKey: string;
  fromName: string;
  fromAddress: string;
  webhookUrl: string;
  status: "draft" | "ready" | "live" | "error";
  notes: string;
  lastTestedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DeliveryAttempt {
  id: string;
  notificationJobId: string;
  organizationId: string;
  channel: "email" | "whatsapp" | "internal";
  providerKey: string;
  status: "sent" | "failed" | "sandbox";
  requestSummary: string;
  responseSummary: string;
  externalReference?: string;
  createdAt: string;
  processedAt?: string;
}

export interface RolloutEvent {
  id: string;
  organizationId: string;
  actorUserId?: string;
  actorName: string;
  eventKey: string;
  summary: string;
  metadataJson: string;
  createdAt: string;
}

export interface BackupSnapshot {
  id: string;
  requestedByUserId: string;
  requestedByName: string;
  environment: string;
  fileName: string;
  filePath: string;
  sizeBytes: number;
  status: "completed" | "failed";
  createdAt: string;
}

export interface EventTemplate {
  id: string;
  organizationId: string;
  slug: string;
  name: string;
  eventType: string;
  titlePattern: string;
  defaultLocation: string;
  operationFocus: string;
  notes: string;
  defaultDurationMinutes: number;
  teamRequirements: Array<{
    id: string;
    teamId: string;
    teamName: string;
    requiredCount: number;
    instructions: string;
  }>;
}

export interface RecurringServicePattern {
  id: string;
  organizationId: string;
  name: string;
  weekday: number;
  startTime: string;
  durationMinutes: number;
  location: string;
  eventType: string;
  templateId?: string;
  templateName?: string;
  active: boolean;
}

export interface VolunteerTrack {
  id: string;
  organizationId: string;
  teamId?: string;
  teamName?: string;
  name: string;
  stageLabel: string;
  description: string;
  targetDays: number;
  shadowEventsRequired: number;
}

export interface NotificationJob {
  id: string;
  organizationId: string;
  organizationName: string;
  eventId?: string;
  eventTitle?: string;
  assignmentId?: string;
  membershipId?: string;
  channel: "email" | "whatsapp" | "internal";
  kind: "assignment_reminder" | "digest" | "followup" | "announcement";
  status: "queued" | "sent" | "failed" | "cancelled";
  scheduledFor: string;
  processedAt?: string;
  payloadSummary: string;
  createdAt: string;
}

export interface ExportJob {
  id: string;
  organizationId?: string;
  organizationName?: string;
  requestedByUserId: string;
  requestedByName: string;
  kind: "roster" | "event_ops" | "insights" | "audit";
  status: "queued" | "completed" | "failed";
  fileName?: string;
  payloadSummary: string;
  createdAt: string;
  completedAt?: string;
}
