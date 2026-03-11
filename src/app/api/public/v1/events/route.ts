import { NextResponse } from "next/server";
import {
  authenticatePublicApiClient,
  getPublicApiSnapshot,
} from "@/modules/platform/server/platform-growth-store";

function readApiToken(request: Request) {
  const authHeader = request.headers.get("authorization");

  if (authHeader?.startsWith("Bearer ")) {
    return authHeader.slice("Bearer ".length).trim();
  }

  return request.headers.get("x-api-key")?.trim() ?? "";
}

export async function GET(request: Request) {
  const token = readApiToken(request);
  const client = token ? await authenticatePublicApiClient(token) : null;

  if (!client || !client.scopes.includes("events:read")) {
    return NextResponse.json({ status: "unauthorized" }, { status: 401 });
  }

  const snapshot = await getPublicApiSnapshot(client.organizationId);

  return NextResponse.json({
    organization: {
      id: snapshot.organization.id,
      slug: snapshot.organization.slug,
      name: snapshot.organization.name,
    },
    events: snapshot.events.map((event) => ({
      id: event.id,
      slug: event.slug,
      title: event.title,
      status: event.status,
      startsAt: event.startsAt,
      endsAt: event.endsAt,
      location: event.location,
      eventType: event.eventType,
      operationFocus: event.operationFocus,
    })),
  });
}
