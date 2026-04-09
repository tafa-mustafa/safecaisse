import { Card } from "@/components/ui/card";
import { BrandMark, Kicker, PageShell } from "@/components/ui/page-shell";

export default function Loading() {
  return (
    <PageShell narrow className="justify-center">
      <div className="mx-auto w-full max-w-md animate-fade-in-soft">
        <Card padding="lg">
          <BrandMark />
          <Kicker className="mt-6">Chargement</Kicker>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Préparation de votre espace</h1>

          <div className="mt-6 space-y-3">
            <div className="h-3 w-40 animate-pulse rounded-full bg-[var(--accent-muted)]" />
            <div className="h-10 w-full animate-pulse rounded-2xl bg-[var(--surface-elevated)]/80" />
            <div className="h-10 w-full animate-pulse rounded-2xl bg-[var(--surface-elevated)]/80" />
            <div className="h-10 w-2/3 animate-pulse rounded-2xl bg-[var(--surface-elevated)]/80" />
          </div>
        </Card>
      </div>
    </PageShell>
  );
}
