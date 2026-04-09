"use client";

import { TOKEN_KEY, USER_KEY } from "@/lib/auth-storage";
import {
  adminUpdateStoreSubscription,
  fetchAdminSaasSummary,
  type AdminSaasSummary,
  type AuthUser,
} from "@/lib/backend";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Select } from "@/components/ui/field";
import { IconArrowLeft } from "@/components/ui/icons";
import { BrandMark, Kicker, PageShell } from "@/components/ui/page-shell";
import { useToast } from "@/components/ui/toast-provider";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

function formatMoneyFcfa(cents: number): string {
  return `${(cents / 100).toLocaleString("fr-FR", { maximumFractionDigits: 0 })} FCFA`;
}

export default function AdminSaasPage() {
  const router = useRouter();
  const { pushToast } = useToast();
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [summary, setSummary] = useState<AdminSaasSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [planChoice, setPlanChoice] = useState<Record<string, string>>({});
  const [busyStoreId, setBusyStoreId] = useState<string | null>(null);

  const load = useCallback(async (t: string) => {
    const res = await fetchAdminSaasSummary(t);
    setSummary(res.data);
    setPlanChoice((prev) => {
      const next: Record<string, string> = { ...prev };
      for (const row of res.data.recent_stores) {
        const match = res.data.plans.find((pl) => pl.name === row.plan_name);
        if (match) {
          next[row.id] = match.id;
        }
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const t = localStorage.getItem(TOKEN_KEY);
    const raw = localStorage.getItem(USER_KEY);
    if (!t || !raw) {
      router.replace("/");
      return;
    }
    const parsed = JSON.parse(raw) as AuthUser;
    if (parsed.role !== "super_admin") {
      router.replace("/dashboard");
      return;
    }
    setToken(t);
    setUser(parsed);

    void (async () => {
      try {
        await load(t);
      } catch (e) {
        pushToast(e instanceof Error ? e.message : "Impossible de charger les indicateurs SaaS.", "error");
      } finally {
        setLoading(false);
      }
    })();
  }, [router, load, pushToast]);

  const applyPlan = async (storeId: string) => {
    if (!token) return;
    const planId = planChoice[storeId];
    if (!planId) {
      pushToast("Choisissez un plan.", "error");
      return;
    }
    setBusyStoreId(storeId);
    try {
      await adminUpdateStoreSubscription(token, storeId, planId);
      await load(token);
      pushToast("Plan mis à jour.", "success");
    } catch (e) {
      pushToast(e instanceof Error ? e.message : "Mise à jour impossible.", "error");
    } finally {
      setBusyStoreId(null);
    }
  };

  if (!token || !user) {
    return (
      <PageShell narrow className="items-center justify-center py-24">
        <p className="text-sm text-[var(--muted)]">Chargement…</p>
      </PageShell>
    );
  }

  return (
    <PageShell className="gap-8 pb-16 pt-8 sm:pt-12">
      <header className="flex flex-col gap-4 border-b border-[var(--card-border)] pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <BrandMark />
          <Kicker className="mt-6">Super-admin</Kicker>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Plateforme SaaS</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Vue d’ensemble des boutiques, MRR estimé et attribution de plan.
          </p>
        </div>
        <Link
          href="/dashboard"
          className={buttonStyles({ variant: "secondary", size: "sm", className: "w-full justify-center sm:w-auto" })}
        >
          <IconArrowLeft className="transition-transform duration-300" />
          Tableau de bord
        </Link>
      </header>

      {loading ? (
        <p className="text-sm text-[var(--muted)]">Chargement des indicateurs…</p>
      ) : summary ? (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Card>
              <CardHeader title="Boutiques" description="Nombre total de points de vente." />
              <p className="text-3xl font-semibold tabular-nums">{summary.stores_total}</p>
            </Card>
            <Card>
              <CardHeader title="Abonnements actifs" description="Souscriptions au statut actif." />
              <p className="text-3xl font-semibold tabular-nums">{summary.active_subscriptions}</p>
            </Card>
            <Card>
              <CardHeader title="MRR (estimé)" description="Somme des tarifs mensuels des plans actifs." />
              <p className="text-3xl font-semibold tabular-nums">{formatMoneyFcfa(summary.mrr_cents)}</p>
            </Card>
          </div>

          <Card padding="none">
            <div className="border-b border-[var(--card-border)] px-6 py-4">
              <CardHeader title="Boutiques récentes" description="Attribuer un plan (manuel, sans passerelle de paiement)." />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
                <thead>
                  <tr className="border-b border-[var(--card-border)] bg-[var(--surface-elevated)]/60 text-left text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                    <th className="px-6 py-3">Boutique</th>
                    <th className="px-6 py-3">Propriétaire</th>
                    <th className="px-6 py-3">Plan actuel</th>
                    <th className="px-6 py-3">Nouveau plan</th>
                    <th className="px-6 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--card-border)]">
                  {summary.recent_stores.map((row) => (
                    <tr key={row.id} className="tabular-nums">
                      <td className="px-6 py-3">
                        <p className="font-medium">{row.name}</p>
                        <p className="text-xs text-[var(--muted)]">{row.city ?? "—"}</p>
                      </td>
                      <td className="px-6 py-3 text-[var(--muted)]">{row.owner_email ?? "—"}</td>
                      <td className="px-6 py-3">{row.plan_name ?? "—"}</td>
                      <td className="px-6 py-3">
                        <Select
                          id={`plan-${row.id}`}
                          value={planChoice[row.id] ?? ""}
                          onChange={(e) =>
                            setPlanChoice((prev) => ({ ...prev, [row.id]: e.target.value }))
                          }
                          className="min-w-[160px]"
                        >
                          <option value="">—</option>
                          {summary.plans.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                        </Select>
                      </td>
                      <td className="px-6 py-3 text-right">
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={busyStoreId === row.id || !planChoice[row.id]}
                          onClick={() => void applyPlan(row.id)}
                        >
                          {busyStoreId === row.id ? "…" : "Appliquer"}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      ) : (
        <p className="text-sm text-[var(--muted)]">Aucune donnée.</p>
      )}
    </PageShell>
  );
}
