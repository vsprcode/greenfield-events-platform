import { NextResponse } from "next/server";
import { listOperationalData } from "@/modules/events/server/event-store";
import {
  findCalendarIntegrationByFeedToken,
  touchCalendarIntegration,
} from "@/modules/platform/server/platform-growth-store";
import { getOrganizationSummary } from "@/modules/platform/server/organization-store";

function toIcsDate(value: string) {
  return new Date(value).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ feedToken: string }> },
) {
  const { feedToken } = await context.params;
  const integration = await findCalendarIntegrationByFeedToken(feedToken);

  if (!integration || integration.status !== "active") {
    return new NextResponse("Calendar feed not found", { status: 404 });
  }

  const organization = await getOrganizationSummary(integration.organizationId);
  const operational = await listOperationalData(integration.organizationId);
  await touchCalendarIntegration(feedToken);

  const body = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Greenfield//White Label Events//PT-BR",
    `X-WR-CALNAME:${organization.branding.appName}`,
    ...operational.events.map((event) =>
      [
        "BEGIN:VEVENT",
        `UID:${event.id}@${organization.slug}.greenfield`,
        `DTSTAMP:${toIcsDate(new Date().toISOString())}`,
        `DTSTART:${toIcsDate(event.startsAt)}`,
        `DTEND:${toIcsDate(event.endsAt)}`,
        `SUMMARY:${event.title}`,
        `LOCATION:${event.location}`,
        `DESCRIPTION:${event.operationFocus.replace(/\n/g, " ")}`,
        "END:VEVENT",
      ].join("\n"),
    ),
    "END:VCALENDAR",
  ].join("\n");

  return new NextResponse(body, {
    status: 200,
    headers: {
      "content-type": "text/calendar; charset=utf-8",
    },
  });
}
