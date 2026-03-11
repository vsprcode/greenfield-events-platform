"use client";

import { MoonStar, SunMedium } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";
import { updateThemeModeAction } from "@/modules/preferences/server/actions";
import type { ThemeMode } from "@/modules/preferences/model/user-experience";
import { cn } from "@/shared/lib/cn";

const options = [
  { value: "light" as ThemeMode, label: "Light", icon: SunMedium },
  { value: "dark" as ThemeMode, label: "Dark", icon: MoonStar },
];

export function ThemeModeToggle({
  currentTheme,
  compact = false,
  redirectTo,
}: {
  currentTheme: ThemeMode;
  compact?: boolean;
  redirectTo?: string;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentLocation = redirectTo ?? buildCurrentLocation(pathname, searchParams.toString());

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-[var(--line)] bg-[var(--surface)] p-1 shadow-[var(--shadow-sm)]",
        compact ? "pr-1" : "pr-2",
      )}
    >
      {options.map((option) => {
        const Icon = option.icon;
        const active = currentTheme === option.value;

        return (
          <form key={option.value} action={updateThemeModeAction}>
            <input type="hidden" name="themeMode" value={option.value} />
            <input type="hidden" name="redirectTo" value={currentLocation} />
            <button
              type="submit"
              aria-pressed={active}
              className={cn(
                "inline-flex min-h-9 items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold tracking-[-0.02em] transition-colors",
                compact && "px-2.5",
                active
                  ? "bg-[var(--surface-dark)] text-white"
                  : "text-[var(--foreground-soft)] hover:bg-[var(--surface-strong)] hover:text-[var(--foreground)]",
              )}
            >
              <Icon size={16} />
              <span className={compact ? "sr-only" : ""}>{option.label}</span>
            </button>
          </form>
        );
      })}
    </div>
  );
}

function buildCurrentLocation(pathname: string, search: string) {
  if (!search) {
    return pathname;
  }

  return `${pathname}?${search}`;
}
