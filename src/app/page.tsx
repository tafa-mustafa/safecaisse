import Link from "next/link";
import Image from "next/image";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";
import { buttonStyles } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import type { ReactNode, SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

function IconClock(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.4v5.1l3.3 2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconWallet(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" {...props}>
      <path d="M3.5 8.5A2.5 2.5 0 0 1 6 6h11.5A2.5 2.5 0 0 1 20 8.5V17a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 17V8.5Z" />
      <path d="M3.5 9.5h12.3a2.2 2.2 0 1 0 0-4.4H7.2" />
      <circle cx="16.6" cy="13" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function IconChart(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" {...props}>
      <path d="M4.5 19.5h15" />
      <rect x="6.2" y="12" width="2.8" height="5.5" rx="1" />
      <rect x="10.6" y="9.5" width="2.8" height="8" rx="1" />
      <rect x="15" y="6.5" width="2.8" height="11" rx="1" />
    </svg>
  );
}

function IconShield(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" {...props}>
      <path d="M12 3.7 5.5 6.4v5.4c0 4.4 2.7 7.4 6.5 8.9 3.8-1.5 6.5-4.5 6.5-8.9V6.4L12 3.7Z" />
      <path d="m9.3 12 2 2 3.5-3.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconWifi(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" {...props}>
      <path d="M4 9.5a12 12 0 0 1 16 0" strokeLinecap="round" />
      <path d="M7.4 12.8a7 7 0 0 1 9.2 0" strokeLinecap="round" />
      <path d="M10.8 16.1a2.2 2.2 0 0 1 2.4 0" strokeLinecap="round" />
      <circle cx="12" cy="18.3" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function IconDocument(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" {...props}>
      <path d="M7 3.8h7l4 4V19a1.8 1.8 0 0 1-1.8 1.8H7A1.8 1.8 0 0 1 5.2 19V5.6A1.8 1.8 0 0 1 7 3.8Z" />
      <path d="M14 3.8v4h4" />
      <path d="M8.6 12.2h6.8M8.6 15.2h6.8" strokeLinecap="round" />
    </svg>
  );
}

function SectionTitle({
  kicker,
  title,
  subtitle,
  id,
}: {
  kicker: string;
  title: string;
  subtitle: string;
  id?: string;
}) {
  return (
    <div id={id} className="mx-auto max-w-2xl text-center">
      <p className="bg-gradient-to-r from-[#8a2e24] via-[var(--accent)] to-[#c45a4a] bg-clip-text text-[11px] font-semibold uppercase tracking-[0.22em] text-transparent">
        {kicker}
      </p>
      <h2 className="mt-3 text-balance text-3xl font-semibold tracking-tight text-[var(--foreground)] sm:text-4xl">
        {title}
      </h2>
      <p className="mt-4 text-pretty text-base leading-relaxed text-[var(--muted)] sm:text-lg">{subtitle}</p>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  body,
}: {
  icon: ReactNode;
  title: string;
  body: string;
}) {
  return (
    <div
      className={cn(
        "group relative overflow-hidden rounded-[1.25rem] border border-[var(--card-border)]",
        "bg-[var(--card)] p-6 shadow-[0_1px_0_var(--lux-highlight)_inset,0_12px_40px_-20px_rgba(40,32,28,0.12)]",
        "transition-[transform,box-shadow] duration-500 ease-out hover:-translate-y-0.5 hover:border-[var(--accent)]/20",
        "dark:shadow-[0_1px_0_rgba(255,255,255,0.04)_inset,0_16px_48px_-24px_rgba(0,0,0,0.5)]"
      )}
    >
      <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--accent-muted)] text-[var(--accent)]">
        {icon}
      </span>
      <h3 className="mt-3 text-lg font-semibold tracking-tight text-[var(--foreground)]">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{body}</p>
    </div>
  );
}

function StatCard({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-2xl border border-[var(--card-border)] bg-[var(--card)] px-5 py-4 text-left shadow-sm">
      <p className="text-2xl font-semibold tracking-tight text-[var(--foreground)]">{value}</p>
      <p className="mt-1 text-xs uppercase tracking-[0.12em] text-[var(--muted)]">{label}</p>
    </div>
  );
}

function Pill({ label }: { label: string }) {
  return (
    <span className="inline-flex rounded-full border border-[var(--card-border)] bg-[var(--card)] px-3 py-1 text-xs font-medium text-[var(--muted)]">
      {label}
    </span>
  );
}

