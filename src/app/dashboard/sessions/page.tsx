"use client";

import { TOKEN_KEY, USER_KEY } from "@/lib/auth-storage";
import {
  abandonSession,
  downloadSessionPdf,
  downloadSessionCsv,
  fetchSummary,
  fetchSessions,
  type AuthUser,
  type DailySessionListItem,
  type SessionListMeta,
} from "@/lib/backend";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/field";
import { IconArrowLeft, IconCopy, IconDownload, IconFilter, IconShare } from "@/components/ui/icons";
import { BrandMark, Kicker, PageShell } from "@/components/ui/page-shell";
import { useToast } from "@/components/ui/toast-provider";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const PER_PAGE = 15;

function formatGap(v: string | number | null | undefined): string {
  if (v === null || v === undefined || v === "") return "—";
  const n = typeof v === "string" ? parseFloat(v) : v;
  if (Number.isNaN(n)) return "—";
  return `${n.toLocaleString("fr-FR", { maximumFractionDigits: 2 })} FCFA`;
}

function statusLabel(s: string): string {
  if (s === "OPEN") return "Ouverte";
  if (s === "CLOSED") return "Clôturée";
  if (s === "DRAFT") return "Brouillon";
  if (s === "ABANDONED") return "Abandonnée";
  return s;
}

function statusBadgeClass(s: string): string {
  if (s === "OPEN") return "border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-300";
  if (s === "CLOSED" || s === "CORRECTED") return "border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300";
  if (s === "ABANDONED") return "border-rose-500/30 bg-rose-500/15 text-rose-700 dark:text-rose-300";
  return "border-[var(--card-border)] bg-[var(--surface-elevated)]/40 text-[var(--muted)]";
}

