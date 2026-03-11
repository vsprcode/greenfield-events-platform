import "server-only";

import { randomUUID } from "node:crypto";
import { getDatabase } from "./sqlite";

export interface AuditLogEntryInput {
  organizationId?: string | null;
  actorUserId?: string | null;
  actorName: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
}

export interface AuditLogEntry extends AuditLogEntryInput {
  id: string;
  createdAt: string;
}

interface AuditLogRow {
  id: string;
  organization_id: string | null;
  actor_user_id: string | null;
  actor_name: string;
  action: string;
  entity_type: string;
  entity_id: string;
  summary: string;
  created_at: string;
}

export function recordAuditLog(entry: AuditLogEntryInput) {
  const db = getDatabase();

  db.prepare(
    [
      "INSERT INTO audit_logs (",
      "  id, organization_id, actor_user_id, actor_name, action, entity_type, entity_id, summary, created_at",
      ") VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))",
    ].join(" "),
  ).run(
    `audit_${randomUUID()}`,
    entry.organizationId ?? null,
    entry.actorUserId ?? null,
    entry.actorName,
    entry.action,
    entry.entityType,
    entry.entityId,
    entry.summary,
  );
}

export function listRecentAuditLogs(limit = 20, organizationId?: string | null): AuditLogEntry[] {
  const db = getDatabase();
  const rows = organizationId
    ? (db
        .prepare(
          [
            "SELECT id, organization_id, actor_user_id, actor_name, action, entity_type, entity_id, summary, created_at",
            "FROM audit_logs",
            "WHERE organization_id = ?",
            "ORDER BY datetime(created_at) DESC",
            "LIMIT ?",
          ].join(" "),
        )
        .all(organizationId, limit) as AuditLogRow[])
    : (db
        .prepare(
          [
            "SELECT id, organization_id, actor_user_id, actor_name, action, entity_type, entity_id, summary, created_at",
            "FROM audit_logs",
            "ORDER BY datetime(created_at) DESC",
            "LIMIT ?",
          ].join(" "),
        )
        .all(limit) as AuditLogRow[]);

  return rows.map((row) => ({
    id: row.id,
    organizationId: row.organization_id ?? undefined,
    actorUserId: row.actor_user_id ?? undefined,
    actorName: row.actor_name,
    action: row.action,
    entityType: row.entity_type,
    entityId: row.entity_id,
    summary: row.summary,
    createdAt: row.created_at,
  }));
}
