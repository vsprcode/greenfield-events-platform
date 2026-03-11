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

  if (!client || !client.scopes.includes("members:read")) {
    return NextResponse.json({ status: "unauthorized" }, { status: 401 });
  }

  const snapshot = await getPublicApiSnapshot(client.organizationId);

  return NextResponse.json({
    organization: {
      id: snapshot.organization.id,
      slug: snapshot.organization.slug,
      name: snapshot.organization.name,
    },
    members: snapshot.members.map((member) => ({
      id: member.id,
      name: member.name,
      email: member.email,
      phone: member.phone,
      roleLabel: member.roleLabel,
      status: member.status,
      readiness: member.readiness,
      availability: member.availability,
      primaryTeam: member.primaryTeam.name,
    })),
    teams: snapshot.teams.map((team) => ({
      id: team.id,
      slug: team.slug,
      name: team.name,
      targetCapacity: team.targetCapacity,
      minimumPerEvent: team.minimumPerEvent,
    })),
  });
}
