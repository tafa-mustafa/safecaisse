import { cn } from "@/lib/cn";

export function StepIndicator({
  current,
  total,
  labels,
}: {
  current: number;
  total: number;
  labels?: string[];
}) {
  const pct = total <= 1 ? 100 : ((current - 1) / (total - 1)) * 100;

  return (
    <div className="w-full space-y-5">
      <div
        className="relative h-2 w-full overflow-hidden rounded-full bg-[var(--card-border)]/80 shadow-inner"
        role="progressbar"
        aria-valuenow={current}
        aria-valuemin={1}
        aria-valuemax={total}
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#8a1810] via-[#F61500] to-[#d42820] shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_4px_18px_-4px_rgba(120,40,36,0.35)] transition-[width] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] dark:from-[#6e2018] dark:via-[#e84a3a] dark:to-[#c4281c]"
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="-mx-1 flex min-w-0 flex-nowrap justify-between gap-1 overflow-x-auto px-1 pb-1 [-webkit-overflow-scrolling:touch] sm:mx-0 sm:gap-2 sm:overflow-visible sm:px-0 sm:pb-0">
        {Array.from({ length: total }, (_, i) => {
          const step = i + 1;
          const done = step < current;
          const active = step === current;
          return (
            <div
              key={step}
              className="flex min-w-[4.75rem] shrink-0 flex-col items-center gap-1.5 text-center sm:min-w-0 sm:flex-1 sm:gap-2"
            >
              <div
                className={cn(
                  "flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl text-xs font-bold transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
                  done &&
                    "scale-100 bg-gradient-to-br from-[#7a1610] to-[#e02818] text-white shadow-[0_4px_16px_-4px_rgba(100,32,28,0.4),inset_0_1px_0_rgba(255,255,255,0.12)] ring-1 ring-white/15 dark:from-[#5a2018] dark:to-[#d43828]",
                  active &&
                    !done &&
                    "scale-110 bg-[var(--accent-muted)] text-[var(--accent)] shadow-md ring-2 ring-[var(--accent)]/40 dark:text-[#ffb4ad]",
                  !active &&
                    !done &&
                    "bg-[var(--surface-elevated)] text-[var(--muted)] ring-1 ring-[var(--card-border)] dark:bg-slate-900/50"
                )}
              >
                {done ? "✓" : step}
              </div>
              {labels?.[i] ? (
                <span
                  className={cn(
                    "line-clamp-2 w-full text-[10px] font-semibold uppercase leading-tight tracking-wide transition-colors duration-300",
                    active ? "text-[var(--foreground)]" : "text-[var(--muted)]"
                  )}
                >
                  {labels[i]}
                </span>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
