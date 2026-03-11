"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requirePermission, createSession } from "./session";
import {
  acceptInviteToken,
  bootstrapTenantAdminInvite,
  createAuthInvite,
  createPasswordResetRequest,
  markIdentityProviderTested,
  revokeAuthInvite,
  upsertIdentityProvider,
  updateAuthSessionPolicy,
  completePasswordResetToken,
} from "./identity-store";
import { recordAuditLog } from "@/shared/server/audit";

const accessRedirect = "/workspace/acesso";

function required(formData: FormData, key: string) {
  const value = String(formData.get(key) || "").trim();

  if (!value) {
    throw new Error(`MISSING_${key.toUpperCase()}`);
  }

  return value;
}

function checked(formData: FormData, key: string) {
  return formData.get(key) === "on";
}

function withFeedback(path: string, feedback: string) {
  const separator = path.includes("?") ? "&" : "?";
  return `${path}${separator}feedback=${feedback}`;
}

export async function upsertIdentityProviderAction(formData: FormData) {
  const session = await requirePermission("organization.manage");
  let feedback = "provider-updated";

  try {
    await upsertIdentityProvider(session.organization.id, {
      providerKey: required(formData, "providerKey"),
      label: required(formData, "label"),
      mode: required(formData, "mode") as "draft" | "configured" | "live",
      issuerUrl: String(formData.get("issuerUrl") || "").trim(),
      clientId: String(formData.get("clientId") || "").trim(),
      metadataJson: String(formData.get("metadataJson") || "{}").trim() || "{}",
    });
    await markIdentityProviderTested(session.organization.id, required(formData, "providerKey"));
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "identity.provider.upsert",
      entityType: "auth_identity_provider",
      entityId: required(formData, "providerKey"),
      summary: "Atualizou configuração de provider de identidade.",
    });
    revalidatePath(accessRedirect);
  } catch {
    feedback = "identity-error";
  }

  redirect(withFeedback(accessRedirect, feedback));
}

export async function updateSessionPolicyAction(formData: FormData) {
  const session = await requirePermission("organization.manage");
  let feedback = "policy-updated";

  try {
    await updateAuthSessionPolicy(session.organization.id, {
      absoluteTimeoutMinutes: Number(required(formData, "absoluteTimeoutMinutes")),
      idleTimeoutMinutes: Number(required(formData, "idleTimeoutMinutes")),
      rotateOnOrganizationSwitch: checked(formData, "rotateOnOrganizationSwitch"),
      enforceIpPin: checked(formData, "enforceIpPin"),
      secureCookiePolicy: required(formData, "secureCookiePolicy") as "environment" | "always",
    });
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "identity.session_policy.update",
      entityType: "auth_session_policy",
      entityId: session.organization.id,
      summary: "Atualizou política de sessão do tenant.",
    });
    revalidatePath(accessRedirect);
  } catch {
    feedback = "identity-error";
  }

  redirect(withFeedback(accessRedirect, feedback));
}

export async function createAuthInviteAction(formData: FormData) {
  const session = await requirePermission("organization.manage");
  let feedback = "invite-created";

  try {
    const invite = await createAuthInvite({
      organizationId: session.organization.id,
      email: required(formData, "email"),
      fullName: required(formData, "fullName"),
      role: required(formData, "role") as "admin" | "coordinator" | "member",
      providerKey: required(formData, "providerKey"),
      invitedByUserId: session.user.id,
      invitedByName: session.user.name,
      expiresInHours: Number(String(formData.get("expiresInHours") || "72")),
    });
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "identity.invite.create",
      entityType: "auth_invite",
      entityId: invite.inviteId,
      summary: `Criou convite para ${required(formData, "email")}.`,
    });
    revalidatePath(accessRedirect);
    redirect(`${withFeedback(accessRedirect, feedback)}&inviteToken=${encodeURIComponent(invite.rawToken)}`);
  } catch {
    feedback = "identity-error";
  }

  redirect(withFeedback(accessRedirect, feedback));
}

