"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { authenticateAccount, buildSessionForAccount } from "./auth-store";
import { createSession, destroySession, requireSession } from "./session";
import { recordAccessEvent } from "@/modules/platform/server/platform-operations-store";

export interface SignInState {
  error?: string;
}

export async function signInAction(
  _previousState: SignInState,
  formData: FormData,
): Promise<SignInState> {
  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "").trim();

  if (!email || !password) {
    return {
      error: "Informe email e senha para iniciar a sessao.",
    };
  }

  const session = await authenticateAccount(email, password);

  if (!session) {
    return {
      error: "Credenciais invalidas. Use uma das contas seed listadas na tela.",
    };
  }

  const requestHeaders = await headers();
  await createSession(session);
  await recordAccessEvent({
    organizationId: session.organization.id,
    actorEmail: session.user.email,
    eventType: "password_sign_in",
    riskLevel: "low",
    ipAddress: readClientIp(requestHeaders),
    userAgent: requestHeaders.get("user-agent"),
    summary: "Login com senha concluído com sucesso.",
  });
  redirect("/workspace");
}

export async function switchOrganizationAction(formData: FormData) {
  const session = await requireSession();
  const organizationId = String(formData.get("organizationId") || "").trim();

  if (!organizationId) {
    redirect("/workspace");
  }

  const nextSession = await buildSessionForAccount(session.user.id, organizationId);

  if (!nextSession) {
    redirect("/workspace");
  }

  const requestHeaders = await headers();
  await createSession(nextSession);
  await recordAccessEvent({
    organizationId: nextSession.organization.id,
    actorEmail: nextSession.user.email,
    eventType: "organization_switch",
    riskLevel: "low",
    ipAddress: readClientIp(requestHeaders),
    userAgent: requestHeaders.get("user-agent"),
    summary: `Sessão trocada para ${nextSession.organization.branding.appName}.`,
  });
  redirect(String(formData.get("redirectTo") || "/workspace"));
}

export async function signOutAction() {
  await destroySession();
  redirect("/login");
}

function readClientIp(headerList: Headers) {
  return (
    headerList.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    headerList.get("x-real-ip") ??
    "unknown"
  );
}
