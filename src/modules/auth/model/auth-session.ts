import type { OrganizationMembership, OrganizationSummary } from "@/modules/platform/model/organization";
import type { PlatformRole, UserRole } from "./user-role";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  platformRole?: PlatformRole;
}

export interface AuthSession {
  user: AuthUser;
  organization: OrganizationSummary;
  memberships: OrganizationMembership[];
  issuedAt: string;
}