export async function revokeAuthInviteAction(formData: FormData) {
  const session = await requirePermission("organization.manage");
  let feedback = "invite-revoked";

  try {
    const inviteId = required(formData, "inviteId");
    await revokeAuthInvite(inviteId, session.organization.id);
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "identity.invite.revoke",
      entityType: "auth_invite",
      entityId: inviteId,
      summary: "Revogou convite pendente.",
    });
    revalidatePath(accessRedirect);
  } catch {
    feedback = "identity-error";
  }

  redirect(withFeedback(accessRedirect, feedback));
}

export async function createPasswordResetRequestWorkspaceAction(formData: FormData) {
  const session = await requirePermission("organization.manage");
  let feedback = "reset-created";

  try {
    const reset = await createPasswordResetRequest({
      email: required(formData, "email"),
      organizationId: session.organization.id,
      requestedByUserId: session.user.id,
      requestedByName: session.user.name,
      expiresInHours: Number(String(formData.get("expiresInHours") || "4")),
    });

    if (!reset) {
      feedback = "identity-error";
    } else {
      recordAuditLog({
        organizationId: session.organization.id,
        actorUserId: session.user.id,
        actorName: session.user.name,
        action: "identity.reset.create",
        entityType: "password_reset_request",
        entityId: reset.resetId,
        summary: `Criou reset para ${required(formData, "email")}.`,
      });
      revalidatePath(accessRedirect);
      redirect(`${withFeedback(accessRedirect, feedback)}&resetToken=${encodeURIComponent(reset.rawToken)}`);
    }
  } catch {
    feedback = "identity-error";
  }

  redirect(withFeedback(accessRedirect, feedback));
}

export async function bootstrapTenantAdminAction(formData: FormData) {
  const session = await requirePermission("organization.manage");
  let feedback = "bootstrap-created";

  try {
    const invite = await bootstrapTenantAdminInvite({
      organizationId: session.organization.id,
      email: required(formData, "email"),
      fullName: required(formData, "fullName"),
      invitedByUserId: session.user.id,
      invitedByName: session.user.name,
    });
    recordAuditLog({
      organizationId: session.organization.id,
      actorUserId: session.user.id,
      actorName: session.user.name,
      action: "identity.bootstrap_admin",
      entityType: "auth_invite",
      entityId: invite.inviteId,
      summary: "Criou bootstrap de primeiro admin do tenant.",
    });
    revalidatePath(accessRedirect);
    redirect(`${withFeedback(accessRedirect, feedback)}&bootstrapToken=${encodeURIComponent(invite.rawToken)}`);
  } catch {
    feedback = "identity-error";
  }

  redirect(withFeedback(accessRedirect, feedback));
}

export async function requestPasswordResetFromLoginAction(formData: FormData) {
  const email = required(formData, "email");
  const reset = await createPasswordResetRequest({
    email,
    requestedByName: "Self-service",
  });

  if (!reset) {
    redirect("/login?feedback=reset-requested");
  }

  redirect(`/login?feedback=reset-requested&resetToken=${encodeURIComponent(reset.rawToken)}`);
}

export async function acceptInviteAction(formData: FormData) {
  const token = required(formData, "token");
  const password = required(formData, "password");
  const confirmPassword = required(formData, "confirmPassword");

  if (password !== confirmPassword) {
    redirect(`/accept-invite?token=${encodeURIComponent(token)}&feedback=password-mismatch`);
  }

  const session = await acceptInviteToken({ token, password });

  if (!session) {
    redirect(`/accept-invite?token=${encodeURIComponent(token)}&feedback=invite-invalid`);
  }

  await createSession(session);
  redirect("/workspace");
}

export async function completePasswordResetAction(formData: FormData) {
  const token = required(formData, "token");
  const password = required(formData, "password");
  const confirmPassword = required(formData, "confirmPassword");

  if (password !== confirmPassword) {
    redirect(`/reset-password?token=${encodeURIComponent(token)}&feedback=password-mismatch`);
  }

  const session = await completePasswordResetToken({ token, password });

  if (!session) {
    redirect(`/reset-password?token=${encodeURIComponent(token)}&feedback=reset-invalid`);
  }

  await createSession(session);
  redirect("/workspace");
}
