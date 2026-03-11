import type { ThemeMode } from "@/modules/preferences/model/user-experience";

export function resolveBrandAssetByTheme({
  defaultAsset,
  darkAsset,
  themeMode,
}: {
  defaultAsset?: string | null;
  darkAsset?: string | null;
  themeMode?: ThemeMode;
}) {
  const fallback = defaultAsset?.trim() ?? "";
  const dark = darkAsset?.trim() ?? "";

  if (themeMode === "dark" && dark) {
    return dark;
  }

  return fallback;
}
