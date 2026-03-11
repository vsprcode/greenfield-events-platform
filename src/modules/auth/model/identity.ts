import type { UserRole } from "./user-role";

export interface IdentityProviderConfig {
  id: string;
  organizationId: string;
  providerKey: string;
  label: string;
  mode: "draft" | "configured" | "live";
  issuerUrl: string;
  clientId: string;
  metadataJson: string;
  lastTestedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuthSessionPolicy {
  organizationId: string;
  absoluteTimeoutMinutes: number;
  idleTimeoutMinutes: number;
  rotateOnOrganizationSwitch: boolean;
  enforceIpPin: boolean;
  secureCookiePolicy: "environment" | "always";
  updatedAt: string;
}

export interface AuthInvite {
  id: string;
  organizationId: string;
  email: string;
  fullName: string;
  role: UserRole;
  providerKey: string;
  status: "pending" | "accepted" | "revoked" | "expired";
  invitedByUserId?: string;
  invitedByName: string;
  expiresAt: string;
  acceptedUserId?: string;
  acceptedAt?: string;
  createdAt: string;
}

export interface PasswordResetRequest {
  id: string;
  organizationId: string;
  userId: string;
  status: "pending" | "completed" | "revoked" | "expired";
  requestedByUserId?: string;
  requestedByName: string;
  expiresAt: string;
  completedAt?: string;
  createdAt: string;
}
