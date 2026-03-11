export type MemberStatus = "active" | "ramp_up" | "inactive";

export type MemberReadiness = "ready" | "shadow" | "paused";

export type MemberAvailability = "available" | "attention" | "restricted";

export interface Member {
  id: string;
  name: string;
  email: string;
  phone: string;
  roleLabel: string;
  linkedUserId?: string;
  primaryTeamId: string;
  teamIds: string[];
  skills: string[];
  status: MemberStatus;
  readiness: MemberReadiness;
  availability: MemberAvailability;
  assignmentsLast30Days: number;
  confirmationRate: number;
  lastServedLabel: string;
  nextAvailabilityLabel: string;
  note: string;
  trainingFocus?: string;
}
