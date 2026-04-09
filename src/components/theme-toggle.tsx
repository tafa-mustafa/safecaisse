"use client";

import { useTheme } from "@/components/theme-provider";
import { IconMoon, IconSun } from "@/components/ui/icons";
import { cn } from "@/lib/cn";

type ThemeToggleProps = {
  /** Bouton flottant (défaut) ou compact pour barre d’outils */
  variant?: "floating" | "inline";
  className?: string;
};

export function ThemeToggle({ variant = "floating", className }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={cn(
        variant === "floating" &&
          cn(
            "fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-[max(1rem,env(safe-area-inset-right))] z-[60]",
            "flex h-12 w-12 items-center justify-center rounded-full",
            "border border-[var(--card-border)] bg-[var(--card)] text-[var(--foreground)]",
            "shadow-[0_8px_28px_-10px_rgba(0,0,0,0.25)] backdrop-blur-md",
            "transition-[transform,box-shadow] duration-200 hover:scale-[1.04] active:scale-[0.98]",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--background)]"
          ),
        variant === "inline" &&
          cn(
            "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
            "border border-[var(--card-border)] bg-[var(--surface-elevated)]/80 text-[var(--foreground)]",
            "transition-[transform,background-color] duration-200 hover:bg-[var(--accent-muted)]/50",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
          ),
        className
      )}
      aria-label={isDark ? "Passer en mode clair" : "Passer en mode sombre"}
      title={isDark ? "Mode clair" : "Mode sombre"}
    >
      {isDark ? <IconSun className="h-5 w-5" /> : <IconMoon className="h-5 w-5" />}
    </button>
  );
}
