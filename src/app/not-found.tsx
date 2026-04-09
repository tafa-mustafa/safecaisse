"use client";

import Link from "next/link";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";
import { buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { BrandMark, Kicker, PageShell } from "@/components/ui/page-shell";

export default function NotFound() {
  return (
    <div className="relative z-10 flex min-h-[100dvh] flex-col">
      <SiteHeader />
      <main className="flex flex-1 flex-col">
        <PageShell narrow className="justify-center py-16">
          <div className="mx-auto w-full max-w-md">
            <Card padding="lg" className="text-center">
              <div className="mx-auto mb-5 flex w-fit items-center justify-center rounded-2xl border border-[var(--accent)]/30 bg-[var(--accent-muted)] px-3 py-1 text-xs font-semibold tracking-wide text-[var(--accent)]">
                404
              </div>
              <BrandMark className="justify-center" />
              <Kicker className="mt-6">Navigation</Kicker>
              <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Page introuvable</h1>
              <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-[var(--muted)]">
                Cette page n&apos;est plus disponible ou a changé d&apos;adresse. Revenez à l&apos;accueil pour continuer.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
                <Link
                  href="/"
                  className={buttonStyles({
                    size: "lg",
                    className: "w-full justify-center sm:w-auto",
                  })}
                >
                  Retour à l&apos;accueil
                </Link>
                <Link
                  href="/dashboard"
                  className={buttonStyles({
                    variant: "secondary",
                    size: "lg",
                    className: "w-full justify-center sm:w-auto",
                  })}
                >
                  Tableau de bord
                </Link>
              </div>
            </Card>
          </div>
        </PageShell>
      </main>
      <SiteFooter />
    </div>
  );
}
