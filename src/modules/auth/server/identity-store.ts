import "server-only";

import { createHash, randomUUID } from "node:crypto";
import type {
  AuthInvite,
  AuthSessionPolicy,
  IdentityProviderConfig,
  PasswordResetRequest,
} from "../model/identity";
import type { UserRole } from "../model/user-role";
import { buildSessionForAccount } from "./auth-store";
import { hashPassword } from "./password";
import { recordAccessEvent } from "@/modules/platform/server/platform-operations-store";
import { getDatabase, runTransaction } from "@/shared/server/sqlite";

function hashOpaqueToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function createOpaqueToken(prefix: string) {
  return `${prefix}_${randomUUID().replace(/-/g, "")}${randomUUID().replace(/-/g, "")}`;
}

export async function listIdentityProviders(
  organizationId: string,
): Promise<IdentityProviderConfig[]> {
  const db = getDatabase();
  const rows = db
    .prepare(
      [
        "SELECT id, organization_id, provider_key, label, mode, issuer_url, client_id, metadata_json,",
        "last_tested_at, created_at, updated_at",
        "FROM auth_identity_providers",
        "WHERE organization_id = ?",
        "ORDER BY CASE provider_key WHEN 'local_password' THEN 0 WHEN 'oidc' THEN 1 ELSE 2 END, label ASC",
      ].join(" "),
    )
    .all(organizationId) as Array<{
    id: string;
    organization_id: string;
    provider_key: string;
    label: string;
    mode: IdentityProviderConfig["mode"];
    issuer_url: string;
    client_id: string;
    metadata_json: string;
    last_tested_at: string | null;
    created_at: string;
    updated_at: string;
  }>;

  return rows.map((row) => ({
    id: row.id,
    organizationId: row.organization_id,
    providerKey: row.provider_key,
    label: row.label,
    mode: row.mode,
    issuerUrl: row.issuer_url,
    clientId: row.client_id,
    metadataJson: row.metadata_json,
    lastTestedAt: row.last_tested_at ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}

export async function upsertIdentityProvider(
  organizationId: string,
  input: {
    providerKey: string;
    label: string;
    mode: IdentityProviderConfig["mode"];
    issuerUrl: string;
    clientId: string;
    metadataJson: string;
  },
) {
  const db = getDatabase();
  const existing = db
    .prepare(
      "SELECT id FROM auth_identity_providers WHERE organization_id = ? AND provider_key = ?",
    )
    .get(organizationId, input.providerKey) as { id: string } | undefined;

  if (existing) {
    db.prepare(
      [
        "UPDATE auth_identity_providers",
        "SET label = ?, mode = ?, issuer_url = ?, client_id = ?, metadata_json = ?, updated_at = datetime('now')",
        "WHERE id = ?",
      ].join(" "),
    ).run(
      input.label,
      input.mode,
      input.issuerUrl,
      input.clientId,
      input.metadataJson,
      existing.id,
    );
    return existing.id;
  }

  const id = `idprov_${randomUUID()}`;
  db.prepare(
    [
      "INSERT INTO auth_identity_providers (",
      "  id, organization_id, provider_key, label, mode, issuer_url, client_id, metadata_json,",
      "  last_tested_at, created_at, updated_at",
      ") VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, datetime('now'), datetime('now'))",
    ].join(" "),
  ).run(
    id,
    organizationId,
    input.providerKey,
    input.label,
    input.mode,
    input.issuerUrl,
    input.clientId,
    input.metadataJson,
  );

  return id;
}

export async function markIdentityProviderTested(organizationId: string, providerKey: string) {
  const db = getDatabase();
  db.prepare(
    [
      "UPDATE auth_identity_providers",
      "SET last_tested_at = datetime('now'), updated_at = datetime('now')",
      "WHERE organization_id = ? AND provider_key = ?",
    ].join(" "),
  ).run(organizationId, providerKey);
}

export async function getAuthSessionPolicy(
  organizationId: string,
): Promise<AuthSessionPolicy> {
  const db = getDatabase();
  const row = db
    .prepare(
      [
        "SELECT organization_id, absolute_timeout_minutes, idle_timeout_minutes, rotate_on_org_switch,",
        "enforce_ip_pin, secure_cookie_policy, updated_at",
        "FROM auth_session_policies",
        "WHERE organization_id = ?",
      ].join(" "),
    )
    .get(organizationId) as
    | {
        organization_id: string;
        absolute_timeout_minutes: number;
        idle_timeout_minutes: number;
        rotate_on_org_switch: number;
        enforce_ip_pin: number;
        secure_cookie_policy: AuthSessionPolicy["secureCookiePolicy"];
        updated_at: string;
      }
    | undefined;

  if (!row) {
    return {
      organizationId,
      absoluteTimeoutMinutes: 720,
      idleTimeoutMinutes: 120,
      rotateOnOrganizationSwitch: true,
      enforceIpPin: false,
      secureCookiePolicy: "environment",
      updatedAt: new Date().toISOString(),
    };
  }

  return {
    organizationId: row.organization_id,
    absoluteTimeoutMinutes: row.absolute_timeout_minutes,
    idleTimeoutMinutes: row.idle_timeout_minutes,
    rotateOnOrganizationSwitch: Boolean(row.rotate_on_org_switch),
    enforceIpPin: Boolean(row.enforce_ip_pin),
    secureCookiePolicy: row.secure_cookie_policy,
    updatedAt: row.updated_at,
  };
}

export async function updateAuthSessionPolicy(
  organizationId: string,
  input: {
    absoluteTimeoutMinutes: number;
    idleTimeoutMinutes: number;
    rotateOnOrganizationSwitch: boolean;
    enforceIpPin: boolean;
    secureCookiePolicy: AuthSessionPolicy["secureCookiePolicy"];
  },
) {
  const db = getDatabase();
  db.prepare(
    [
      "UPDATE auth_session_policies",
      "SET absolute_timeout_minutes = ?, idle_timeout_minutes = ?, rotate_on_org_switch = ?,",
      "enforce_ip_pin = ?, secure_cookie_policy = ?, updated_at = datetime('now')",
      "WHERE organization_id = ?",
    ].join(" "),
  ).run(
    input.absoluteTimeoutMinutes,
    input.idleTimeoutMinutes,
    Number(input.rotateOnOrganizationSwitch),
    Number(input.enforceIpPin),
    input.secureCookiePolicy,
    organizationId,
  );
}

export async function listAuthInvites(
  organizationId: string,
  limit = 12,
): Promise<AuthInvite[]> {
  const db = getDatabase();
  const rows = db
    .prepare(
      [
        "SELECT id, organization_id, email, full_name, role, provider_key, status, invited_by_user_id,",
        "invited_by_name, expires_at, accepted_user_id, accepted_at, created_at",
        "FROM auth_invites",
        "WHERE organization_id = ?",
        "ORDER BY datetime(created_at) DESC",
        "LIMIT ?",
      ].join(" "),
    )
    .all(organizationId, limit) as Array<{
    id: string;
    organization_id: string;
    email: string;
    full_name: string;
    role: UserRole;
    provider_key: string;
    status: AuthInvite["status"];
    invited_by_user_id: string | null;
    invited_by_name: string;
    expires_at: string;
    accepted_user_id: string | null;
    accepted_at: string | null;
    created_at: string;
  }>;

  return rows.map((row) => ({
    id: row.id,
    organizationId: row.organization_id,
    email: row.email,
    fullName: row.full_name,
    role: row.role,
    providerKey: row.provider_key,
    status: row.status,
    invitedByUserId: row.invited_by_user_id ?? undefined,
    invitedByName: row.invited_by_name,
    expiresAt: row.expires_at,
    acceptedUserId: row.accepted_user_id ?? undefined,
    acceptedAt: row.accepted_at ?? undefined,
    createdAt: row.created_at,
  }));
}

export async function createAuthInvite(options: {
  organizationId: string;
  email: string;
  fullName: string;
  role: UserRole;
  providerKey: string;
  invitedByUserId?: string | null;
  invitedByName: string;
  expiresInHours?: number;
}) {
  const db = getDatabase();
  const rawToken = createOpaqueToken("invite");
  const inviteId = `invite_${randomUUID()}`;
  const expiresAt = new Date(Date.now() + (options.expiresInHours ?? 72) * 60 * 60 * 1000).toISOString();

  db.prepare(
    [
      "INSERT INTO auth_invites (",
      "  id, organization_id, email, full_name, role, provider_key, token_hash, status,",
      "  invited_by_user_id, invited_by_name, expires_at, accepted_user_id, accepted_at, created_at",
      ") VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, NULL, NULL, datetime('now'))",
    ].join(" "),
  ).run(
    inviteId,
    options.organizationId,
    options.email.trim().toLowerCase(),
    options.fullName.trim(),
    options.role,
    options.providerKey,
    hashOpaqueToken(rawToken),
    options.invitedByUserId ?? null,
    options.invitedByName,
    expiresAt,
  );

  return {
    inviteId,
    rawToken,
    inviteUrl: `/accept-invite?token=${rawToken}`,
    expiresAt,
  };
}

export async function revokeAuthInvite(inviteId: string, organizationId: string) {
  const db = getDatabase();
  db.prepare(
    [
      "UPDATE auth_invites",
      "SET status = 'revoked'",
      "WHERE id = ? AND organization_id = ? AND status = 'pending'",
    ].join(" "),
  ).run(inviteId, organizationId);
}

export async function getInviteContextByToken(token: string) {
  const db = getDatabase();
  const row = db
    .prepare(
      [
        "SELECT ai.id, ai.organization_id, o.slug AS organization_slug, o.name AS organization_name,",
        "b.app_name, ai.email, ai.full_name, ai.role, ai.provider_key, ai.status, ai.expires_at",
        "FROM auth_invites ai",
        "INNER JOIN organizations o ON o.id = ai.organization_id",
        "INNER JOIN organization_branding b ON b.organization_id = o.id",
        "WHERE ai.token_hash = ?",
        "LIMIT 1",
      ].join(" "),
    )
    .get(hashOpaqueToken(token)) as
    | {
        id: string;
        organization_id: string;
        organization_slug: string;
        organization_name: string;
        app_name: string;
        email: string;
        full_name: string;
        role: UserRole;
        provider_key: string;
        status: AuthInvite["status"];
        expires_at: string;
      }
    | undefined;

  if (!row) {
    return null;
  }

  return {
    inviteId: row.id,
    organizationId: row.organization_id,
    organizationSlug: row.organization_slug,
    organizationName: row.organization_name,
    appName: row.app_name,
    email: row.email,
    fullName: row.full_name,
    role: row.role,
    providerKey: row.provider_key,
    status: row.status,
    expiresAt: row.expires_at,
    expired: new Date(row.expires_at).getTime() < Date.now(),
  };
}

export async function acceptInviteToken(options: {
  token: string;
  password: string;
}) {
  const invite = await getInviteContextByToken(options.token);

  if (!invite || invite.status !== "pending" || invite.expired) {
    return null;
  }

  let accountId = "";

  runTransaction((transactionDb) => {
    const existingAccount = transactionDb
      .prepare("SELECT id FROM user_accounts WHERE lower(email) = ?")
      .get(invite.email.trim().toLowerCase()) as { id: string } | undefined;

    accountId = existingAccount?.id ?? `account_${randomUUID()}`;

    if (!existingAccount) {
      transactionDb.prepare(
        [
          "INSERT INTO user_accounts (",
          "  id, name, email, password_hash, platform_role, status, created_at, updated_at, last_login_at",
          ") VALUES (?, ?, ?, ?, NULL, 'active', datetime('now'), datetime('now'), NULL)",
        ].join(" "),
      ).run(accountId, invite.fullName, invite.email.trim().toLowerCase(), hashPassword(options.password));
    } else {
      transactionDb.prepare(
        [
          "UPDATE user_accounts",
          "SET name = ?, password_hash = ?, status = 'active', updated_at = datetime('now')",
          "WHERE id = ?",
        ].join(" "),
      ).run(invite.fullName, hashPassword(options.password), accountId);
    }

    const membership = transactionDb
      .prepare(
        "SELECT id FROM organization_memberships WHERE organization_id = ? AND user_id = ?",
      )
      .get(invite.organizationId, accountId) as { id: string } | undefined;

    if (membership) {
      transactionDb.prepare(
        [
          "UPDATE organization_memberships",
          "SET role = ?, updated_at = datetime('now')",
          "WHERE id = ?",
        ].join(" "),
      ).run(invite.role, membership.id);
    } else {
      const membershipCount = transactionDb
        .prepare("SELECT COUNT(*) AS total FROM organization_memberships WHERE user_id = ?")
        .get(accountId) as { total: number };

      transactionDb.prepare(
        [
          "INSERT INTO organization_memberships (",
          "  id, organization_id, user_id, role, is_default, created_at, updated_at",
          ") VALUES (?, ?, ?, ?, ?, datetime('now'), datetime('now'))",
        ].join(" "),
      ).run(
        `membership_${invite.organizationId}_${accountId}`,
        invite.organizationId,
        accountId,
        invite.role,
        membershipCount.total === 0 ? 1 : 0,
      );
    }

    transactionDb.prepare(
      [
        "UPDATE auth_invites",
        "SET status = 'accepted', accepted_user_id = ?, accepted_at = datetime('now')",
        "WHERE id = ?",
      ].join(" "),
    ).run(accountId, invite.inviteId);
  });

  const session = await buildSessionForAccount(accountId, invite.organizationId);

  await recordAccessEvent({
    organizationId: invite.organizationId,
    actorEmail: invite.email,
    eventType: "invite_accepted",
    riskLevel: "medium",
    summary: "Convite aceito e conta ativada no tenant.",
  });

  return session;
}

export async function listPasswordResetRequests(
  organizationId: string,
  limit = 12,
): Promise<PasswordResetRequest[]> {
  const db = getDatabase();
  const rows = db
    .prepare(
      [
        "SELECT id, organization_id, user_id, status, requested_by_user_id, requested_by_name,",
        "expires_at, completed_at, created_at",
        "FROM password_reset_requests",
        "WHERE organization_id = ?",
        "ORDER BY datetime(created_at) DESC",
        "LIMIT ?",
      ].join(" "),
    )
    .all(organizationId, limit) as Array<{
    id: string;
    organization_id: string;
    user_id: string;
    status: PasswordResetRequest["status"];
    requested_by_user_id: string | null;
    requested_by_name: string;
    expires_at: string;
    completed_at: string | null;
    created_at: string;
  }>;

  return rows.map((row) => ({
    id: row.id,
    organizationId: row.organization_id,
    userId: row.user_id,
    status: row.status,
    requestedByUserId: row.requested_by_user_id ?? undefined,
    requestedByName: row.requested_by_name,
    expiresAt: row.expires_at,
    completedAt: row.completed_at ?? undefined,
    createdAt: row.created_at,
  }));
}

export async function createPasswordResetRequest(options: {
  email: string;
  organizationId?: string | null;
  requestedByUserId?: string | null;
  requestedByName: string;
  expiresInHours?: number;
}) {
  const db = getDatabase();
  const normalizedEmail = options.email.trim().toLowerCase();
  const account = db
    .prepare(
      [
        "SELECT ua.id, om.organization_id",
        "FROM user_accounts ua",
        "LEFT JOIN organization_memberships om ON om.user_id = ua.id",
        "WHERE lower(ua.email) = ?",
        "ORDER BY om.is_default DESC",
        "LIMIT 1",
      ].join(" "),
    )
    .get(normalizedEmail) as { id: string; organization_id: string | null } | undefined;

  if (!account) {
    return null;
  }

  const organizationId = options.organizationId ?? account.organization_id;

  if (!organizationId) {
    return null;
  }

  const rawToken = createOpaqueToken("reset");
  const resetId = `reset_${randomUUID()}`;
  const expiresAt = new Date(Date.now() + (options.expiresInHours ?? 4) * 60 * 60 * 1000).toISOString();

  db.prepare(
    [
      "INSERT INTO password_reset_requests (",
      "  id, organization_id, user_id, token_hash, status, requested_by_user_id, requested_by_name,",
      "  expires_at, completed_at, created_at",
      ") VALUES (?, ?, ?, ?, 'pending', ?, ?, ?, NULL, datetime('now'))",
    ].join(" "),
  ).run(
    resetId,
    organizationId,
    account.id,
    hashOpaqueToken(rawToken),
    options.requestedByUserId ?? null,
    options.requestedByName,
    expiresAt,
  );

  return {
    resetId,
    rawToken,
    resetUrl: `/reset-password?token=${rawToken}`,
    expiresAt,
  };
}

export async function getPasswordResetContextByToken(token: string) {
  const db = getDatabase();
  const row = db
    .prepare(
      [
        "SELECT pr.id, pr.organization_id, pr.user_id, pr.status, pr.expires_at, ua.email, ua.name,",
        "o.slug AS organization_slug, b.app_name",
        "FROM password_reset_requests pr",
        "INNER JOIN user_accounts ua ON ua.id = pr.user_id",
        "INNER JOIN organizations o ON o.id = pr.organization_id",
        "INNER JOIN organization_branding b ON b.organization_id = o.id",
        "WHERE pr.token_hash = ?",
        "LIMIT 1",
      ].join(" "),
    )
    .get(hashOpaqueToken(token)) as
    | {
        id: string;
        organization_id: string;
        user_id: string;
        status: PasswordResetRequest["status"];
        expires_at: string;
        email: string;
        name: string;
        organization_slug: string;
        app_name: string;
      }
    | undefined;

  if (!row) {
    return null;
  }

  return {
    resetId: row.id,
    organizationId: row.organization_id,
    userId: row.user_id,
    email: row.email,
    name: row.name,
    organizationSlug: row.organization_slug,
    appName: row.app_name,
    status: row.status,
    expiresAt: row.expires_at,
    expired: new Date(row.expires_at).getTime() < Date.now(),
  };
}

export async function completePasswordResetToken(options: {
  token: string;
  password: string;
}) {
  const db = getDatabase();
  const reset = await getPasswordResetContextByToken(options.token);

  if (!reset || reset.status !== "pending" || reset.expired) {
    return null;
  }

  db.prepare(
    [
      "UPDATE user_accounts",
      "SET password_hash = ?, updated_at = datetime('now')",
      "WHERE id = ?",
    ].join(" "),
  ).run(hashPassword(options.password), reset.userId);

  db.prepare(
    [
      "UPDATE password_reset_requests",
      "SET status = 'completed', completed_at = datetime('now')",
      "WHERE id = ?",
    ].join(" "),
  ).run(reset.resetId);

  const session = await buildSessionForAccount(reset.userId, reset.organizationId);

  await recordAccessEvent({
    organizationId: reset.organizationId,
    actorEmail: reset.email,
    eventType: "password_reset",
    riskLevel: "medium",
    summary: "Senha redefinida com token de reset.",
  });

  return session;
}

export async function countOrganizationAdmins(organizationId: string) {
  const db = getDatabase();
  const row = db
    .prepare(
      [
        "SELECT COUNT(*) AS total",
        "FROM organization_memberships",
        "WHERE organization_id = ? AND role = 'admin'",
      ].join(" "),
    )
    .get(organizationId) as { total: number };

  return row.total;
}

export async function bootstrapTenantAdminInvite(options: {
  organizationId: string;
  email: string;
  fullName: string;
  invitedByUserId?: string | null;
  invitedByName: string;
}) {
  return createAuthInvite({
    organizationId: options.organizationId,
    email: options.email,
    fullName: options.fullName,
    role: "admin",
    providerKey: "local_password",
    invitedByUserId: options.invitedByUserId,
    invitedByName: options.invitedByName,
    expiresInHours: 120,
  });
}
