import { cn } from "@/lib/cn";
import type { HTMLAttributes, ReactNode } from "react";

export function Card({
  className,
  children,
  padding = "md",
  ...props
}: HTMLAttributes<HTMLDivElement> & {
  children: ReactNode;
  padding?: "none" | "sm" | "md" | "lg";
}) {
  const paddings = {
    none: "",
    sm: "p-4 sm:p-5",
    md: "p-5 sm:p-8",
    lg: "p-8 sm:p-10",
  };

  return (
    <div
      className={cn(
        "card-hover-touch-fix group relative overflow-hidden rounded-[1.35rem] border border-[var(--card-border)] bg-[var(--card)] shadow-[0_1px_0_var(--lux-highlight)_inset,0_14px_48px_-16px_rgba(45,35,30,0.08)] backdrop-blur-2xl transition-[transform,box-shadow,border-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[var(--accent)]/18 hover:shadow-[0_1px_0_rgba(255,255,255,0.72)_inset,0_22px_56px_-18px_rgba(120,48,40,0.08)] dark:border-white/[0.07] dark:shadow-[0_1px_0_rgba(255,255,255,0.04)_inset,0_20px_56px_-20px_rgba(0,0,0,0.55)] dark:hover:border-[#ff4533]/20 dark:hover:shadow-[0_22px_60px_-22px_rgba(0,0,0,0.65)]",
        "before:pointer-events-none before:absolute before:inset-0 before:rounded-[1.35rem] before:bg-gradient-to-br before:from-white/[0.35] before:to-transparent before:opacity-0 before:transition-opacity before:duration-500 group-hover:before:opacity-100 dark:before:from-white/[0.05]",
        paddings[padding],
        className
      )}
      {...props}
    >
      <div className="relative z-[1]">{children}</div>
    </div>
  );
}

export function CardHeader({
  className,
  title,
  description,
  action,
}: {
  className?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className={cn("mb-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between", className)}>
      <div>
        <h2 className="text-lg font-semibold tracking-tight text-[var(--foreground)] sm:text-xl">{title}</h2>
        {description ? (
          <p className="mt-1.5 text-sm leading-relaxed text-[var(--muted)]">{description}</p>
        ) : null}
      </div>
      {action ? <div className="w-full shrink-0 sm:w-auto">{action}</div> : null}
    </div>
  );
}
