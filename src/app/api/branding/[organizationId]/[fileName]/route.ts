import { readFile } from "node:fs/promises";
import { NextResponse } from "next/server";
import {
  getOrganizationLogoContentType,
  resolveStoredOrganizationLogoFile,
} from "@/modules/platform/server/logo-storage";

export async function GET(
  _request: Request,
  {
    params,
  }: {
    params: Promise<{ organizationId: string; fileName: string }>;
  },
) {
  try {
    const { organizationId, fileName } = await params;
    const filePath = resolveStoredOrganizationLogoFile(organizationId, fileName);
    const file = await readFile(filePath);

    return new NextResponse(file, {
      status: 200,
      headers: {
        "Cache-Control": "public, max-age=31536000, immutable",
        "Content-Type": getOrganizationLogoContentType(fileName),
      },
    });
  } catch {
    return new NextResponse("Not Found", { status: 404 });
  }
}
