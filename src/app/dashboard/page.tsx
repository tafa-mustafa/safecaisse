"use client";

import { TOKEN_KEY, USER_KEY } from "@/lib/auth-storage";
import {
  downloadMonthlyCsv,
  downloadMonthlyPdf,
  fetchDashboardGaps,
  fetchDashboardOverview,
  fetchSummary,
  fetchTodaySession,
  fetchWalletEvolution,
  logout,
  type AuthUser,
  type GapPoint,
  type SessionData,
  type SessionSummary,
  type WalletEvolutionSeries,
} from "@/lib/backend";
import { buttonStyles } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { IconList, IconLogout, IconRefresh, IconUser, IconArrowLeft } from "@/components/ui/icons";
import { BrandMark, Kicker, PageShell } from "@/components/ui/page-shell";
import { useToast } from "@/components/ui/toast-provider";
import { Input } from "@/components/ui/field";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";

function severityBg(s: GapPoint["severity"]) {
  if (s === "critical") return "bg-red-500 shadow-[0_0_12px_rgba(239,68,68,0.35)]";
  if (s === "minor") return "bg-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.35)]";
  return "bg-slate-500 shadow-[0_0_12px_rgba(100,116,139,0.3)]";
}

function StatCard({
  label,
  value,
  sub,
}: {
  label: string;
  value: ReactNode;
  sub?: string;
}) {
  return (
    <div className="stat-card-touch-fix group relative overflow-hidden rounded-3xl border border-[var(--card-border)] bg-[var(--card)] p-5 shadow-[0_8px_32px_-8px_rgba(15,23,42,0.1)] backdrop-blur-xl transition-[transform,box-shadow,border-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-[var(--accent)]/20 hover:shadow-[0_16px_48px_-12px_rgba(246,21,0,0.12)] dark:shadow-black/30 dark:hover:shadow-[#F61500]/10">
      <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-gradient-to-br from-[var(--accent)]/20 to-[#ff7a66]/10 blur-3xl transition-all duration-500" />
      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">{label}</p>
      <p className="mt-2 text-2xl font-semibold tabular-nums tracking-tight text-[var(--foreground)]">{value}</p>
      {sub ? <p className="mt-1 text-xs text-[var(--muted)]">{sub}</p> : null}
    </div>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const { pushToast } = useToast();
  const [bootChecked, setBootChecked] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [overview, setOverview] = useState<Awaited<
    ReturnType<typeof fetchDashboardOverview>
  >["data"] | null>(null);
  const [gaps, setGaps] = useState<GapPoint[]>([]);
  const [series, setSeries] = useState<WalletEvolutionSeries[]>([]);
  const [todaySession, setTodaySession] = useState<SessionData | null>(null);
  const [todaySummary, setTodaySummary] = useState<SessionSummary | null>(null);
  const [refreshingToday, setRefreshingToday] = useState(false);
  const [downloadingMonthlyCsv, setDownloadingMonthlyCsv] = useState(false);
  const [downloadingMonthly, setDownloadingMonthly] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [month, setMonth] = useState("");

  useEffect(() => {
    const d = new Date();
    setMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  }, []);

  useEffect(() => {
    try {
      const t = localStorage.getItem(TOKEN_KEY);
      const u = localStorage.getItem(USER_KEY);
      if (!t || !u) {
        router.replace("/");
        return;
      }
      const parsed = JSON.parse(u) as AuthUser;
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
    } catch {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      router.replace("/");
    } finally {
      setBootChecked(true);
    }
  }, [router]);

  useEffect(() => {
    if (!token || !user?.store_id || !month) {
      return;
    }
    let cancelled = false;

    void fetchDashboardOverview(token, user.store_id!)
      .then((ov) => {
        if (!cancelled) setOverview(ov.data);
      })
      .catch((e) => {
        if (!cancelled) {
          pushToast(
            e instanceof Error ? e.message : "Impossible de charger la vue d'ensemble du dashboard.",
            "error"
          );
        }
      });

    void fetchDashboardGaps(token, user.store_id!, "30d")
      .then((gp) => {
        if (!cancelled) setGaps(gp.data.points);
      })
      .catch((e) => {
        if (!cancelled) {
          pushToast(
            e instanceof Error ? e.message : "Impossible de charger les écarts des 30 derniers jours.",
            "error"
          );
        }
      });

    void fetchWalletEvolution(token, user.store_id!, month)
      .then((ev) => {
        if (!cancelled) setSeries(ev.data.series);
      })
      .catch((e) => {
        if (!cancelled) {
          pushToast(
            e instanceof Error ? e.message : "Impossible de charger l'évolution des soldes.",
            "error"
          );
        }
      });

    void fetchTodaySession(token, user.store_id!)
      .then(async (ts) => {
        if (cancelled) return;
        setTodaySession(ts.data);
        if (ts.data?.id && ts.data.status === "CLOSED") {
          try {
            const sum = await fetchSummary(token, ts.data.id, user.store_id!);
            if (!cancelled) setTodaySummary(sum.data);
          } catch (e) {
            if (!cancelled) {
              setTodaySummary(null);
              pushToast(
                e instanceof Error ? e.message : "Impossible de charger le rapport détaillé du jour.",
                "error"
              );
            }
          }
        } else if (!cancelled) {
          setTodaySummary(null);
        }
      })
      .catch((e) => {
        if (!cancelled) {
          setTodaySession(null);
          setTodaySummary(null);
          pushToast(
            e instanceof Error ? e.message : "Impossible de charger la session du jour.",
            "error"
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token, user?.store_id, month, pushToast]);

  const maxBar = useMemo(() => {
    if (gaps.length === 0) return 1;
    return Math.max(...gaps.map((p) => Math.abs(p.total_gap)), 1);
  }, [gaps]);

  const handleMonthlyPdf = async () => {
    if (!token || !user?.store_id) return;
    setDownloadingMonthly(true);
    try {
      const { blob, fileName } = await downloadMonthlyPdf(token, user.store_id, month);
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
        e instanceof Error ? e.message : "L'export PDF mensuel n'a pas pu être généré pour le moment.",
        "error"
      );
    } finally {
      setDownloadingMonthly(false);
    }
  };

  const handleMonthlyCsv = async () => {
    if (!token || !user?.store_id) return;
    setDownloadingMonthlyCsv(true);
    try {
      const { blob, fileName } = await downloadMonthlyCsv(token, user.store_id, month);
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
        e instanceof Error ? e.message : "L'export CSV mensuel n'a pas pu être généré pour le moment.",
        "error"
      );
    } finally {
      setDownloadingMonthlyCsv(false);
    }
  };

  const handleLogout = async () => {
    if (!token) return;
    setLoggingOut(true);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    router.replace("/");
    void logout(token).catch(() => {
      // Déconnexion API en arrière-plan; l'UI est déjà sortie.
    });
  };

  const handleCopyStoreId = async () => {
    if (!user?.store_id) return;
    try {
      await navigator.clipboard.writeText(user.store_id);
      pushToast("Identifiant boutique copié dans le presse-papiers.", "success");
    } catch {
      pushToast("Impossible de copier l'identifiant boutique.", "error");
    }
  };

  const handleRefreshToday = async () => {
    if (!token || !user?.store_id) return;
    setRefreshingToday(true);
    try {
      const ts = await fetchTodaySession(token, user.store_id);
      setTodaySession(ts.data);
      if (ts.data?.id && ts.data.status === "CLOSED") {
        const sum = await fetchSummary(token, ts.data.id, user.store_id);
        setTodaySummary(sum.data);
      } else {
        setTodaySummary(null);
      }
      pushToast("Bilan du jour rafraîchi.", "success");
    } catch (e) {
      pushToast(
        e instanceof Error ? e.message : "Impossible de rafraîchir le bilan du jour pour le moment.",
        "error"
      );
    } finally {
      setRefreshingToday(false);
    }
  };

  if (!bootChecked) {
    return (
      <PageShell narrow className="items-center justify-center py-24">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="h-10 w-10 animate-pulse rounded-full bg-[var(--accent-muted)]" />
          <p className="text-sm text-[var(--muted)]">Chargement du tableau de bord…</p>
        </div>
      </PageShell>
    );
  }

  if (!token || !user) {
    return null;
  }

  if (!user.store_id) {
    if (user.role === "super_admin") {
      return (
        <PageShell narrow className="justify-center py-16">
          <Card>
            <CardHeader
              title="Super-administrateur"
              description="Ce compte n’est pas rattaché à une boutique. Ouvrez la console SaaS pour piloter les plans et les magasins."
            />
            <Link
              href="/dashboard/admin/saas"
              className={buttonStyles({ variant: "secondary", size: "md", className: "inline-flex" })}
            >
              Plateforme SaaS
            </Link>
          </Card>
        </PageShell>
      );
    }
    return (
      <PageShell narrow className="justify-center py-16">
        <Card>
          <CardHeader title="Aucune boutique" description="Ce compte n’est associé à aucun point de vente." />
          <Link href="/" className={buttonStyles({ variant: "secondary", size: "md" })}>
            Retour à l’accueil
          </Link>
        </Card>
      </PageShell>
    );
  }

  return (
    <PageShell className="gap-10 pb-16 pt-8 sm:pt-12">
      <header className="flex flex-col gap-6 border-b border-[var(--card-border)] pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <BrandMark />
          <Kicker className="mt-6">Multi-Bilan</Kicker>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Tableau de bord propriétaire</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">
            {user.name}
            <span className="mx-2 text-[var(--card-border)]">·</span>
            Vue claire de vos écarts, soldes et tendances
          </p>
        </div>
        <nav className="flex gap-2 overflow-x-auto pb-1 sm:flex-row sm:flex-wrap sm:overflow-visible">
          {user.role === "super_admin" ? (
            <Link
              href="/dashboard/admin/saas"
              className={buttonStyles({ variant: "secondary", size: "sm", className: "w-full justify-center sm:w-auto" })}
            >
              Plateforme SaaS
            </Link>
          ) : null}
          <Link
            href="/dashboard/sessions"
            className={buttonStyles({ variant: "secondary", size: "sm", className: "w-full justify-center sm:w-auto" })}
          >
            <IconList className="transition-transform duration-300" />
            Historique des sessions
          </Link>
          <Link
            href="/dashboard/settings"
            className={buttonStyles({ variant: "secondary", size: "sm", className: "w-full justify-center sm:w-auto" })}
          >
            <IconUser className="transition-transform duration-300" />
            Profil & boutique
          </Link>
          <Link
            href="/dashboard/audit-logs"
            className={buttonStyles({ variant: "secondary", size: "sm", className: "w-full justify-center sm:w-auto" })}
          >
            <IconList className="transition-transform duration-300" />
            Journal d&apos;audit
          </Link>
          <Link href="/" className={buttonStyles({ variant: "secondary", size: "sm", className: "w-full justify-center sm:w-auto" })}>
            <IconArrowLeft className="transition-transform duration-300" />
            Caisse assistant
          </Link>
          <button
            type="button"
            onClick={() => void handleLogout()}
            disabled={loggingOut}
            className={buttonStyles({ variant: "secondary", size: "sm", className: "w-full justify-center sm:w-auto" })}
          >
              <IconLogout className="transition-transform duration-300" />
            {loggingOut ? "Déconnexion..." : "Déconnexion"}
          </button>
        </nav>
      </header>

      {overview && (
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Écart aujourd’hui"
            value={
              overview.today_gap === null ? "—" : `${overview.today_gap.toLocaleString("fr-FR")} FCFA`
            }
          />
          <StatCard
            label="Écart du mois"
            value={`${overview.month_gap_total.toLocaleString("fr-FR")} FCFA`}
          />
          <StatCard
            label="Seuil d’alerte"
            value={`${overview.alert_threshold.toLocaleString("fr-FR")} FCFA`}
          />
          <StatCard
            label="Wallet le plus déficitaire"
            value={
              overview.worst_wallet
                ? `${overview.worst_wallet.name}`
                : "—"
            }
            sub={
              overview.worst_wallet
                ? `${overview.worst_wallet.total_gap.toLocaleString("fr-FR")} FCFA ce mois-ci`
                : undefined
            }
          />
        </section>
      )}

      <Card>
        <CardHeader title="Profil propriétaire" description="Vos informations essentielles, en un coup d'oeil." />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <p className="text-sm text-[var(--muted)]">
              Connecté en tant que <span className="font-semibold text-[var(--foreground)]">{user.name}</span>
            </p>
            <p className="text-xs text-[var(--muted)]">
              ID boutique:{" "}
              <span className="rounded-md border border-[var(--card-border)] bg-[var(--surface-elevated)] px-2 py-1 font-mono text-[var(--foreground)]">
                {user.store_id}
              </span>
              <button
                type="button"
                onClick={() => void handleCopyStoreId()}
                className="ml-2 inline-flex rounded-md border border-[var(--card-border)] px-2 py-1 text-[11px] font-semibold text-[var(--foreground)] transition hover:bg-[var(--surface-elevated)]"
              >
                Copier
              </button>
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Link href="/dashboard/settings" className={buttonStyles({ variant: "secondary", size: "sm", className: "w-full justify-center sm:w-auto" })}>
              <IconUser className="transition-transform duration-300" />
              Modifier mon profil
            </Link>
            <button
              type="button"
              onClick={() => void handleLogout()}
              disabled={loggingOut}
              className={buttonStyles({ variant: "secondary", size: "sm", className: "w-full justify-center sm:w-auto" })}
            >
              <IconLogout className="transition-transform duration-300" />
              {loggingOut ? "Déconnexion..." : "Se déconnecter"}
            </button>
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader
          title="Bilan du jour"
          description="Suivi en temps réel de la session quotidienne et rapport détaillé en fin de journée."
          action={
            <button
              type="button"
              className={buttonStyles({ variant: "secondary", size: "sm", className: "w-full justify-center sm:w-auto" })}
              disabled={refreshingToday}
              onClick={() => void handleRefreshToday()}
            >
              <IconRefresh className={refreshingToday ? "animate-spin" : "transition-transform duration-300"} />
              {refreshingToday ? "Rafraîchissement..." : "Rafraîchir le bilan du jour"}
            </button>
          }
        />
        {!todaySession ? (
          <p className="text-sm text-[var(--muted)]">Aucune session ouverte ou clôturée pour aujourd&apos;hui.</p>
        ) : todaySession.status === "OPEN" ? (
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/60 bg-amber-500 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white shadow-sm shadow-amber-900/20">
              <span className="h-2 w-2 rounded-full bg-white" />
              Session ouverte
            </div>
            <p className="text-sm text-[var(--muted)]">
              La session du {new Date(todaySession.session_date).toLocaleDateString("fr-FR")} est en cours. Le rapport détaillé apparaîtra automatiquement après clôture.
            </p>
            <Link href="/dashboard/sessions" className={buttonStyles({ variant: "secondary", size: "sm", className: "w-full justify-center sm:w-auto" })}>
              <IconList className="transition-transform duration-300" />
              Voir toutes les sessions
            </Link>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/60 bg-emerald-500 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white shadow-sm shadow-emerald-900/20">
              <span className="h-2 w-2 rounded-full bg-white" />
              Session clôturée
            </div>
            {todaySummary ? (
              <div className="overflow-hidden rounded-xl border border-[var(--card-border)]">
                <div className="border-b border-[var(--card-border)] bg-[var(--surface-elevated)]/70 px-4 py-3 text-sm">
                  <span className="text-[var(--muted)]">Date: </span>
                  <span className="font-semibold">{todaySummary.session_date}</span>
                </div>
                <div className="space-y-3 p-3 md:hidden">
                  {todaySummary.wallets.map((item) => (
                    <div key={item.wallet_id} className="rounded-xl border border-[var(--card-border)] bg-[var(--surface-elevated)]/60 p-3 text-sm">
                      <p className="truncate font-mono text-xs text-[var(--muted)]">{item.wallet_id}</p>
                      <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 tabular-nums">
                        <span className="text-[var(--muted)]">Matin</span><span className="text-right">{item.morning}</span>
                        <span className="text-[var(--muted)]">Entrées</span><span className="text-right">{item.in}</span>
                        <span className="text-[var(--muted)]">Sorties</span><span className="text-right">{item.out}</span>
                        <span className="text-[var(--muted)]">Attendu</span><span className="text-right">{item.expected_evening}</span>
                        <span className="text-[var(--muted)]">Réel</span><span className="text-right">{item.real_evening}</span>
                        <span className="font-semibold text-[var(--muted)]">Écart</span><span className="text-right font-semibold">{item.gap}</span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="hidden overflow-x-auto md:block">
                  <table className="min-w-full text-sm">
                    <thead>
                      <tr className="border-b border-[var(--card-border)] bg-[var(--surface-elevated)]/80 text-left text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                        <th className="whitespace-nowrap px-4 py-3">Wallet</th>
                        <th className="whitespace-nowrap px-4 py-3 text-right">Matin</th>
                        <th className="whitespace-nowrap px-4 py-3 text-right">Entrées</th>
                        <th className="whitespace-nowrap px-4 py-3 text-right">Sorties</th>
                        <th className="whitespace-nowrap px-4 py-3 text-right">Attendu</th>
                        <th className="whitespace-nowrap px-4 py-3 text-right">Réel</th>
                        <th className="whitespace-nowrap px-4 py-3 text-right">Écart</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--card-border)]">
                      {todaySummary.wallets.map((item) => (
                        <tr key={item.wallet_id} className="tabular-nums transition-colors hover:bg-[var(--accent-muted)]/30">
                          <td className="max-w-[140px] truncate px-4 py-3 font-mono text-xs">{item.wallet_id}</td>
                          <td className="px-4 py-3 text-right">{item.morning}</td>
                          <td className="px-4 py-3 text-right">{item.in}</td>
                          <td className="px-4 py-3 text-right">{item.out}</td>
                          <td className="px-4 py-3 text-right">{item.expected_evening}</td>
                          <td className="px-4 py-3 text-right">{item.real_evening}</td>
                          <td className="px-4 py-3 text-right font-semibold">{item.gap}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="border-t border-[var(--card-border)] bg-[var(--accent-muted)]/40 px-4 py-3 text-sm font-semibold">
                  Écart total : {todaySummary.total_gap.toLocaleString("fr-FR")} FCFA
                </div>
              </div>
            ) : (
              <p className="text-sm text-[var(--muted)]">Le rapport détaillé du jour est en cours de chargement.</p>
            )}
          </div>
        )}
      </Card>

      <Card>
        <CardHeader
          title="Écarts sur 30 jours"
          description="Rouge: critique, ambre: modéré, vert: équilibré."
        />
        <div className="flex h-44 touch-pan-x items-end gap-1 overflow-x-auto rounded-xl bg-[var(--surface-elevated)]/40 px-2 pb-2 pt-4 [-webkit-overflow-scrolling:touch] dark:bg-slate-900/30">
          {gaps.map((p) => (
            <div key={p.date} className="flex min-w-[12px] flex-1 flex-col items-center justify-end gap-2">
              <div
                className={`w-full max-w-[14px] rounded-t-md transition-transform duration-200 hover:scale-y-105 ${severityBg(p.severity)}`}
                style={{
                  height: `${Math.min(100, (Math.abs(p.total_gap) / maxBar) * 100)}%`,
                  minHeight: "6px",
                }}
                title={`${p.date}: ${p.total_gap}`}
              />
              <span className="rotate-45 text-[9px] tabular-nums text-[var(--muted)]">{p.date.slice(8)}</span>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <CardHeader title="Calendrier des écarts" description="30 derniers jours, un indicateur par jour." />
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
          {gaps.map((p) => (
            <div
              key={p.date}
              className={`aspect-square rounded-lg ${severityBg(p.severity)} transition-transform hover:scale-105`}
              title={`${p.date}: ${p.total_gap}`}
            />
          ))}
        </div>
      </Card>

      <Card>
        <CardHeader
          title="Évolution des soldes (clôture soir)"
          action={
            <div className="flex w-full max-w-full flex-col gap-2 sm:w-auto sm:max-w-none">
              <label htmlFor="dash-month" className="text-[9px] font-semibold uppercase tracking-wide text-[var(--muted)]">
                Mois
              </label>
              <Input
                id="dash-month"
                className="py-2 text-sm"
                type="month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
              />
              <button
                type="button"
                className={buttonStyles({ variant: "secondary", size: "sm", className: "w-full justify-center" })}
                disabled={downloadingMonthly}
                onClick={() => void handleMonthlyPdf()}
              >
                {downloadingMonthly ? "Export…" : "PDF mensuel"}
              </button>
              <button
                type="button"
                className={buttonStyles({ variant: "secondary", size: "sm", className: "w-full justify-center" })}
                disabled={downloadingMonthlyCsv}
                onClick={() => void handleMonthlyCsv()}
              >
                {downloadingMonthlyCsv ? "Export…" : "CSV mensuel"}
              </button>
            </div>
          }
        />
        <div className="space-y-8">
          {series.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">Aucune session clôturée sur ce mois pour le moment.</p>
          ) : (
            series.map((s) => {
              const maxVal = Math.max(...s.points.map((x) => x.evening_balance), 1);
              return (
                <div key={s.wallet_id}>
                  <p className="text-sm font-semibold" style={{ color: s.color }}>
                    {s.name}
                  </p>
                  <div className="mt-3 flex h-28 touch-pan-x items-end gap-1 overflow-x-auto rounded-xl bg-[var(--surface-elevated)]/40 px-2 pb-2 pt-4 [-webkit-overflow-scrolling:touch] dark:bg-slate-900/30">
                    {s.points.map((pt) => (
                      <div key={pt.date} className="flex min-w-[14px] flex-1 flex-col items-center justify-end gap-2">
                        <div
                          className="w-full max-w-[20px] rounded-t-md opacity-90 transition-opacity hover:opacity-100"
                          style={{
                            height: `${(pt.evening_balance / maxVal) * 100}%`,
                            minHeight: "6px",
                            backgroundColor: s.color,
                          }}
                          title={`${pt.date}: ${pt.evening_balance}`}
                        />
                        <span className="text-[9px] tabular-nums text-[var(--muted)]">{pt.date.slice(8)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </Card>
    </PageShell>
  );
}
