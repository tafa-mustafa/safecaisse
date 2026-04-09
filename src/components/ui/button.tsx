import { cn } from "@/lib/cn";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";

const variants: Record<Variant, string> = {
  primary:
    "relative overflow-hidden bg-gradient-to-br from-[#7f160f] via-[#F61500] to-[#b50f00] text-white shadow-[0_10px_30px_-10px_rgba(246,21,0,0.55),inset_0_1px_0_rgba(255,255,255,0.18)] ring-1 ring-white/18 before:pointer-events-none before:absolute before:inset-0 before:bg-gradient-to-b before:from-white/[0.16] before:to-transparent before:opacity-90 hover:brightness-[1.03] active:scale-[0.985] dark:from-[#5b1711] dark:via-[#e03124] dark:to-[#a9150d] dark:shadow-[0_10px_30px_-10px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.1)]",
  secondary:
    "border border-[var(--card-border)] bg-[var(--surface-elevated)] text-[var(--foreground)] shadow-[0_1px_0_var(--lux-highlight),0_8px_20px_-16px_rgba(20,16,12,0.35)] backdrop-blur-md hover:border-[var(--accent)]/35 hover:bg-[var(--accent-muted)]/90 active:scale-[0.992] dark:bg-[var(--surface-elevated)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_8px_22px_-16px_rgba(0,0,0,0.6)]",
  ghost:
    "border border-transparent text-[var(--foreground)]/85 hover:border-[var(--card-border)] hover:bg-[var(--accent-muted)] hover:text-[var(--foreground)] active:scale-[0.985]",
  danger:
    "bg-gradient-to-br from-red-500 to-rose-600 text-white shadow-[0_10px_28px_-10px_rgba(239,68,68,0.55)] ring-1 ring-white/12 hover:brightness-[1.03] active:scale-[0.985]",
};

const sizesClass = {
  sm: "rounded-[0.9rem] px-4 py-2.5 text-sm font-semibold tracking-wide",
  md: "rounded-2xl px-6 py-3 text-sm font-semibold tracking-wide",
  lg: "rounded-2xl px-7 py-3.5 text-[0.95rem] font-semibold tracking-wide",
} as const;

const baseClass =
  "inline-flex min-h-11 items-center justify-center gap-2 transition-[transform,filter,background-color,border-color,color] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]/90 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--background)] sm:min-h-0";

/** Pour <Link> avec le même rendu qu’un Button */
export function buttonStyles(opts: { variant?: Variant; size?: keyof typeof sizesClass; className?: string }) {
  const { variant = "primary", size = "md", className } = opts;
  return cn(baseClass, variants[variant], sizesClass[size], className);
}

export function Button({
  className,
  variant = "primary",
  size = "md",
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: "sm" | "md" | "lg";
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      suppressHydrationWarning
      className={cn(
        baseClass,
        "disabled:pointer-events-none disabled:opacity-45",
        variants[variant],
        sizesClass[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