export default function HomePage() {
  return (
    <div className="relative z-10 flex min-h-[100dvh] flex-col">
      <SiteHeader />

      <main className="flex-1">
        <section className="landing-hero-ray relative overflow-hidden px-4 pb-16 pt-10 sm:px-6 sm:pb-20 sm:pt-14 lg:px-8">
          <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
            <div>
              <p className="inline-flex rounded-full border border-[var(--card-border)] bg-[var(--card)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
                SafeCaise Multi Bilan
              </p>
              <h1 className="mt-6 text-balance text-4xl font-semibold leading-[1.08] tracking-tight text-[var(--foreground)] sm:text-5xl lg:text-[3.25rem] lg:leading-[1.04]">
                Le contrôle de caisse moderne pour les commerces exigeants.
              </h1>
              <p className="mt-5 max-w-2xl text-pretty text-base leading-relaxed text-[var(--muted)] sm:text-lg">
                Un seul espace pour ouvrir, suivre et clôturer la journée. Vos écarts sont calculés automatiquement,
                vos équipes vont plus vite, et vous gardez une traçabilité propre.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                <Pill label="Ouverture en moins de 2 min" />
                <Pill label="Assistant par code PIN" />
                <Pill label="Export PDF et CSV" />
              </div>
              <div className="mt-9 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
                <Link href="/register" className={buttonStyles({ variant: "primary", size: "lg", className: "w-full sm:w-auto" })}>
                  Créer mon espace propriétaire
                </Link>
                <Link
                  href="/assistant"
                  className={buttonStyles({
                    variant: "secondary",
                    size: "lg",
                    className: "w-full sm:w-auto",
                  })}
                >
                  Ouvrir la caisse assistant
                </Link>
              </div>
              <p className="mt-5 text-xs leading-relaxed text-[var(--muted)]">
                Déjà client ? Ouvrez la caisse, choisissez le profil propriétaire puis connectez-vous.
              </p>
            </div>
            <div className="space-y-4">
              <div className="overflow-hidden rounded-[1.35rem] border border-[var(--card-border)] bg-[var(--card)] p-2 shadow-[0_24px_70px_-45px_rgba(246,21,0,0.45)]">
                <Image
                  src="/illustrations/auth-cashier.svg"
                  alt="Interface de gestion de caisse SafeCaise"
                  width={600}
                  height={360}
                  className="h-auto w-full rounded-xl"
                  priority
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <StatCard value="3 étapes" label="Cycle quotidien" />
                <StatCard value="Multi wallet" label="Espèces, mobile, banque" />
                <StatCard value="Temps réel" label="Écarts visibles instantanément" />
              </div>
            </div>
          </div>
        </section>

        <section className="border-t border-[var(--card-border)] bg-[var(--surface-elevated)]/25 px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">
            <SectionTitle
              id="fonctionnalites"
              kicker="Ce qui change vraiment"
              title="Moins de saisie, plus de pilotage"
              subtitle="SafeCaise simplifie les opérations de l équipe et améliore la décision côté direction."
            />
            <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <FeatureCard
                icon={<IconClock className="h-5 w-5" />}
                title="Cycle journalier maîtrisé"
                body="Ouverture avec bilan matin, enregistrement des flux hors service dans la journée, puis clôture avec bilan soir et écart total."
              />
              <FeatureCard
                icon={<IconWallet className="h-5 w-5" />}
                title="Multi-wallet natif"
                body="Visualisez chaque canal (espèces, opérateur mobile money, banque) avec des soldes cohérents et des écarts explicites."
              />
              <FeatureCard
                icon={<IconChart className="h-5 w-5" />}
                title="Pilotage propriétaire"
                body="Tableau de bord, historique des sessions, exports PDF/CSV et journal d’audit pour une conformité opérationnelle."
              />
              <FeatureCard
                icon={<IconShield className="h-5 w-5" />}
                title="Assistants en PIN"
                body="Les équipes se connectent avec l’identifiant boutique et un code à 6 chiffres, sans mot de passe complexe."
              />
              <FeatureCard
                icon={<IconWifi className="h-5 w-5" />}
                title="Mode dégradé"
                body="PWA et file d’attente locale pour les flux : saisie possible même lorsque le réseau est instable."
              />
              <FeatureCard
                icon={<IconDocument className="h-5 w-5" />}
                title="Données structurées"
                body="API cohérente, séparation des rôles et isolation par boutique pour limiter les risques d’erreur."
              />
            </div>
          </div>
        </section>

        <section id="parcours" className="px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">
            <SectionTitle
              kicker="Avant et après"
              title="Passez d un suivi manuel à un flux continu"
              subtitle="Vous conservez vos habitudes terrain, mais avec une structure claire et vérifiable."
            />
            <div className="mt-14 grid gap-5 lg:grid-cols-2">
              <div className="rounded-2xl border border-[var(--card-border)] bg-[var(--card)] p-6 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">Avant</p>
                <h3 className="mt-2 text-xl font-semibold">Suivi dispersé</h3>
                <ul className="mt-4 space-y-2 text-sm leading-relaxed text-[var(--muted)]">
                  <li>Cahier papier et tableurs séparés</li>
                  <li>Écarts détectés tardivement</li>
                  <li>Historique difficile à vérifier</li>
                </ul>
              </div>
              <div className="rounded-2xl border border-[var(--accent)]/30 bg-gradient-to-br from-[var(--accent-muted)]/65 to-[var(--card)] p-6 shadow-[0_22px_55px_-42px_rgba(246,21,0,0.45)]">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">Après</p>
                <h3 className="mt-2 text-xl font-semibold">Flux standardisé</h3>
                <ul className="mt-4 space-y-2 text-sm leading-relaxed text-[var(--muted)]">
                  <li>Cycle ouverture, flux, clôture guidé</li>
                  <li>Écarts instantanés par portefeuille</li>
                  <li>Historique consolidé avec exports</li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        <section id="profils" className="border-t border-[var(--card-border)] bg-[var(--surface-elevated)]/20 px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">
            <SectionTitle
              kicker="Pour qui"
              title="Deux accès, un même référentiel"
              subtitle="Chaque rôle voit ce dont il a besoin, sans mélanger les responsabilités."
            />
            <div className="mt-14 grid gap-6 lg:grid-cols-2">
              <div className="rounded-[1.35rem] border border-[var(--card-border)] bg-[var(--card)] p-8 shadow-[0_20px_60px_-40px_rgba(246,21,0,0.25)]">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">Propriétaire</p>
                <h3 className="mt-3 text-xl font-semibold">Stratégie &amp; conformité</h3>
                <ul className="mt-5 space-y-3 text-sm leading-relaxed text-[var(--muted)]">
                  <li>Tableau de bord et tendances d écarts</li>
                  <li>Historique des sessions et corrections tracées</li>
                  <li>Exports et paramètres boutique</li>
                </ul>
                <Link
                  href="/register"
                  className={buttonStyles({ variant: "primary", size: "md", className: "mt-8 inline-flex w-full justify-center sm:w-auto" })}
                >
                  S’inscrire
                </Link>
              </div>
              <div className="rounded-[1.35rem] border border-[var(--card-border)] bg-[var(--card)] p-8">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">Assistant caisse</p>
                <h3 className="mt-3 text-xl font-semibold">Opérations du jour</h3>
                <ul className="mt-5 space-y-3 text-sm leading-relaxed text-[var(--muted)]">
                  <li>Connexion par PIN sur mobile ou poste</li>
                  <li>Saisie matin, flux et soir en quelques gestes</li>
                  <li>Récapitulatif immédiat après clôture</li>
                </ul>
                <Link
                  href="/assistant"
                  className={buttonStyles({
                    variant: "secondary",
                    size: "md",
                    className: "mt-8 inline-flex w-full justify-center sm:w-auto",
                  })}
                >
                  Ouvrir la caisse
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className="border-t border-[var(--card-border)] px-4 py-16 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-4xl rounded-[1.5rem] border border-[var(--accent)]/25 bg-gradient-to-br from-[var(--accent-muted)]/90 to-transparent px-6 py-12 text-center sm:px-12">
            <h2 className="text-2xl font-semibold tracking-tight text-[var(--foreground)] sm:text-3xl">
              Lancez votre nouvelle page caisse aujourd hui
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[var(--muted)] sm:text-base">
              L inscription prend quelques minutes. Ensuite, votre équipe peut travailler tout de suite sur un flux
              propre et lisible.
            </p>
            <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
              <Link href="/register" className={buttonStyles({ variant: "primary", size: "lg", className: "w-full sm:w-auto" })}>
                Commencer
              </Link>
              <Link
                href="/assistant"
                className={buttonStyles({ variant: "secondary", size: "lg", className: "w-full sm:w-auto" })}
              >
                Connexion caisse
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
