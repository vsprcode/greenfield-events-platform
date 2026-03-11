import type { PlatformRole, UserRole } from "./user-role";

export type PermissionKey =
  | "events.manage"
  | "events.view"
  | "members.manage"
  | "members.view"
  | "operations.manage"
  | "operations.view"
  | "reports.view"
  | "organization.manage"
  | "admin.manage";

export const permissionMatrix: Record<UserRole, PermissionKey[]> = {
  admin: [
    "events.manage",
    "events.view",
    "members.manage",
    "members.view",
    "operations.manage",
    "operations.view",
    "reports.view",
    "organization.manage",
    "admin.manage",
  ],
  coordinator: [
    "events.manage",
    "events.view",
    "members.manage",
    "members.view",
    "operations.manage",
    "operations.view",
    "reports.view",
  ],
  member: ["events.view", "members.view", "operations.view"],
};

export function getPermissions(role: UserRole): PermissionKey[] {
  return permissionMatrix[role];
}

export function hasPermission(
  role: UserRole,
  permission: PermissionKey,
  platformRole?: PlatformRole,
): boolean {
  if (platformRole === "platform_admin") {
    return true;
  }

  return permissionMatrix[role].includes(permission);
}
