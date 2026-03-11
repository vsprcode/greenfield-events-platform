import type { Metadata } from "next";
import { headers } from "next/headers";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { getSession } from "@/modules/auth/server/session";
import { findOrganizationByDomain } from "@/modules/platform/server/organization-store";
import { buildBrandingMetadata } from "@/modules/platform/lib/branding-governance";
import { getUserExperiencePreferences } from "@/modules/preferences/server/user-experience-store";
import { OrganizationFaviconSync } from "@/shared/components/organization-favicon-sync";
import { getOrganizationThemeStyle } from "@/shared/lib/organization-theme";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
});

export async function generateMetadata(): Promise<Metadata> {
  const session = await getSession();
  const headerList = await headers();
  const host = headerList.get("x-forwarded-host") ?? headerList.get("host");
  const organization = session?.organization ?? (await findOrganizationByDomain(host));
  const metadata = buildBrandingMetadata(organization);
  const coverImage = organization?.branding.coverImage?.trim();
  const favicon = organization?.branding.faviconMark?.trim();
  const metadataBase = host ? new URL(`http://${host}`) : undefined;

  return {
    metadataBase,
    title: metadata.title,
    description: metadata.description,
    icons: favicon ? [{ url: favicon }] : undefined,
    openGraph: {
      title: metadata.title,
      description: metadata.description,
      images: coverImage ? [{ url: coverImage }] : undefined,
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getSession();
  const headerList = await headers();
  const host = headerList.get("x-forwarded-host") ?? headerList.get("host");
  const publicOrganization = session?.organization ?? (await findOrganizationByDomain(host));
  const preferences = await getUserExperiencePreferences(
    session?.user.id,
    session?.organization.id,
  );

  return (
    <html lang="pt-BR" data-ui-theme={preferences.themeMode} suppressHydrationWarning>
      <body
        className={`${inter.variable} ${plusJakartaSans.variable} antialiased`}
        style={getOrganizationThemeStyle(publicOrganization)}
      >
        <OrganizationFaviconSync faviconMark={publicOrganization?.branding.faviconMark} />
        {children}
      </body>
    </html>
  );
}
