import { NextResponse } from "next/server";
import { getInfrastructureSnapshot } from "@/shared/server/infrastructure";

export async function GET() {
  try {
    const snapshot = await getInfrastructureSnapshot();
    const ready =
      snapshot.authSecretConfigured &&
      !snapshot.usingDefaultSessionSecret &&
      snapshot.storage.rootReady &&
      snapshot.storage.brandingReady &&
      snapshot.storage.exportReady &&
      snapshot.storage.backupReady;

    return NextResponse.json(
      {
        status: ready ? "ready" : "degraded",
        ready,
        appEnv: snapshot.appEnv,
        reasons: [
          !snapshot.authSecretConfigured ? "AUTH_SESSION_SECRET ausente" : null,
          snapshot.usingDefaultSessionSecret ? "AUTH_SESSION_SECRET ainda usa fallback de desenvolvimento" : null,
          !snapshot.storage.rootReady ? "storage root indisponivel" : null,
          !snapshot.storage.brandingReady ? "branding storage indisponivel" : null,
          !snapshot.storage.exportReady ? "export storage indisponivel" : null,
          !snapshot.storage.backupReady ? "backup storage indisponivel" : null,
        ].filter(Boolean),
      },
      { status: ready ? 200 : 503 },
    );
  } catch (error) {
    return NextResponse.json(
      {
        status: "error",
        message: error instanceof Error ? error.message : "READINESS_FAILED",
      },
      { status: 500 },
    );
  }
}
