import { NextResponse } from "next/server";
import { getInfrastructureSnapshot } from "@/shared/server/infrastructure";

export async function GET() {
  try {
    const snapshot = await getInfrastructureSnapshot();

    return NextResponse.json(
      {
        status: "ok",
        appEnv: snapshot.appEnv,
        appUrl: snapshot.appUrl,
        authSecretConfigured: snapshot.authSecretConfigured,
        usingDefaultSessionSecret: snapshot.usingDefaultSessionSecret,
        database: snapshot.database,
        storage: snapshot.storage,
        deploymentTargets: snapshot.deploymentTargets,
        lastBackup: snapshot.lastBackup,
      },
      { status: 200 },
    );
  } catch (error) {
    return NextResponse.json(
      {
        status: "error",
        message: error instanceof Error ? error.message : "HEALTHCHECK_FAILED",
      },
      { status: 500 },
    );
  }
}
