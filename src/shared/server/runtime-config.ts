import "server-only";

import { isAbsolute, join } from "node:path";

export type AppRuntimeEnvironment = "development" | "staging" | "production";

export interface DeploymentTargetConfig {
  key: "dev" | "staging" | "production";
  label: string;
  url: string;
  configured: boolean;
}

export interface RuntimeConfig {
  appEnv: AppRuntimeEnvironment;
  appUrl: string;
  storageRoot: string;
  databasePath: string;
  backupRoot: string;
  brandingStorageRoot: string;
  exportStorageRoot: string;
  authSecretConfigured: boolean;
  usingDefaultSessionSecret: boolean;
  deploymentTargets: DeploymentTargetConfig[];
}

const DEFAULT_DEV_SECRET = "greenfield-dev-session-secret";

function resolvePath(value: string | undefined, fallback: string) {
  if (!value || !value.trim()) {
    return fallback;
  }

  const normalized = value.trim();
  return isAbsolute(normalized) ? normalized : join(process.cwd(), normalized);
}

function parseAppEnv(value: string | undefined): AppRuntimeEnvironment {
  if (value === "production" || value === "staging") {
    return value;
  }

  return "development";
}

function normalizeUrl(value: string | undefined, fallback: string) {
  const normalized = value?.trim();
  return normalized && /^https?:\/\//.test(normalized) ? normalized : fallback;
}

let runtimeConfigCache: RuntimeConfig | null = null;

export function getRuntimeConfig(): RuntimeConfig {
  if (runtimeConfigCache) {
    return runtimeConfigCache;
  }

  const appEnv = parseAppEnv(process.env.NEXT_PUBLIC_APP_ENV ?? process.env.APP_ENV);
  const storageRoot = resolvePath(process.env.GREENFIELD_STORAGE_ROOT, join(process.cwd(), "storage"));
  const databasePath = resolvePath(
    process.env.GREENFIELD_DATABASE_PATH,
    join(storageRoot, "greenfield.sqlite"),
  );
  const backupRoot = resolvePath(process.env.GREENFIELD_BACKUP_ROOT, join(storageRoot, "backups"));
  const brandingStorageRoot = resolvePath(
    process.env.GREENFIELD_BRANDING_STORAGE_ROOT,
    join(storageRoot, "branding"),
  );
  const exportStorageRoot = resolvePath(
    process.env.GREENFIELD_EXPORT_STORAGE_ROOT,
    join(storageRoot, "exports"),
  );
  const appUrl = normalizeUrl(
    process.env.NEXT_PUBLIC_APP_URL,
    appEnv === "production" ? "https://app.example.com" : "http://127.0.0.1:3008",
  );
  const authSecret = process.env.AUTH_SESSION_SECRET?.trim();

  runtimeConfigCache = {
    appEnv,
    appUrl,
    storageRoot,
    databasePath,
    backupRoot,
    brandingStorageRoot,
    exportStorageRoot,
    authSecretConfigured: Boolean(authSecret),
    usingDefaultSessionSecret: !authSecret || authSecret === DEFAULT_DEV_SECRET,
    deploymentTargets: [
      {
        key: "dev",
        label: "Development",
        url: normalizeUrl(process.env.GREENFIELD_DEPLOY_DEV_URL, "http://127.0.0.1:3008"),
        configured: Boolean(process.env.GREENFIELD_DEPLOY_DEV_URL?.trim()),
      },
      {
        key: "staging",
        label: "Staging",
        url: normalizeUrl(process.env.GREENFIELD_DEPLOY_STAGING_URL, "https://staging.example.com"),
        configured: Boolean(process.env.GREENFIELD_DEPLOY_STAGING_URL?.trim()),
      },
      {
        key: "production",
        label: "Production",
        url: normalizeUrl(process.env.GREENFIELD_DEPLOY_PRODUCTION_URL, "https://app.example.com"),
        configured: Boolean(process.env.GREENFIELD_DEPLOY_PRODUCTION_URL?.trim()),
      },
    ],
  };

  return runtimeConfigCache;
}
