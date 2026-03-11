import "server-only";

import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { getRuntimeConfig } from "@/shared/server/runtime-config";

const maxBrandingAssetUploadBytes = 4_000_000;
const storedLogoPathPattern = /^\/api\/branding\/([A-Za-z0-9_-]+)\/([A-Za-z0-9._-]+)$/;

const extensionByMimeType: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/svg+xml": "svg",
  "image/webp": "webp",
  "image/x-icon": "ico",
  "image/vnd.microsoft.icon": "ico",
};

const mimeTypeByExtension: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  svg: "image/svg+xml",
  webp: "image/webp",
  ico: "image/x-icon",
};

function assertSafeDirectorySegment(value: string) {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) {
    throw new Error("INVALID_STORAGE_SEGMENT");
  }

  return value;
}

function assertSafeFileName(value: string) {
  if (!/^[A-Za-z0-9._-]+$/.test(value)) {
    throw new Error("INVALID_STORAGE_FILE");
  }

  return value;
}

function inferLogoMimeType(file: File) {
  const normalizedType = file.type.trim().toLowerCase();

  if (normalizedType in extensionByMimeType) {
    return normalizedType;
  }

  const extension = file.name.split(".").pop()?.toLowerCase();

  if (extension && extension in mimeTypeByExtension) {
    return mimeTypeByExtension[extension];
  }

  throw new Error("INVALID_LOGO_TYPE");
}

async function storeOrganizationBrandingAssetUpload({
  organizationId,
  file,
  previousAssetMark,
  prefix,
}: {
  organizationId: string;
  file: File;
  previousAssetMark?: string;
  prefix:
    | "logo"
    | "logo-dark"
    | "logo-horizontal"
    | "logo-horizontal-dark"
    | "favicon"
    | "cover";
}) {
  if (file.size <= 0 || file.size > maxBrandingAssetUploadBytes) {
    throw new Error("INVALID_LOGO_SIZE");
  }

  const safeOrganizationId = assertSafeDirectorySegment(organizationId);
  const mimeType = inferLogoMimeType(file);
  const extension = extensionByMimeType[mimeType];
  const fileName = `${prefix}-${Date.now()}-${randomUUID()}.${extension}`;
  const brandingStorageRoot = getRuntimeConfig().brandingStorageRoot;
  const targetDirectory = path.join(brandingStorageRoot, safeOrganizationId);
  const targetFilePath = path.join(
    targetDirectory,
    assertSafeFileName(fileName),
  );

  await fs.mkdir(targetDirectory, { recursive: true });
  await fs.writeFile(targetFilePath, Buffer.from(await file.arrayBuffer()));
  await removeStoredOrganizationBrandingAsset(previousAssetMark, safeOrganizationId);

  return `/api/branding/${safeOrganizationId}/${fileName}`;
}

export async function storeOrganizationLogoUpload({
  organizationId,
  file,
  previousLogoMark,
}: {
  organizationId: string;
  file: File;
  previousLogoMark?: string;
}) {
  return storeOrganizationBrandingAssetUpload({
    organizationId,
    file,
    previousAssetMark: previousLogoMark,
    prefix: "logo",
  });
}

export async function storeOrganizationFaviconUpload({
  organizationId,
  file,
  previousFaviconMark,
}: {
  organizationId: string;
  file: File;
  previousFaviconMark?: string;
}) {
  return storeOrganizationBrandingAssetUpload({
    organizationId,
    file,
    previousAssetMark: previousFaviconMark,
    prefix: "favicon",
  });
}

export async function storeOrganizationDarkLogoUpload({
  organizationId,
  file,
  previousLogoMark,
}: {
  organizationId: string;
  file: File;
  previousLogoMark?: string;
}) {
  return storeOrganizationBrandingAssetUpload({
    organizationId,
    file,
    previousAssetMark: previousLogoMark,
    prefix: "logo-dark",
  });
}

export async function storeOrganizationHorizontalLogoUpload({
  organizationId,
  file,
  previousLogoMark,
}: {
  organizationId: string;
  file: File;
  previousLogoMark?: string;
}) {
  return storeOrganizationBrandingAssetUpload({
    organizationId,
    file,
    previousAssetMark: previousLogoMark,
    prefix: "logo-horizontal",
  });
}

export async function storeOrganizationHorizontalDarkLogoUpload({
  organizationId,
  file,
  previousLogoMark,
}: {
  organizationId: string;
  file: File;
  previousLogoMark?: string;
}) {
  return storeOrganizationBrandingAssetUpload({
    organizationId,
    file,
    previousAssetMark: previousLogoMark,
    prefix: "logo-horizontal-dark",
  });
}

export async function storeOrganizationCoverUpload({
  organizationId,
  file,
  previousCoverImage,
}: {
  organizationId: string;
  file: File;
  previousCoverImage?: string;
}) {
  return storeOrganizationBrandingAssetUpload({
    organizationId,
    file,
    previousAssetMark: previousCoverImage,
    prefix: "cover",
  });
}

export async function removeStoredOrganizationBrandingAsset(
  assetMark: string | undefined,
  organizationId: string,
) {
  if (!assetMark) {
    return;
  }

  const safeOrganizationId = assertSafeDirectorySegment(organizationId);
  const match = assetMark.match(storedLogoPathPattern);

  if (!match || match[1] !== safeOrganizationId) {
    return;
  }

  const targetFilePath = resolveStoredOrganizationLogoFile(match[1], match[2]);
  await fs.rm(targetFilePath, { force: true });
}

export function resolveStoredOrganizationLogoFile(
  organizationId: string,
  fileName: string,
) {
  const brandingStorageRoot = getRuntimeConfig().brandingStorageRoot;
  const safeOrganizationId = assertSafeDirectorySegment(organizationId);
  const safeFileName = assertSafeFileName(fileName);

  return path.join(brandingStorageRoot, safeOrganizationId, safeFileName);
}

export function getOrganizationLogoContentType(fileName: string) {
  const extension = fileName.split(".").pop()?.toLowerCase();

  if (!extension) {
    return "application/octet-stream";
  }

  return mimeTypeByExtension[extension] ?? "application/octet-stream";
}
