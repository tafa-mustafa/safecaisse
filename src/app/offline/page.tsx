"use client";

import Link from "next/link";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";
import { buttonStyles } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { BrandMark, Kicker, PageShell } from "@/components/ui/page-shell";

export default function OfflinePage() {
  return (
    <div className="relative z-10 flex min-h-[100dvh] flex-col">
      <SiteHeader />
      <main className="flex flex-1 flex-col">
        <PageShell narrow className="justify-center py-16">
          <Card>
            <div className="space-y-6">
              <BrandMark />
              <Kicker>Mode hors ligne</Kicker>
              <CardHeader
                title="Connexion indisponible"
                description="Vous êtes actuellement hors ligne. Certaines actions restent disponibles en local sur la caisse."
              />
              <p className="text-sm text-[var(--muted)]">
                Vérifiez votre connexion réseau puis réessayez pour synchroniser les données.
              </p>
              <div className="flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className={buttonStyles({ size: "md", className: "w-full sm:w-auto" })}
                >
                  Réessayer
                </button>
                <Link
                  href="/"
                  className={buttonStyles({ variant: "secondary", size: "md", className: "w-full justify-center sm:w-auto" })}
                >
                  Retour à l’accueil
                </Link>
              </div>
            </div>
          </Card>
        </PageShell>
      </main>
      <SiteFooter />
    </div>
  );
}
