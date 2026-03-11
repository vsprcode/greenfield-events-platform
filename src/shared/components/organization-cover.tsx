import { cn } from "@/shared/lib/cn";
import { isImageLogoMarkSource } from "@/shared/lib/logo-mark";

export function OrganizationCover({
  coverImage,
  title,
  subtitle,
  className,
}: {
  coverImage?: string | null;
  title: string;
  subtitle: string;
  className?: string;
}) {
  const normalized = coverImage?.trim() ?? "";
  const hasImage = normalized && isImageLogoMarkSource(normalized);

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-[1.6rem] border border-[var(--line)] bg-[var(--surface-strong)]",
        className,
      )}
    >
      {hasImage ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={normalized}
            alt={title}
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(10,10,8,0.16)_0%,rgba(10,10,8,0.82)_100%)]" />
        </>
      ) : (
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(232,98,58,0.26),transparent_46%),radial-gradient(circle_at_bottom_right,rgba(207,79,42,0.16),transparent_38%),linear-gradient(135deg,rgba(255,255,255,0.98),rgba(248,246,239,0.92))]" />
      )}

      <div className="relative flex min-h-[14rem] flex-col justify-end p-5 sm:p-6">
        <p
          className={cn(
            "eyebrow",
            hasImage ? "text-white/64" : "text-[var(--accent)]",
          )}
        >
          Preview de cover
        </p>
        <h3
          className={cn(
            "mt-3 text-2xl font-semibold tracking-[-0.05em]",
            hasImage ? "text-white" : "text-[var(--foreground)]",
          )}
        >
          {title}
        </h3>
        <p
          className={cn(
            "mt-3 max-w-xl text-sm leading-7",
            hasImage ? "text-white/82" : "text-[var(--foreground-soft)]",
          )}
        >
          {subtitle}
        </p>
      </div>
    </div>
  );
}
