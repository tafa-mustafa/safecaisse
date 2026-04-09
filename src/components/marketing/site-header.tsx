import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { BrandMark } from "@/components/ui/page-shell";
import { buttonStyles } from "@/components/ui/button";
import { cn } from "@/lib/cn";

const navLink =
  "text-sm font-medium text-[var(--muted)] transition-colors hover:text-[var(--foreground)]";

export function SiteHeader() {
  return (
    <header
      className={cn(
        "sticky top-0 z-50 border-b border-[var(--card-border)]/80",
        "bg-[var(--background)]/75 backdrop-blur-xl supports-[backdrop-filter]:bg-[var(--background)]/65"
      )}
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <Link href="/" className="min-w-0 shrink-0 rounded-xl outline-none ring-offset-2 ring-offset-[var(--background)] focus-visible:ring-2 focus-visible:ring-[var(--ring)]">
          <BrandMark />
        </Link>

        <nav
          className="order-3 flex w-full flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[13px] sm:order-none sm:w-auto sm:justify-end"
          aria-label="Navigation principale"
        >
          <a href="#fonctionnalites" className={navLink}>
            Fonctionnalités
          </a>
          <a href="#parcours" className={navLink}>
            Parcours
          </a>
          <a href="#profils" className={navLink}>
            Profils
          </a>
        </nav>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <ThemeToggle variant="inline" />
          <Link
            href="/assistant"
            className={buttonStyles({
              variant: "ghost",
              size: "sm",
              className: "hidden sm:inline-flex",
            })}
          >
            Caisse
          </Link>
          <Link
            href="/assistant"
            className={buttonStyles({
              variant: "secondary",
              size: "sm",
              className: "sm:hidden",
            })}
          >
            Caisse
          </Link>
          <Link href="/register" className={buttonStyles({ variant: "primary", size: "sm" })}>
            Créer un compte
          </Link>
        </div>
      </div>
    </header>
  );
}
