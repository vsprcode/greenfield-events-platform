import { cn } from "@/shared/lib/cn";

type BadgeTone =
  | "accent"
  | "neutral"
  | "info"
  | "success"
  | "warning"
  | "destructive"
  | "sage";

const toneClasses: Record<BadgeTone, string> = {
  accent: "border-[var(--tone-accent-border)] bg-[var(--tone-accent-bg)] text-[var(--tone-accent-text)]",
  neutral: "border-[var(--tone-neutral-border)] bg-[var(--tone-neutral-bg)] text-[var(--tone-neutral-text)]",
  info: "border-[var(--tone-info-border)] bg-[var(--tone-info-bg)] text-[var(--tone-info-text)]",
  success:
    "border-[var(--tone-success-border)] bg-[var(--tone-success-bg)] text-[var(--tone-success-text)]",
  warning:
    "border-[var(--tone-warning-border)] bg-[var(--tone-warning-bg)] text-[var(--tone-warning-text)]",
  destructive:
    "border-[var(--tone-destructive-border)] bg-[var(--tone-destructive-bg)] text-[var(--tone-destructive-text)]",
  sage: "border-[var(--tone-sage-border)] bg-[var(--tone-sage-bg)] text-[var(--tone-sage-text)]",
};

export function Badge({
  children,
  className,
  tone = "accent",
}: {
  children: React.ReactNode;
  className?: string;
  tone?: BadgeTone;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-3 py-1 text-[0.7rem] font-semibold uppercase tracking-[0.14em]",
        toneClasses[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
