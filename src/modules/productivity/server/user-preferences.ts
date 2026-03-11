import "server-only";

import { randomUUID } from "node:crypto";
import { getDatabase } from "@/shared/server/sqlite";
import type { ProductivityModuleKey, SavedModuleView } from "../model/productivity";

interface SavedViewRow {
  id: string;
  module_key: ProductivityModuleKey;
  label: string;
  href: string;
  created_at: string;
  updated_at: string;
}

const moduleBasePath: Record<ProductivityModuleKey, string> = {
  events: "/workspace/eventos",
  members: "/workspace/membros",
};

const moduleAllowedParams: Record<ProductivityModuleKey, string[]> = {
  events: ["status", "event", "view", "q", "quick"],
  members: ["team", "status", "readiness", "view", "member", "q", "quick"],
};

export function sanitizeModuleHref(moduleKey: ProductivityModuleKey, href: string) {
  const basePath = moduleBasePath[moduleKey];
  const url = new URL(href, "http://localhost");

  if (url.pathname !== basePath) {
    throw new Error("INVALID_FORM");
  }

  const sanitizedParams = new URLSearchParams();

  for (const key of moduleAllowedParams[moduleKey]) {
    for (const value of url.searchParams.getAll(key)) {
      const normalizedValue = value.trim();

      if (normalizedValue) {
        sanitizedParams.append(key, normalizedValue);
      }
    }
  }

  const search = sanitizedParams.toString();
  return search ? `${basePath}?${search}` : basePath;
}

export async function getModuleDefaultHref(
  userId: string,
  organizationId: string,
  moduleKey: ProductivityModuleKey,
) {
  const db = getDatabase();
  const row = db
    .prepare(
      [
        "SELECT default_href",
        "FROM user_module_preferences",
        "WHERE user_id = ? AND organization_id = ? AND module_key = ?",
      ].join(" "),
    )
    .get(userId, organizationId, moduleKey) as { default_href: string } | undefined;

  return row?.default_href ?? null;
}

export async function listSavedModuleViews(
  userId: string,
  organizationId: string,
  moduleKey: ProductivityModuleKey,
): Promise<SavedModuleView[]> {
  const db = getDatabase();
  const defaultHref = await getModuleDefaultHref(userId, organizationId, moduleKey);
  const rows = db
    .prepare(
      [
        "SELECT id, module_key, label, href, created_at, updated_at",
        "FROM user_saved_views",
        "WHERE user_id = ? AND organization_id = ? AND module_key = ?",
        "ORDER BY datetime(updated_at) DESC, datetime(created_at) DESC",
      ].join(" "),
    )
    .all(userId, organizationId, moduleKey) as SavedViewRow[];

  return rows.map((row) => ({
    id: row.id,
    moduleKey: row.module_key,
    label: row.label,
    href: row.href,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    isDefault: row.href === defaultHref,
  }));
}

export async function saveModuleDefaultHref(options: {
  userId: string;
  organizationId: string;
  moduleKey: ProductivityModuleKey;
  href: string;
}) {
  const db = getDatabase();
  const href = sanitizeModuleHref(options.moduleKey, options.href);

  db.prepare(
    [
      "INSERT INTO user_module_preferences (user_id, organization_id, module_key, default_href, updated_at)",
      "VALUES (?, ?, ?, ?, datetime('now'))",
      "ON CONFLICT(user_id, organization_id, module_key)",
      "DO UPDATE SET default_href = excluded.default_href, updated_at = datetime('now')",
    ].join(" "),
  ).run(options.userId, options.organizationId, options.moduleKey, href);

  return href;
}

export async function saveModuleView(options: {
  userId: string;
  organizationId: string;
  moduleKey: ProductivityModuleKey;
  label: string;
  href: string;
}) {
  const db = getDatabase();
  const label = normalizeLabel(options.label);
  const href = sanitizeModuleHref(options.moduleKey, options.href);

  const totalViews = db
    .prepare(
      [
        "SELECT COUNT(*) AS total",
        "FROM user_saved_views",
        "WHERE user_id = ? AND organization_id = ? AND module_key = ?",
      ].join(" "),
    )
    .get(options.userId, options.organizationId, options.moduleKey) as { total: number };

  if (totalViews.total >= 8) {
    throw new Error("VIEW_LIMIT_REACHED");
  }

  db.prepare(
    [
      "INSERT INTO user_saved_views (",
      "  id, user_id, organization_id, module_key, label, href, created_at, updated_at",
      ") VALUES (?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))",
    ].join(" "),
  ).run(
    `view_${randomUUID()}`,
    options.userId,
    options.organizationId,
    options.moduleKey,
    label,
    href,
  );
}

export async function deleteModuleView(options: {
  userId: string;
  organizationId: string;
  moduleKey: ProductivityModuleKey;
  viewId: string;
}) {
  const db = getDatabase();

  db.prepare(
    [
      "DELETE FROM user_saved_views",
      "WHERE id = ? AND user_id = ? AND organization_id = ? AND module_key = ?",
    ].join(" "),
  ).run(options.viewId, options.userId, options.organizationId, options.moduleKey);
}

function normalizeLabel(value: string) {
  const normalized = value.trim().replace(/\s+/g, " ");

  if (normalized.length < 2 || normalized.length > 36) {
    throw new Error("INVALID_FORM");
  }

  return normalized;
}
