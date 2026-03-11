import "server-only";

import { mkdir, stat } from "node:fs/promises";
import { basename } from "node:path";
import { randomUUID } from "node:crypto";
import type { BackupSnapshot } from "@/modules/platform/model/organization";
import { getDatabase, getDatabaseFilePath } from "./sqlite";
import { getRuntimeConfig } from "./runtime-config";

function escapeSqliteString(value: string) {
  return value.replace(/'/g, "''");
}

export async function ensureInfrastructureDirectories() {
  const config = getRuntimeConfig();
  await mkdir(config.storageRoot, { recursive: true });
  await mkdir(config.brandingStorageRoot, { recursive: true });
  await mkdir(config.exportStorageRoot, { recursive: true });
  await mkdir(config.backupRoot, { recursive: true });
}

export async function createDatabaseBackupSnapshot(options: {
  requestedByUserId: string;
  requestedByName: string;
}): Promise<BackupSnapshot> {
  await ensureInfrastructureDirectories();

  const config = getRuntimeConfig();
  const db = getDatabase();
  const id = `backup_${randomUUID()}`;
  const fileName = `${config.appEnv}-${new Date().toISOString().replace(/[:.]/g, "-")}-${id.replace(/^backup_/, "")}.sqlite`;
  const filePath = `${config.backupRoot}/${fileName}`;

  db.exec(`VACUUM INTO '${escapeSqliteString(filePath)}'`);
  const fileStat = await stat(filePath);

  db.prepare(
    [
      "INSERT INTO backup_snapshots (",
      "  id, requested_by_user_id, requested_by_name, environment, file_name, file_path,",
      "  size_bytes, status, created_at",
      ") VALUES (?, ?, ?, ?, ?, ?, ?, 'completed', datetime('now'))",
    ].join(" "),
  ).run(
    id,
    options.requestedByUserId,
    options.requestedByName,
    config.appEnv,
    fileName,
    filePath,
    fileStat.size,
  );

  return {
    id,
    requestedByUserId: options.requestedByUserId,
    requestedByName: options.requestedByName,
    environment: config.appEnv,
    fileName,
    filePath,
    sizeBytes: fileStat.size,
    status: "completed",
    createdAt: new Date().toISOString(),
  };
}

export async function getInfrastructureSnapshot() {
  await ensureInfrastructureDirectories();

  const config = getRuntimeConfig();
  const db = getDatabase();
  db.prepare("SELECT 1 AS ok").get();

  const [databaseStat, storageStat, brandingStat, exportStat, backupStat] = await Promise.all([
    stat(getDatabaseFilePath()),
    stat(config.storageRoot),
    stat(config.brandingStorageRoot),
    stat(config.exportStorageRoot),
    stat(config.backupRoot),
  ]);

  const lastBackup = db
    .prepare(
      [
        "SELECT id, requested_by_user_id, requested_by_name, environment, file_name, file_path,",
        "size_bytes, status, created_at",
        "FROM backup_snapshots",
        "ORDER BY datetime(created_at) DESC",
        "LIMIT 1",
      ].join(" "),
    )
    .get() as
    | {
        id: string;
        requested_by_user_id: string;
        requested_by_name: string;
        environment: string;
        file_name: string;
        file_path: string;
        size_bytes: number;
        status: BackupSnapshot["status"];
        created_at: string;
      }
    | undefined;

  return {
    appEnv: config.appEnv,
    appUrl: config.appUrl,
    authSecretConfigured: config.authSecretConfigured,
    usingDefaultSessionSecret: config.usingDefaultSessionSecret,
    deploymentTargets: config.deploymentTargets,
    database: {
      path: getDatabaseFilePath(),
      sizeBytes: databaseStat.size,
      fileName: basename(getDatabaseFilePath()),
    },
    storage: {
      root: config.storageRoot,
      brandingRoot: config.brandingStorageRoot,
      exportRoot: config.exportStorageRoot,
      backupRoot: config.backupRoot,
      rootReady: storageStat.isDirectory(),
      brandingReady: brandingStat.isDirectory(),
      exportReady: exportStat.isDirectory(),
      backupReady: backupStat.isDirectory(),
    },
    lastBackup: lastBackup
      ? {
          id: lastBackup.id,
          requestedByUserId: lastBackup.requested_by_user_id,
          requestedByName: lastBackup.requested_by_name,
          environment: lastBackup.environment,
          fileName: lastBackup.file_name,
          filePath: lastBackup.file_path,
          sizeBytes: lastBackup.size_bytes,
          status: lastBackup.status,
          createdAt: lastBackup.created_at,
        }
      : null,
  };
}

export function listBackupSnapshots(limit = 12): BackupSnapshot[] {
  const db = getDatabase();
  const rows = db
    .prepare(
      [
        "SELECT id, requested_by_user_id, requested_by_name, environment, file_name, file_path,",
        "size_bytes, status, created_at",
        "FROM backup_snapshots",
        "ORDER BY datetime(created_at) DESC",
        "LIMIT ?",
      ].join(" "),
    )
    .all(limit) as Array<{
    id: string;
    requested_by_user_id: string;
    requested_by_name: string;
    environment: string;
    file_name: string;
    file_path: string;
    size_bytes: number;
    status: BackupSnapshot["status"];
    created_at: string;
  }>;

  return rows.map((row) => ({
    id: row.id,
    requestedByUserId: row.requested_by_user_id,
    requestedByName: row.requested_by_name,
    environment: row.environment,
    fileName: row.file_name,
    filePath: row.file_path,
    sizeBytes: row.size_bytes,
    status: row.status,
    createdAt: row.created_at,
  }));
}
