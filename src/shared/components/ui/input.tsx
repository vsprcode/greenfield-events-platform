import * as React from "react";
import { cn } from "@/shared/lib/cn";

type InputVariant = "default" | "ghost" | "underline";

const baseClassName =
  "w-full text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] transition-all duration-200 outline-none";

const variantClassName: Record<InputVariant, string> = {
  default:
    "input-shell min-h-12 px-4 py-3",
  ghost:
    "min-h-11 rounded-[1rem] border border-transparent bg-[var(--surface)] px-4 py-3 hover:bg-[var(--surface-strong)] focus:border-[var(--line)] focus:bg-[var(--surface-strong)]",
  underline:
    "min-h-11 rounded-none border-0 border-b border-[var(--line)] bg-transparent px-0 py-3 focus:border-[var(--accent)] focus:shadow-none",
};

export function Input({
  className,
  variant = "default",
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { variant?: InputVariant }) {
  return <input {...props} className={cn(baseClassName, variantClassName[variant], className)} />;
}

export function Textarea({
  className,
  variant = "default",
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { variant?: InputVariant }) {
  return (
    <textarea
      {...props}
      className={cn(baseClassName, "min-h-28 resize-y", variantClassName[variant], className)}
    />
  );
}

export function Select({
  className,
  variant = "default",
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & {
  variant?: InputVariant;
  children: React.ReactNode;
}) {
  return (
    <select
      {...props}
      className={cn(baseClassName, variantClassName[variant], "appearance-none", className)}
    >
      {children}
    </select>
  );
}

export function Field({
  label,
  children,
  className,
  labelClassName,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
  labelClassName?: string;
}) {
  return (
    <label className={cn("grid gap-2", className)}>
      <span className={cn("field-label", labelClassName)}>{label}</span>
      {children}
    </label>
  );
}
