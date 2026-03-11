import type { CSSProperties } from "react";
import type { OrganizationSummary } from "@/modules/platform/model/organization";

export function getOrganizationThemeStyle(
  organization?: Pick<OrganizationSummary, "branding"> | null,
) {
  if (!organization) {
    return undefined;
  }

  return {
    "--brand-background": organization.branding.backgroundColor,
    "--brand-background-soft": organization.branding.backgroundSoftColor,
    "--brand-foreground": organization.branding.foregroundColor,
    "--brand-foreground-soft": organization.branding.foregroundSoftColor,
    "--brand-surface": organization.branding.surfaceColor,
    "--brand-surface-strong": organization.branding.surfaceStrongColor,
    "--brand-accent": organization.branding.accentColor,
    "--brand-accent-strong": organization.branding.accentStrongColor,
    "--brand-accent-soft": `${organization.branding.accentColor}22`,
  } as CSSProperties;
}
