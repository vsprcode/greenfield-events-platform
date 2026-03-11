import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { hasPermission, type PermissionKey } from "../model/permissions";
import type { AuthSession } from "../model/auth-session";
import { buildSessionForAccount } from "./auth-store";
import { getAuthSessionPolicy } from "./identity-store";
import { getRuntimeConfig } from "@/shared/server/runtime-config";

const SESSION_COOKIE_NAME = "greenfield_session";
const DEFAULT_DEV_SECRET = "greenfield-dev-session-secret";

interface SessionCookiePayload {
  version: 1;
  userId: string;
  organizationId: string;
  issuedAt: string;
}

function getSessionSecret() {
  return process.env.AUTH_SESSION_SECRET || DEFAULT_DEV_SECRET;
}

function signPayload(payload: string) {
  return createHmac("sha256", getSessionSecret()).update(payload).digest("base64url");
}

function serializeSessionCookie(payload: SessionCookiePayload) {
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = signPayload(encodedPayload);
  return `${encodedPayload}.${signature}`;
}

function buildSessionCookiePayload(session: AuthSession): SessionCookiePayload {
  return {
    version: 1,
    userId: session.user.id,
    organizationId: session.organization.id,
    issuedAt: session.issuedAt,
  };
}

function isSessionCookiePayload(value: unknown): value is SessionCookiePayload {
  if (!value || typeof value !== "object") {
    return false;
  }

  const payload = value as Partial<SessionCookiePayload>;
  return Boolean(
    payload.version === 1 &&
      payload.userId &&
      payload.organizationId &&
      payload.issuedAt,
  );
}

function parseSessionCookie(token?: string | null): SessionCookiePayload | null {
  if (!token) {
    return null;
  }

  const [payload, signature] = token.split(".");
  if (!payload || !signature) {
    return null;
  }

  const expectedSignature = signPayload(payload);
  const actual = Buffer.from(signature);
  const expected = Buffer.from(expectedSignature);

  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as unknown;
    return isSessionCookiePayload(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function parseSessionToken(token?: string | null): SessionCookiePayload | null {
  return parseSessionCookie(token);
}

function isAuthSession(value: unknown): value is AuthSession {
  if (!value || typeof value !== "object") {
    return false;
  }

  const session = value as Partial<AuthSession>;

  return Boolean(
    session.user?.id &&
      session.user?.email &&
      session.user?.name &&
      session.user?.role &&
      session.organization?.id &&
      session.organization?.name &&
      session.organization?.branding?.appName &&
      session.organization?.settings?.supportEmail &&
      Array.isArray(session.memberships),
  );
}

function normalizeSession(session: Omit<AuthSession, "issuedAt"> | AuthSession): AuthSession {
  const fullSession: AuthSession =
    "issuedAt" in session
      ? session
      : {
          ...session,
          issuedAt: new Date().toISOString(),
        };

  if (!isAuthSession(fullSession)) {
    throw new Error("INVALID_AUTH_SESSION");
  }

  return fullSession;
}

export async function getSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const claims = parseSessionCookie(token);

  if (!claims) {
    return null;
  }

  const session = await buildSessionForAccount(claims.userId, claims.organizationId);

  if (!session) {
    return null;
  }

  return {
    ...session,
    issuedAt: claims.issuedAt,
  };
}

export async function createSession(session: Omit<AuthSession, "issuedAt"> | AuthSession) {
  const cookieStore = await cookies();
  const fullSession = normalizeSession(session);
  const runtimeConfig = getRuntimeConfig();
  const sessionPolicy = await getAuthSessionPolicy(fullSession.organization.id);
  const sessionCookie = serializeSessionCookie(buildSessionCookiePayload(fullSession));

  cookieStore.set(SESSION_COOKIE_NAME, sessionCookie, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure:
      sessionPolicy.secureCookiePolicy === "always" ||
      runtimeConfig.appEnv === "production",
    maxAge: sessionPolicy.absoluteTimeoutMinutes * 60,
  });
}

export async function destroySession() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function refreshSession(accountId?: string, organizationId?: string | null) {
  const existingSession = accountId ? null : await getSession();
  const targetAccountId = accountId ?? existingSession?.user.id;
  const targetOrganizationId = organizationId ?? existingSession?.organization.id;

  if (!targetAccountId) {
    return null;
  }

  const session = await buildSessionForAccount(targetAccountId, targetOrganizationId);

  if (session) {
    const issuedAt = existingSession?.issuedAt ?? new Date().toISOString();
    await createSession({
      ...session,
      issuedAt,
    });
  }

  return session;
}

export async function requireSession() {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  return session;
}

export async function requirePermission(permission: PermissionKey) {
  const session = await requireSession();

  if (!hasPermission(session.user.role, permission, session.user.platformRole)) {
    redirect("/unauthorized");
  }

  return session;
}
