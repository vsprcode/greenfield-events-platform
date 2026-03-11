import { cn } from "@/shared/lib/cn";

type PanelTone = "default" | "strong";
type PanelVariant = "default" | "elevated" | "outlined" | "glass" | "dark" | "interactive";

const variantClasses: Record<PanelVariant, string> = {
  default: "border-[var(--line)] bg-[var(--surface)] shadow-[var(--shadow-sm)]",
  elevated: "border-[var(--line-strong)] bg-[var(--surface-strong)] shadow-[var(--shadow)]",
  outlined: "border-[var(--line-strong)] bg-[var(--surface-muted)] shadow-none",
  glass: "border-[var(--line)] bg-[var(--surface)] shadow-[var(--shadow-sm)] backdrop-blur-[18px]",
  dark: "border-[rgba(31,31,27,0.88)] bg-[var(--surface-dark)] text-white shadow-[var(--shadow-lg)]",
  interactive:
    "border-[var(--line)] bg-[var(--surface)] shadow-[var(--shadow-sm)] transition-transform duration-200 hover:-translate-y-1 hover:shadow-[var(--shadow)]",
};

export function Panel({
  children,
  className,
  tone = "default",
  variant,
}: {
  children: React.ReactNode;
  className?: string;
  tone?: PanelTone;
  variant?: PanelVariant;
}) {
  const resolvedVariant = variant ?? (tone === "strong" ? "elevated" : "default");

  return (
    <section
      className={cn(
        "rounded-[1.75rem] border",
        variantClasses[resolvedVariant],
        className,
      )}
    >
      {children}
    </section>
  );
}
