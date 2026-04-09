import { cn } from "@/lib/cn";
import type { HTMLAttributes, ReactNode } from "react";

export function PageShell({
  children,
  className,
  narrow,
}: {
  children: ReactNode;
  className?: string;
  narrow?: boolean;
}) {
  return (
    <div className="relative z-10 flex min-h-[100dvh] flex-col">
      <main
        className={cn(
          "animate-page-in mx-auto flex w-full max-w-[100vw] flex-1 flex-col",
          "pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))]",
          "pt-[max(2.5rem,env(safe-area-inset-top))] pb-[max(2.5rem,env(safe-area-inset-bottom))]",
          "sm:pl-[max(1.5rem,env(safe-area-inset-left))] sm:pr-[max(1.5rem,env(safe-area-inset-right))]",
          "lg:pl-[max(2rem,env(safe-area-inset-left))] lg:pr-[max(2rem,env(safe-area-inset-right))]",
          "lg:pt-[max(3rem,env(safe-area-inset-top))] lg:pb-[max(3rem,env(safe-area-inset-bottom))]",
          narrow ? "max-w-lg" : "max-w-6xl",
          className
        )}
      >
        {children}
      </main>
    </div>
  );
}

export function BrandMark({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <span
        className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-[#7a1810] via-[#F61500] to-[#b01000] text-sm font-bold tracking-wide text-white shadow-[0_6px_28px_-6px_rgba(90,28,24,0.45),inset_0_1px_0_rgba(255,255,255,0.15)] ring-1 ring-white/15 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.03] hover:shadow-[0_10px_36px_-8px_rgba(100,32,28,0.42),inset_0_1px_0_rgba(255,255,255,0.2)] [@media(pointer:coarse)]:hover:scale-100 dark:ring-white/12"
        aria-hidden
      >
        <span className="relative z-10">SC</span>
        <span
          className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-white/[0.2] to-transparent opacity-70"
          aria-hidden
        />
      </span>
      <span className="text-base font-semibold tracking-[-0.02em] text-[var(--foreground)]">SafeCaise</span>
    </div>
  );
}

export function Kicker({ children, className }: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn(
        "bg-gradient-to-r from-[#8a2e24] via-[var(--accent)] to-[#c45a4a] bg-clip-text text-[11px] font-semibold uppercase tracking-[0.2em] text-transparent sm:text-[10px] sm:tracking-[0.24em] dark:from-[#d4a8a2] dark:via-[#f0a099] dark:to-[#e86a5c]",
        className
      )}
    >
      {children}
    </p>
  );
}
