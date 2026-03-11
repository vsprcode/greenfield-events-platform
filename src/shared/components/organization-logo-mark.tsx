import { cn } from "@/shared/lib/cn";
import { isImageLogoMarkSource } from "@/shared/lib/logo-mark";

export function OrganizationLogoMark({
  logoMark,
  shortName,
  alt,
  className,
  imageClassName,
  fallbackClassName,
  fallbackUppercase = true,
}: {
  logoMark?: string | null;
  shortName: string;
  alt: string;
  className?: string;
  imageClassName?: string;
  fallbackClassName?: string;
  fallbackUppercase?: boolean;
}) {
  const normalized = logoMark?.trim() ?? "";
  const fallbackLabel = normalized && !isImageLogoMarkSource(normalized) ? normalized : shortName;

  if (normalized && isImageLogoMarkSource(normalized)) {
    return (
      <div
        className={cn(
          "flex items-center justify-center overflow-hidden rounded-[1rem] border border-[var(--accent-border)] bg-[var(--surface-strong)] shadow-[var(--shadow-sm)]",
          className,
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={normalized}
          alt={alt}
          className={cn("h-full w-full object-contain p-2", imageClassName)}
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex items-center justify-center rounded-[1rem] border border-[var(--accent-border)] bg-[var(--tone-accent-bg)] px-3 text-center text-sm font-semibold text-[var(--accent-strong)] shadow-[var(--shadow-sm)]",
        fallbackUppercase ? "uppercase tracking-[0.14em]" : "tracking-[-0.03em]",
        className,
        fallbackClassName,
      )}
    >
      {fallbackLabel}
    </div>
  );
}
