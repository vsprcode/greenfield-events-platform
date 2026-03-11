export type EventStatus = "draft" | "scheduled" | "published" | "completed";

export type ConfirmationStatus = "pending" | "confirmed" | "declined";

export type EventAssetKind = "link" | "document" | "lyric" | "reference";

export type EventAssetAudience = "all" | "leaders" | "team";

export interface Event {
  id: string;
  slug: string;
  eventTemplateId?: string;
  recurringPatternId?: string;
  title: string;
  eventType: string;
  status: EventStatus;
  startsAt: string;
  endsAt: string;
  location: string;
  notes: string;
  operationFocus: string;
}

export interface EventRequirement {
  id: string;
  eventId: string;
  teamId: string;
  requiredCount: number;
  instructions: string;
}

export interface Assignment {
  id: string;
  eventId: string;
  teamId: string;
  memberId: string;
  roleLabel: string;
  notes: string;
}

export interface AssignmentConfirmation {
  assignmentId: string;
  status: ConfirmationStatus;
  responseNote?: string;
  respondedAt?: string;
}

export interface EventAsset {
  id: string;
  eventId: string;
  kind: EventAssetKind;
  label: string;
  url: string;
  audience: EventAssetAudience;
}

export interface EventChecklistItem {
  id: string;
  eventId: string;
  section: string;
  label: string;
  done: boolean;
  ownerTeamId?: string;
}
