import Link from "next/link";
import { cn } from "@/shared/lib/cn";

type ButtonVariant =
  | "primary"
  | "secondary"
  | "ghost"
  | "accent"
  | "outline"
  | "destructive";

type ButtonSize = "xs" | "sm" | "md" | "lg" | "icon";

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "border border-[rgba(31,31,27,0.85)] bg-[var(--surface-dark)] text-white shadow-[var(--shadow-sm)] hover:-translate-y-0.5 hover:bg-[#2c2c27]",
  secondary:
    "border border-[var(--line)] bg-[var(--surface-strong)] text-[var(--foreground)] shadow-[0_8px_24px_rgba(26,26,26,0.04)] hover:-translate-y-0.5 hover:bg-[var(--surface)]",
  ghost:
    "bg-transparent text-[var(--foreground-soft)] hover:bg-[var(--surface)] hover:text-[var(--foreground)]",
  accent:
    "border border-[var(--tone-accent-border)] bg-[var(--accent-fill)] text-white shadow-[0_14px_32px_rgba(232,98,58,0.18)] hover:-translate-y-0.5 hover:bg-[var(--accent-fill-hover)]",
  outline:
    "border border-[var(--line-strong)] bg-transparent text-[var(--foreground)] hover:-translate-y-0.5 hover:bg-[var(--surface)]",
  destructive:
    "border border-[rgba(212,24,61,0.18)] bg-[var(--destructive)] text-white shadow-[0_14px_28px_rgba(212,24,61,0.16)] hover:-translate-y-0.5 hover:bg-[#bb1637]",
};

const sizeClasses: Record<ButtonSize, string> = {
  xs: "min-h-9 rounded-xl px-3 py-2 text-xs",
  sm: "min-h-10 rounded-[0.95rem] px-3.5 py-2.5 text-sm",
  md: "min-h-11 rounded-[1rem] px-4 py-3 text-sm",
  lg: "min-h-12 rounded-[1.1rem] px-5 py-3.5 text-sm",
  icon: "h-11 w-11 rounded-[1rem] p-0",
};

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  pending?: boolean;
  asChild?: false;
}

interface ButtonLinkProps {
  children: React.ReactNode;
  className?: string;
  href: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  asChild: true;
  title?: string;
  "aria-label"?: string;
}

export function Button(props: ButtonProps | ButtonLinkProps) {
  const variant = props.variant ?? "accent";
  const size = props.size ?? "md";
  const className = cn(
    "button-font inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold tracking-[-0.02em] transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[rgba(232,98,58,0.14)] disabled:pointer-events-none disabled:translate-y-0 disabled:opacity-60",
    variantClasses[variant],
    sizeClasses[size],
    props.className,
  );

  if ("asChild" in props && props.asChild) {
    return (
      <Link
        href={props.href}
        className={className}
        title={props.title}
        aria-label={props["aria-label"]}
      >
        {props.children}
      </Link>
    );
  }

  const { pending, children, disabled, variant: _variant, asChild: _asChild, ...buttonProps } =
    props;
  void _variant;
  void _asChild;

  return (
    <button
      {...buttonProps}
      className={className}
      disabled={disabled || pending}
    >
      {pending ? "Processando..." : children}
    </button>
  );
}