export default function DashboardSessionsPage() {
  const router = useRouter();
  const { pushToast } = useToast();
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [sessions, setSessions] = useState<DailySessionListItem[]>([]);
  const [meta, setMeta] = useState<SessionListMeta | null>(null);
  const [page, setPage] = useState(1);
  const [draftFrom, setDraftFrom] = useState("");
  const [draftTo, setDraftTo] = useState("");
  const [draftStatus, setDraftStatus] = useState<
    "" | "DRAFT" | "OPEN" | "CLOSED" | "ABANDONED" | "CORRECTED" | "INIT"
  >("");
  const [appliedFrom, setAppliedFrom] = useState<string | undefined>(undefined);
  const [appliedTo, setAppliedTo] = useState<string | undefined>(undefined);
  const [appliedStatus, setAppliedStatus] = useState<
    undefined | "DRAFT" | "OPEN" | "CLOSED" | "ABANDONED" | "CORRECTED" | "INIT"
  >(undefined);
  const [loading, setLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadingCsvId, setDownloadingCsvId] = useState<string | null>(null);
  const [sharingId, setSharingId] = useState<string | null>(null);
  const [abandonBusyId, setAbandonBusyId] = useState<string | null>(null);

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
    if (parsed.role === "owner" && !parsed.onboarding_completed_at) {
      router.replace("/onboarding");
      return;
    }
    setToken(t);
    setUser(parsed);
  }, [router]);

  useEffect(() => {
    if (!token || !user?.store_id) {
      if (token && user && !user.store_id) {
        setLoading(false);
      }
      return;
    }

    let cancelled = false;
    setLoading(true);

    void (async () => {
      try {
        const res = await fetchSessions(token, user.store_id!, {
          per_page: PER_PAGE,
          page,
          from: appliedFrom,
          to: appliedTo,
          status: appliedStatus,
        });
        if (cancelled) return;
        setSessions(res.data.sessions);
        setMeta(res.data.meta);
      } catch (e) {
        if (!cancelled) {
          pushToast(
            e instanceof Error ? e.message : "Impossible de charger les sessions pour le moment.",
            "error"
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [token, user, page, appliedFrom, appliedTo, appliedStatus, pushToast]);

  const handleDownloadPdf = async (sessionId: string) => {
    if (!token || !user?.store_id) return;
    setDownloadingId(sessionId);
    try {
      const { blob, fileName } = await downloadSessionPdf(token, sessionId, user.store_id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      pushToast(
        e instanceof Error ? e.message : "L'export PDF n'a pas pu être généré pour le moment.",
        "error"
      );
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDownloadCsv = async (sessionId: string) => {
    if (!token || !user?.store_id) return;
    setDownloadingCsvId(sessionId);
    try {
      const { blob, fileName } = await downloadSessionCsv(token, sessionId, user.store_id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      pushToast(
        e instanceof Error ? e.message : "L'export CSV n'a pas pu être généré pour le moment.",
        "error"
      );
    } finally {
      setDownloadingCsvId(null);
    }
  };

  const handleShare = async (row: DailySessionListItem) => {
    if (!token || !user?.store_id) return;
    setSharingId(row.id);
    try {
      const summaryRes = await fetchSummary(token, row.id, user.store_id);
      const summary = summaryRes.data;
      const dateLabel = row.session_date ? new Date(row.session_date).toLocaleDateString("fr-FR") : "—";
      const text =
        `Multi-Bilan - Résumé session\n` +
        `Date: ${dateLabel}\n` +
        `Statut: ${row.status}\n` +
        `Écart total: ${Number(summary.total_gap).toLocaleString("fr-FR")} FCFA\n` +
        `ID session: ${row.id}`;

      if (typeof navigator !== "undefined" && "share" in navigator) {
        await navigator.share({ text, title: `Session ${dateLabel}` });
        pushToast("Partage lancé.", "success");
      } else if (typeof window !== "undefined") {
        const waUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
        window.open(waUrl, "_blank", "noopener,noreferrer");
        pushToast("Ouverture de WhatsApp avec le résumé.", "info");
      }
    } catch (e) {
      pushToast(
        e instanceof Error ? e.message : "Le partage n'a pas pu être finalisé pour le moment.",
        "error"
      );
    } finally {
      setSharingId(null);
    }
  };

  const handleCopySummary = async (row: DailySessionListItem) => {
    if (!token || !user?.store_id) return;
    try {
      const summaryRes = await fetchSummary(token, row.id, user.store_id);
      const summary = summaryRes.data;
      const dateLabel = row.session_date ? new Date(row.session_date).toLocaleDateString("fr-FR") : "—";
      const text =
        `Multi-Bilan - Résumé session\n` +
        `Date: ${dateLabel}\n` +
        `Statut: ${row.status}\n` +
        `Écart total: ${Number(summary.total_gap).toLocaleString("fr-FR")} FCFA\n` +
        `ID session: ${row.id}`;

      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        pushToast("Résumé copié dans le presse-papiers.", "success");
      } else {
        pushToast("Copie non disponible sur ce navigateur.", "error");
      }
    } catch (e) {
      pushToast(e instanceof Error ? e.message : "Copie impossible.", "error");
    }
  };

  const handleAbandon = async (row: DailySessionListItem) => {
    if (!token || !user?.store_id) return;
    const reason =
      typeof window !== "undefined"
        ? window.prompt("Motif obligatoire pour marquer la session ABANDONED :", "Session interrompue")
        : null;
    if (!reason || reason.trim().length < 5) {
      pushToast("Le motif doit contenir au moins 5 caractères.", "error");
      return;
    }

    setAbandonBusyId(row.id);
    try {
      await abandonSession(token, row.id, reason.trim(), user.store_id);
      const res = await fetchSessions(token, user.store_id, {
        per_page: PER_PAGE,
        page,
        from: appliedFrom,
        to: appliedTo,
        status: appliedStatus,
      });
      setSessions(res.data.sessions);
      setMeta(res.data.meta);
      pushToast("Session marquée ABANDONED.", "success");
    } catch (e) {
      pushToast(e instanceof Error ? e.message : "Impossible de marquer la session ABANDONED.", "error");
    } finally {
      setAbandonBusyId(null);
    }
  };

  const sessionActions = (row: DailySessionListItem, mode: "mobile" | "desktop") => {
    const isM = mode === "mobile";
    const btn = (variant: "secondary" | "danger" = "secondary") =>
      buttonStyles({
        variant,
        size: "sm",
        className: isM ? "w-full justify-center" : undefined,
      });

    const pdf = (
      <button
        type="button"
        className={btn("secondary")}
        disabled={downloadingId === row.id}
        onClick={() => void handleDownloadPdf(row.id)}
      >
        <IconDownload className="transition-transform duration-300" />
        {downloadingId === row.id ? "PDF…" : "PDF"}
      </button>
    );
    const csv = (
      <button
        type="button"
        className={btn("secondary")}
        disabled={downloadingCsvId === row.id}
        onClick={() => void handleDownloadCsv(row.id)}
      >
        <IconDownload className="transition-transform duration-300" />
        {downloadingCsvId === row.id ? "CSV…" : "CSV"}
      </button>
    );
    const correct = (
      <Link
        href={`/dashboard/sessions/correct?session_id=${encodeURIComponent(row.id)}`}
        className={btn("secondary")}
      >
        Corriger
      </Link>
    );
    const share = (
      <button
        type="button"
        className={btn("secondary")}
        disabled={sharingId === row.id}
        onClick={() => void handleShare(row)}
      >
        <IconShare className={sharingId === row.id ? "animate-pulse" : "transition-transform duration-300"} />
        {sharingId === row.id ? "Partage…" : "Partager"}
      </button>
    );
    const copy = (
      <button type="button" className={btn("secondary")} onClick={() => void handleCopySummary(row)}>
        <IconCopy className="transition-transform duration-300" />
        Copier résumé
      </button>
    );
    const abandon =
      row.status === "OPEN" ? (
        <button
          type="button"
          className={btn("danger")}
          disabled={abandonBusyId === row.id}
          onClick={() => void handleAbandon(row)}
        >
          {abandonBusyId === row.id ? "Abandon…" : "Marquer ABANDONED"}
        </button>
      ) : null;

    if (isM) {
      return (
        <div className="flex flex-col gap-2">
          <div className="grid grid-cols-2 gap-2">
            {pdf}
            {csv}
          </div>
          {correct}
          {share}
          {copy}
          {abandon}
        </div>
      );
    }

    return (
      <div className="flex flex-wrap justify-end gap-2">
        {pdf}
        {csv}
        {correct}
        {share}
        {copy}
        {abandon}
      </div>
    );
  };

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
          <CardHeader title="Aucune boutique" description="Aucun magasin associé." />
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
          <Kicker className="mt-6">Historique</Kicker>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Sessions de caisse</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Retrouvez ici toutes vos sessions de caisse et leur écart total.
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

      <Card>
        <CardHeader
          title="Filtres"
          description="Sélectionnez une période pour affiner rapidement vos recherches."
        />
        <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end">
          <Field label="Du" id="f-from" className="w-full min-w-0 sm:min-w-[140px] sm:max-w-[200px]">
            <Input
              id="f-from"
              type="date"
              value={draftFrom}
              onChange={(e) => setDraftFrom(e.target.value)}
            />
          </Field>
          <Field label="Au" id="f-to" className="w-full min-w-0 sm:min-w-[140px] sm:max-w-[200px]">
            <Input id="f-to" type="date" value={draftTo} onChange={(e) => setDraftTo(e.target.value)} />
          </Field>
          <Field label="Statut" id="f-status" className="w-full min-w-0 sm:min-w-[160px] sm:max-w-[220px]">
            <Select id="f-status" value={draftStatus} onChange={(e) => setDraftStatus(e.target.value as typeof draftStatus)}>
              <option value="">Tous</option>
              <option value="OPEN">Ouverte</option>
              <option value="ABANDONED">Abandonnée</option>
              <option value="CLOSED">Clôturée</option>
              <option value="CORRECTED">Corrigée</option>
              <option value="DRAFT">Brouillon</option>
              <option value="INIT">Initialisation</option>
            </Select>
          </Field>
          <Button
            variant="secondary"
            type="button"
            className="w-full shrink-0 sm:w-auto"
            onClick={() => {
              setAppliedFrom(draftFrom.trim() || undefined);
              setAppliedTo(draftTo.trim() || undefined);
              setAppliedStatus((draftStatus || undefined) as typeof appliedStatus);
              setPage(1);
            }}
          >
            <IconFilter className="transition-transform duration-300" />
            Appliquer les filtres
          </Button>
        </div>
      </Card>

      <Card padding="none">
        <div className="border-b border-[var(--card-border)] px-6 py-4">
          <CardHeader
            title="Liste"
            description={
              meta
                ? `${meta.total} session${meta.total > 1 ? "s" : ""} — page ${meta.current_page} / ${meta.last_page}`
                : undefined
            }
          />
        </div>
        {loading ? (
          <p className="px-6 py-8 text-sm text-[var(--muted)]">Chargement…</p>
        ) : sessions.length === 0 ? (
          <p className="px-6 py-8 text-sm text-[var(--muted)]">Aucune session ne correspond à cette période.</p>
        ) : (
          <>
            <div className="space-y-3 px-4 pb-4 md:hidden">
              {sessions.map((row) => (
                <div
                  key={row.id}
                  className="rounded-xl border border-[var(--card-border)] bg-[var(--surface-elevated)]/40 p-4 tabular-nums"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-[var(--foreground)]">
                        {row.session_date
                          ? new Date(row.session_date).toLocaleDateString("fr-FR")
                          : "—"}
                      </p>
                      <span
                        className={`mt-1 inline-flex rounded-full border px-2 py-0.5 text-xs font-semibold ${statusBadgeClass(row.status)}`}
                      >
                        {statusLabel(row.status)}
                      </span>
                    </div>
                    <p className="text-right text-sm font-medium">{formatGap(row.total_gap)}</p>
                  </div>
                  <p className="mt-2 text-xs text-[var(--muted)]">
                    Clôture :{" "}
                    {row.closed_at
                      ? new Date(row.closed_at).toLocaleString("fr-FR", {
                          dateStyle: "short",
                          timeStyle: "short",
                        })
                      : "—"}
                  </p>
                  {row.status === "ABANDONED" && row.correction_note ? (
                    <p className="mt-2 text-xs text-[var(--muted)]" title={row.correction_note}>
                      Motif : {row.correction_note}
                    </p>
                  ) : null}
                  <div className="mt-4 border-t border-[var(--card-border)] pt-4">{sessionActions(row, "mobile")}</div>
                </div>
              ))}
            </div>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[780px] text-sm">
                <thead>
                  <tr className="border-b border-[var(--card-border)] bg-[var(--surface-elevated)]/60 text-left text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                    <th className="px-6 py-3">Date</th>
                    <th className="px-6 py-3">Statut</th>
                    <th className="px-6 py-3 text-right">Écart total</th>
                    <th className="px-6 py-3">Clôture</th>
                    <th className="px-6 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--card-border)]">
                  {sessions.map((row) => (
                    <tr key={row.id} className="tabular-nums hover:bg-[var(--accent-muted)]/20">
                      <td className="px-6 py-3">
                        {row.session_date
                          ? new Date(row.session_date).toLocaleDateString("fr-FR")
                          : "—"}
                      </td>
                      <td className="px-6 py-3">
                        <span
                          className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-semibold ${statusBadgeClass(row.status)}`}
                        >
                          {statusLabel(row.status)}
                        </span>
                        {row.status === "ABANDONED" && row.correction_note ? (
                          <p className="mt-1 max-w-[280px] truncate text-xs text-[var(--muted)]" title={row.correction_note}>
                            Motif: {row.correction_note}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-6 py-3 text-right font-medium">{formatGap(row.total_gap)}</td>
                      <td className="px-6 py-3 text-[var(--muted)]">
                        {row.closed_at
                          ? new Date(row.closed_at).toLocaleString("fr-FR", {
                              dateStyle: "short",
                              timeStyle: "short",
                            })
                          : "—"}
                      </td>
                      <td className="px-6 py-3">{sessionActions(row, "desktop")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
        {meta && meta.last_page > 1 ? (
          <div className="flex flex-col gap-3 border-t border-[var(--card-border)] px-4 py-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-4 sm:px-6">
            <Button
              variant="secondary"
              size="sm"
              className="w-full sm:w-auto"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Page précédente
            </Button>
            <span className="text-center text-sm text-[var(--muted)] sm:order-none">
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
