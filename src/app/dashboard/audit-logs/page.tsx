"use client";

import { TOKEN_KEY, USER_KEY } from "@/lib/auth-storage";
import {
  fetchAuditLogs,
  type AuditLogItem,
  type AuthUser,
  type SessionListMeta,
} from "@/lib/backend";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { BrandMark, Kicker, PageShell } from "@/components/ui/page-shell";
import { useToast } from "@/components/ui/toast-provider";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

const PER_PAGE = 20;

function formatAction(action: string): string {
  return action.replaceAll(".", " · ");
}

function prettyJson(value: Record<string, unknown> | null): string {
  if (!value || Object.keys(value).length === 0) return "—";
  return JSON.stringify(value);
}

export default function DashboardAuditLogsPage() {
  const router = useRouter();
  const { pushToast } = useToast();
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [rows, setRows] = useState<AuditLogItem[]>([]);
  const [meta, setMeta] = useState<SessionListMeta | null>(null);
  const [page, setPage] = useState(1);
  const [draftAction, setDraftAction] = useState("");
  const [appliedAction, setAppliedAction] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = localStorage.getItem(TOKEN_KEY);
    const raw = localStorage.getItem(USER_KEY);
    if (!t || !raw) {
      router.replace("/");
      return;
    }
    const parsed = JSON.parse(raw) as AuthUser;
    if (parsed.role !== "owner" && parsed.role !== "super_admin") {
      router.replace("/");
      return;
    }
    if (!parsed.onboarding_completed_at) {
      router.replace("/onboarding");
      return;
    }
    setToken(t);
    setUser(parsed);
  }, [router]);

  useEffect(() => {
    if (!token || !user?.store_id) {
      if (token && user && !user.store_id) setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);

    void (async () => {
      try {
        const res = await fetchAuditLogs(token, user.store_id!, {
          per_page: PER_PAGE,
          page,
          action: appliedAction,
        });
        if (cancelled) return;
        setRows(res.data.items);
        setMeta(res.data.meta);
      } catch (e) {
        if (!cancelled) {
          pushToast(
            e instanceof Error ? e.message : "Impossible de charger le journal d'audit pour le moment.",
            "error"
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [token, user, page, appliedAction, pushToast]);

  const titleDescription = useMemo(() => {
    if (!meta) return "Historique des actions sensibles.";
    return `${meta.total} entrée${meta.total > 1 ? "s" : ""} — page ${meta.current_page} / ${meta.last_page}`;
  }, [meta]);

  if (!token || !user) {
    return (
      <PageShell narrow className="items-center justify-center py-24">
        <p className="text-sm text-[var(--muted)]">Chargement…</p>
      </PageShell>
    );
  }

  if (!user.store_id) {
    return (
      <PageShell narrow className="justify-center py-16">
        <Card>
          <CardHeader title="Aucune boutique" description="Aucun magasin associe." />
          <Link href="/" className={buttonStyles({ variant: "secondary", size: "md" })}>
            Accueil
          </Link>
        </Card>
      </PageShell>
    );
  }

  return (
    <PageShell className="gap-8 pb-16 pt-8 sm:pt-12">
      <header className="flex flex-col gap-4 border-b border-[var(--card-border)] pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <BrandMark />
          <Kicker className="mt-6">Contrôle</Kicker>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Journal d&apos;audit</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Historique détaillé des actions sensibles réalisées dans votre boutique.
          </p>
        </div>
        <Link
          href="/dashboard"
          className={buttonStyles({ variant: "secondary", size: "sm", className: "w-full justify-center sm:w-auto" })}
        >
          ← Tableau de bord
        </Link>
      </header>

      <Card>
        <CardHeader title="Filtres" description="Filtrez par action (ex: session.closed) pour aller à l'essentiel." />
        <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end">
          <Field label="Action" id="f-action" className="w-full min-w-0 sm:min-w-[220px] sm:max-w-[300px]">
            <Input
              id="f-action"
              placeholder="session.closed"
              value={draftAction}
              onChange={(e) => setDraftAction(e.target.value)}
            />
          </Field>
          <Button
            variant="secondary"
            type="button"
            className="w-full shrink-0 sm:w-auto"
            onClick={() => {
              setAppliedAction(draftAction.trim() || undefined);
              setPage(1);
            }}
          >
            Appliquer le filtre
          </Button>
        </div>
      </Card>

      <Card padding="none">
        <div className="border-b border-[var(--card-border)] px-6 py-4">
          <CardHeader title="Événements" description={titleDescription} />
        </div>
        {loading ? (
          <p className="px-6 py-8 text-sm text-[var(--muted)]">Chargement…</p>
        ) : rows.length === 0 ? (
          <p className="px-6 py-8 text-sm text-[var(--muted)]">Aucun événement ne correspond à ce filtre pour le moment.</p>
        ) : (
          <div className="space-y-0">
            {rows.map((row) => (
              <div key={row.id} className="border-b border-[var(--card-border)] px-4 py-4 sm:px-6">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm font-semibold text-[var(--foreground)]">{formatAction(row.action)}</p>
                  <p className="text-xs text-[var(--muted)]">
                    {new Date(row.created_at).toLocaleString("fr-FR", {
                      dateStyle: "short",
                      timeStyle: "short",
                    })}
                  </p>
                </div>
                <div className="mt-2 grid gap-2 text-xs text-[var(--muted)] sm:grid-cols-2">
                  <p>
                    Cible: <span className="font-mono">{row.target_type ?? "—"}</span> /{" "}
                    <span className="font-mono">{row.target_id ?? "—"}</span>
                  </p>
                  <p>
                    IP: <span className="font-mono">{row.ip_address ?? "—"}</span>
                  </p>
                </div>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  <div className="rounded-xl border border-[var(--card-border)] bg-[var(--surface-elevated)]/50 p-3">
                    <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">Ancienne valeur</p>
                    <p className="break-all font-mono text-xs text-[var(--foreground)]">{prettyJson(row.old_value)}</p>
                  </div>
                  <div className="rounded-xl border border-[var(--card-border)] bg-[var(--surface-elevated)]/50 p-3">
                    <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">Nouvelle valeur</p>
                    <p className="break-all font-mono text-xs text-[var(--foreground)]">{prettyJson(row.new_value)}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
        {meta && meta.last_page > 1 ? (
          <div className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <Button
              variant="secondary"
              size="sm"
              className="w-full sm:w-auto"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Page précédente
            </Button>
            <span className="text-center text-sm text-[var(--muted)]">
              {meta.current_page} / {meta.last_page}
            </span>
            <Button
              variant="secondary"
              size="sm"
              className="w-full sm:w-auto"
              disabled={page >= meta.last_page || loading}
              onClick={() => setPage((p) => p + 1)}
            >
              Page suivante
            </Button>
          </div>
        ) : null}
      </Card>
    </PageShell>
  );
}

