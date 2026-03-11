import { NextResponse } from "next/server";
import {
  recordDeliveryWebhookEvent,
  recordObservabilitySignal,
} from "@/modules/platform/server/platform-growth-store";

export async function POST(
  request: Request,
  context: { params: Promise<{ organizationId: string }> },
) {
  const { organizationId } = await context.params;

  try {
    const payload = await request.json();
    const providerKey = String(payload.providerKey || "unknown-provider").trim();
    const eventType = String(payload.eventType || "delivery.unknown").trim();
    const status = String(payload.status || "received").trim() as "received" | "processed" | "ignored";
    const externalReference = String(payload.externalReference || "").trim() || null;

    await recordDeliveryWebhookEvent({
      organizationId,
      providerKey,
      eventType,
      status,
      externalReference,
      payloadJson: JSON.stringify(payload),
    });
    await recordObservabilitySignal({
      organizationId,
      level: status === "ignored" ? "warning" : "info",
      source: "delivery-webhook",
      summary: `${providerKey} enviou ${eventType}.`,
      metadata: {
        status,
        externalReference,
      },
    });

    return NextResponse.json({ status: "ok" });
  } catch (error) {
    return NextResponse.json(
      {
        status: "error",
        message: error instanceof Error ? error.message : "WEBHOOK_FAILED",
      },
      { status: 400 },
    );
  }
}
