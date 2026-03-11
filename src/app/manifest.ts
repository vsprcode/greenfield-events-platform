import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { getSession } from "@/modules/auth/server/session";
import { findOrganizationByDomain } from "@/modules/platform/server/organization-store";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const session = await getSession();
  const headerList = await headers();
  const host = headerList.get("x-forwarded-host") ?? headerList.get("host");
  const organization = session?.organization ?? (await findOrganizationByDomain(host));
  const name = organization?.branding.appName ?? "Greenfield Eventos";
  const shortName = organization?.branding.shortName ?? "Greenfield";
  const icon = organization?.branding.faviconMark || organization?.branding.logoMark || "/favicon.ico";
  const themeColor = organization?.branding.accentColor ?? "#E8623A";
  const backgroundColor = organization?.branding.backgroundColor ?? "#FAFAF8";

  return {
    name,
    short_name: shortName,
    description:
      organization?.branding.metadataDescription ??
      "Plataforma white label para organização de eventos, escalas e operação de equipes.",
    start_url: "/workspace/inbox",
    display: "standalone",
    background_color: backgroundColor,
    theme_color: themeColor,
    icons: [
      {
        src: icon,
        sizes: "512x512",
        type: icon.endsWith(".svg") ? "image/svg+xml" : "image/png",
      },
    ],
  };
}
