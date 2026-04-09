import { cn } from "@/lib/cn";
import type { InputHTMLAttributes, ReactNode } from "react";

const inputClass =
  "min-h-11 w-full rounded-[1.15rem] border border-[var(--card-border)] bg-[var(--surface-elevated)]/98 px-4 py-3 text-base tracking-[-0.01em] text-[var(--foreground)] shadow-[inset_0_1px_2px_rgba(40,32,28,0.04),0_1px_0_var(--lux-highlight)] transition-[border-color,box-shadow,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] placeholder:text-[var(--muted)]/70 focus:border-[var(--accent)]/38 focus:outline-none focus:ring-[3px] focus:ring-[var(--ring)]/28 focus:ring-offset-0 disabled:opacity-50 sm:min-h-0 sm:text-sm dark:bg-[var(--surface-elevated)]/90 dark:shadow-[inset_0_1px_2px_rgba(0,0,0,0.35)]";

export function Field({
  label,
  hint,
  className,
  id,
  children,
}: {
  label: string;
  hint?: string;
  className?: string;
  id?: string;
  children: ReactNode;
}) {
  return (
    <label className={cn("block space-y-2", className)} htmlFor={id}>
      <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">{label}</span>
      {children}
      {hint ? <span className="text-xs leading-relaxed text-[var(--muted)]">{hint}</span> : null}
    </label>
  );
}

export function Input({
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(inputClass, className)} {...props} />;
}

export function Select({
  className,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(inputClass, "cursor-pointer", className)} {...props}>
      {children}
    </select>
  );
}
