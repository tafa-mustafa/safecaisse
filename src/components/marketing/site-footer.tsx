import Link from "next/link";
import { BrandMark } from "@/components/ui/page-shell";

export function SiteFooter() {
  return (
    <footer className="border-t border-[var(--card-border)] bg-[var(--surface-elevated)]/30">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="rounded-[1.35rem] border border-[var(--card-border)] bg-[var(--card)] p-6 shadow-[0_18px_48px_-38px_rgba(20,20,20,0.35)] sm:p-8">
          <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1fr]">
            <div className="space-y-4">
              <p className="inline-flex rounded-full border border-[var(--card-border)] bg-[var(--surface-elevated)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">
                SafeCaise Multi Bilan
              </p>
              <BrandMark />
              <p className="max-w-xs text-sm leading-relaxed text-[var(--muted)]">
                Pilotez la caisse du matin au soir avec un flux clair, des écarts fiables et une traçabilité prête pour le suivi.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <span className="rounded-full border border-[var(--card-border)] px-2.5 py-1 text-xs text-[var(--muted)]">FCFA</span>
                <span className="rounded-full border border-[var(--card-border)] px-2.5 py-1 text-xs text-[var(--muted)]">Multi wallet</span>
                <span className="rounded-full border border-[var(--card-border)] px-2.5 py-1 text-xs text-[var(--muted)]">PWA</span>
              </div>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">Produit</p>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li>
                  <a href="#fonctionnalites" className="text-[var(--foreground)]/90 transition-colors hover:text-[var(--accent)]">
                    Fonctionnalités
                  </a>
                </li>
                <li>
                  <a href="#parcours" className="text-[var(--foreground)]/90 transition-colors hover:text-[var(--accent)]">
                    Avant et après
                  </a>
                </li>
                <li>
                  <a href="#profils" className="text-[var(--foreground)]/90 transition-colors hover:text-[var(--accent)]">
                    Profils
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">Accès</p>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li>
                  <Link href="/assistant" className="text-[var(--foreground)]/90 transition-colors hover:text-[var(--accent)]">
                    Ouvrir la caisse
                  </Link>
                </li>
                <li>
                  <Link href="/register" className="text-[var(--foreground)]/90 transition-colors hover:text-[var(--accent)]">
                    Créer un compte
                  </Link>
                </li>
                <li>
                  <Link href="/assistant" className="text-[var(--foreground)]/90 transition-colors hover:text-[var(--accent)]">
                    Connexion propriétaire
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">Contact</p>
              <ul className="mt-4 space-y-2 text-sm text-[var(--muted)]">
                <li>
                  Support:{" "}
                  <a
                    href="mailto:info@tenetafa.lt"
                    className="text-[var(--foreground)]/90 transition-colors hover:text-[var(--accent)]"
                  >
                    info@tenetafa.lt
                  </a>
                </li>
                <li>
                  Téléphone:{" "}
                  <a
                    href="tel:+221776767949"
                    className="text-[var(--foreground)]/90 transition-colors hover:text-[var(--accent)]"
                  >
                    77 676 79 49
                  </a>
                </li>
                <li>Disponibilité: 7 jours sur 7</li>
                <li>Réponse rapide sur les demandes urgentes</li>
              </ul>
            </div>
          </div>
          <div className="mt-10 flex flex-col gap-3 border-t border-[var(--card-border)] pt-6 text-xs text-[var(--muted)] sm:flex-row sm:items-center sm:justify-between">
            <p>© {new Date().getFullYear()} SafeCaise. Tous droits réservés.</p>
            <p className="font-medium text-[var(--foreground)]/70">Sécurité, fiabilité, traçabilité</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
