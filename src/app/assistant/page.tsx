"use client";

import { TOKEN_KEY, USER_KEY } from "@/lib/auth-storage";
import {
  addFlow,
  closeSession,
  fetchHealth,
  fetchSessions,
  fetchSummary,
  fetchTodaySession,
  fetchWallets,
  loginAssistant,
  loginOwner,
  type AuthUser,
  type SessionSummary,
  type Wallet,
  openSession,
} from "@/lib/backend";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/field";
import { BrandMark, Kicker, PageShell } from "@/components/ui/page-shell";
import { IconCalendar, IconCheck, IconLock, IconLogout, IconPlay, IconPlus } from "@/components/ui/icons";
import { useToast } from "@/components/ui/toast-provider";
import { cn } from "@/lib/cn";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useOnline } from "@/hooks/use-online";
import {
  clearDraft,
  enqueueFlow,
  flushFlowQueue,
  loadDraft,
  pendingFlowCount,
  saveDraft,
} from "@/lib/assistant-offline";

type RoleChoice = "owner" | "assistant";

export default function Home() {
  const router = useRouter();
  const { pushToast } = useToast();
  const online = useOnline();
  const draftHydratedRef = useRef(false);
  const historyAutoLoadedRef = useRef(false);
  const [offlineQueueCount, setOfflineQueueCount] = useState(0);
  const [mode, setMode] = useState<RoleChoice>("assistant");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [ownerOtp, setOwnerOtp] = useState("");
  const [storeId, setStoreId] = useState("");
  const [pin, setPin] = useState("");

  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [summary, setSummary] = useState<SessionSummary | null>(null);
  const [historySummary, setHistorySummary] = useState<SessionSummary | null>(null);
  const [historyDate, setHistoryDate] = useState("");
  const [historyBusy, setHistoryBusy] = useState(false);
  const [historyQueried, setHistoryQueried] = useState(false);
  const [health, setHealth] = useState("Vérification du service…");

  const [morning, setMorning] = useState<Record<string, string>>({});
  const [evening, setEvening] = useState<Record<string, string>>({});
  const [flowWalletId, setFlowWalletId] = useState("");
  const [flowType, setFlowType] = useState<"IN" | "OUT">("OUT");
  const [flowAmount, setFlowAmount] = useState("0");
  const [flowLabel, setFlowLabel] = useState("");
  const [morningPinnedTotal, setMorningPinnedTotal] = useState<number | null>(null);
  const [sessionLocked, setSessionLocked] = useState(false);
  const [todayIso, setTodayIso] = useState("");
  const [todayLabel, setTodayLabel] = useState("");
  const [busy, setBusy] = useState(false);

  const resolvedStoreId = useMemo(() => {
    if (user?.role === "assistant") {
      return user.store_id ?? undefined;
    }
    return storeId || user?.store_id || undefined;
  }, [storeId, user]);

  const parseAmount = (value: string | undefined): number => {
    if (!value) return 0;
    const normalized = value.replace(",", ".").trim();
    const n = Number(normalized);
    return Number.isFinite(n) ? n : 0;
  };

  const formatFcfa = (value: number): string =>
    `${value.toLocaleString("fr-FR", { maximumFractionDigits: 2 })} FCFA`;

  useEffect(() => {
    const now = new Date();
    setTodayIso(now.toISOString().slice(0, 10));
    setTodayLabel(
      now.toLocaleDateString("fr-FR", {
        weekday: "long",
        day: "2-digit",
        month: "long",
        year: "numeric",
      })
    );
  }, []);

  const morningTotal = useMemo(
    () => wallets.reduce((sum, wallet) => sum + parseAmount(morning[wallet.id]), 0),
    [wallets, morning]
  );

  const eveningTotal = useMemo(
    () => wallets.reduce((sum, wallet) => sum + parseAmount(evening[wallet.id]), 0),
    [wallets, evening]
  );

  useEffect(() => {
    draftHydratedRef.current = false;
  }, [resolvedStoreId]);

  useEffect(() => {
    setOfflineQueueCount(pendingFlowCount());
  }, []);

  useEffect(() => {
    setHistoryDate(todayIso);
  }, [todayIso]);

  useEffect(() => {
    if (!token || !resolvedStoreId || !historyDate) {
      return;
    }
    if (historyAutoLoadedRef.current || historyDate !== todayIso) {
      return;
    }

    historyAutoLoadedRef.current = true;
    void (async () => {
      try {
        const sessionsRes = await fetchSessions(token, resolvedStoreId, {
          from: historyDate,
          to: historyDate,
          per_page: 5,
          page: 1,
        });
        const selected = sessionsRes.data.sessions[0];
        if (!selected) {
          setHistorySummary(null);
          setHistoryQueried(true);
          return;
        }
        const summaryRes = await fetchSummary(token, selected.id, resolvedStoreId);
        setHistorySummary(summaryRes.data);
        setHistoryQueried(true);
      } catch {
        setHistorySummary(null);
        setHistoryQueried(true);
      }
    })();
  }, [token, resolvedStoreId, historyDate, todayIso]);

  useEffect(() => {
    if (user?.role !== "assistant" || !resolvedStoreId || wallets.length === 0) {
      return;
    }
    if (draftHydratedRef.current) {
      return;
    }
    const d = loadDraft(resolvedStoreId);
    if (d) {
      setMorning((prev) => ({ ...prev, ...d.morning }));
      setEvening((prev) => ({ ...prev, ...d.evening }));
      if (d.flowWalletId && wallets.some((w) => w.id === d.flowWalletId)) {
        setFlowWalletId(d.flowWalletId);
      }
      setFlowType(d.flowType);
      setFlowAmount(d.flowAmount);
      setFlowLabel(d.flowLabel);
    }
    draftHydratedRef.current = true;
  }, [user?.role, resolvedStoreId, wallets]);

  useEffect(() => {
    if (user?.role !== "assistant" || !resolvedStoreId) {
      return;
    }
    if (!draftHydratedRef.current) {
      return;
    }
    saveDraft(resolvedStoreId, {
      morning,
      evening,
      flowWalletId,
      flowType,
      flowAmount,
      flowLabel,
    });
  }, [user?.role, resolvedStoreId, morning, evening, flowWalletId, flowType, flowAmount, flowLabel]);

  useEffect(() => {
    if (!online || !token || !sessionId || !resolvedStoreId || user?.role !== "assistant") {
      return;
    }
    void (async () => {
      const n = await flushFlowQueue(token);
      setOfflineQueueCount(pendingFlowCount());
      if (n > 0) {
        pushToast(
          `${n} flux hors ligne synchronisé${n > 1 ? "s" : ""}.`,
          "success"
        );
      }
    })();
  }, [online, token, sessionId, resolvedStoreId, user?.role, pushToast]);

  useEffect(() => {
    const savedToken = localStorage.getItem(TOKEN_KEY);
    const savedUser = localStorage.getItem(USER_KEY);
    if (savedToken && savedUser) {
      setToken(savedToken);
      setUser(JSON.parse(savedUser) as AuthUser);
      pushToast("Session restaurée. Heureux de vous revoir.", "success");
    }
  }, [pushToast]);

  useEffect(() => {
    fetchHealth()
      .then((result) =>
        setHealth(`${result.data.status.toUpperCase()}, ${result.data.service}`)
      )
      .catch((error: unknown) => setHealth(error instanceof Error ? error.message : "Le service est indisponible pour le moment."));
  }, []);

  useEffect(() => {
    if (!token || !user || user.role !== "assistant" || !resolvedStoreId) {
      return;
    }

    const load = async () => {
      try {
        const walletRes = await fetchWallets(token, resolvedStoreId);
        const walletData = walletRes.data;
        setWallets(walletData);
        if (walletData.length > 0) {
          setFlowWalletId((prev) =>
            prev && walletData.some((w) => w.id === prev) ? prev : walletData[0]!.id
          );
        }

        const todayRes = await fetchTodaySession(token, resolvedStoreId);
        if (todayRes.data?.id) {
          setSessionId(todayRes.data.id);
          setSessionLocked(true);
          setMorningPinnedTotal(null);
          const summaryRes = await fetchSummary(token, todayRes.data.id, resolvedStoreId);
          setSummary(summaryRes.data);
        }
      } catch (error) {
        pushToast(
          error instanceof Error ? error.message : "Impossible de charger les données.",
          "error"
        );
      }
    };

    void load();
  }, [token, resolvedStoreId, user, pushToast]);

  useEffect(() => {
    if (!token || !user) {
      return;
    }
    if (user.role === "owner") {
      if (!user.onboarding_completed_at) {
        router.replace("/onboarding");
      } else {
        router.replace("/dashboard");
      }
      return;
    }
    if (user.role === "super_admin") {
      router.replace("/dashboard");
    }
  }, [token, user, router]);

  const handleLogin = async () => {
    setBusy(true);
    try {
      const response =
        mode === "owner"
          ? await loginOwner(email, password, ownerOtp.trim() || undefined)
          : await loginAssistant(storeId, pin);

      setToken(response.data.token);
      setUser(response.data.user);
      localStorage.setItem(TOKEN_KEY, response.data.token);
      localStorage.setItem(USER_KEY, JSON.stringify(response.data.user));
      if (response.data.user.role === "owner") {
        if (!response.data.user.onboarding_completed_at) {
          router.replace("/onboarding");
        } else {
          router.replace("/dashboard");
        }
        return;
      }
      if (response.data.user.role === "super_admin") {
        router.replace("/dashboard");
        return;
      }
      pushToast("Connexion réussie.", "success");
    } catch (error) {
      pushToast(
        error instanceof Error ? error.message : "Connexion impossible. Vérifiez vos identifiants puis réessayez.",
        "error"
      );
    } finally {
      setBusy(false);
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    setSessionId(null);
    setSessionLocked(false);
    setMorningPinnedTotal(null);
    setHistorySummary(null);
    setHistoryDate(todayIso);
    setHistoryQueried(false);
    historyAutoLoadedRef.current = false;
    setSummary(null);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    pushToast("Vous êtes déconnecté.", "info");
  };

  const handleOpen = async () => {
    if (!token || wallets.length === 0) return;
    if (!online) {
      pushToast("Une connexion est nécessaire pour ouvrir la session.", "error");
      return;
    }
    setBusy(true);
    try {
      const balances = wallets.map((wallet) => ({
        wallet_id: wallet.id,
        amount: Number(morning[wallet.id] ?? "0"),
      }));
      const response = await openSession(token, balances, resolvedStoreId);
      setSessionId(response.data.id);
      setMorningPinnedTotal(morningTotal);
      setSessionLocked(false);
      pushToast("Session ouverte avec succès.", "success");
    } catch (error) {
      pushToast(
        error instanceof Error ? error.message : "Impossible d'ouvrir la session pour l'instant.",
        "error"
      );
    } finally {
      setBusy(false);
    }
  };

  const handleAddFlow = async () => {
    if (!token || !sessionId || !flowWalletId || !resolvedStoreId) return;
    if (!sessionLocked) {
      pushToast("Confirmez d'abord le bilan matin pour verrouiller la session.", "info");
      return;
    }
    if (!online) {
      enqueueFlow({
        sessionId,
        storeId: resolvedStoreId,
        wallet_id: flowWalletId,
        type: flowType,
        amount: Number(flowAmount),
        label: flowLabel,
      });
      setOfflineQueueCount(pendingFlowCount());
      pushToast("Flux mis en file d’attente. Synchronisation au retour du réseau.", "info");
      setFlowLabel("");
      setFlowAmount("0");
      return;
    }
    setBusy(true);
    try {
      await addFlow(
        token,
        sessionId,
        {
          wallet_id: flowWalletId,
          type: flowType,
          amount: Number(flowAmount),
          label: flowLabel,
        },
        resolvedStoreId
      );
      pushToast("Flux enregistré.", "success");
      setFlowLabel("");
      setFlowAmount("0");
    } catch (error) {
      pushToast(
        error instanceof Error ? error.message : "Impossible d'ajouter ce flux pour l'instant.",
        "error"
      );
    } finally {
      setBusy(false);
    }
  };

  const handleClose = async () => {
    if (!token || !sessionId) return;
    if (!sessionLocked) {
      pushToast("Confirmez d'abord le bilan matin pour verrouiller la session.", "info");
      return;
    }
    if (!online) {
      pushToast("Une connexion est nécessaire pour clôturer la session.", "error");
      return;
    }
    setBusy(true);
    try {
      const balances = wallets.map((wallet) => ({
        wallet_id: wallet.id,
        amount: Number(evening[wallet.id] ?? "0"),
      }));
      const response = await closeSession(token, sessionId, balances, resolvedStoreId);
      setSummary(response.data);
      if (resolvedStoreId) {
        clearDraft(resolvedStoreId);
      }
      pushToast("Session clôturée. Le récapitulatif est disponible ci-dessous.", "success");
    } catch (error) {
      pushToast(
        error instanceof Error ? error.message : "Impossible de clôturer la session pour l'instant.",
        "error"
      );
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmSessionLock = () => {
    if (!sessionId) return;
    setSessionLocked(true);
    pushToast("Bilan matin confirmé. Session verrouillée.", "success");
  };

  const handleLoadHistory = async () => {
    if (!token || !resolvedStoreId || !historyDate) return;
    setHistoryBusy(true);
    setHistoryQueried(false);
    try {
      const sessionsRes = await fetchSessions(token, resolvedStoreId, {
        from: historyDate,
        to: historyDate,
        per_page: 5,
        page: 1,
      });
      const selected = sessionsRes.data.sessions[0];
      if (!selected) {
        setHistorySummary(null);
        setHistoryQueried(true);
        pushToast("Aucune session trouvée pour cette date.", "info");
        return;
      }
      const summaryRes = await fetchSummary(token, selected.id, resolvedStoreId);
      setHistorySummary(summaryRes.data);
      setHistoryQueried(true);
      pushToast("Historique chargé.", "success");
    } catch (error) {
      setHistorySummary(null);
      setHistoryQueried(true);
      pushToast(
        error instanceof Error ? error.message : "Impossible de charger l'historique pour cette date.",
        "error"
      );
    } finally {
      setHistoryBusy(false);
    }
  };

  const pill = (active: boolean) =>
    cn(
      "inline-flex rounded-xl px-4 py-3 text-sm font-semibold transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] sm:py-2.5",
      active
        ? "bg-gradient-to-r from-[#c41200] via-[#F61500] to-[#ff3d2e] text-white shadow-lg shadow-[#F61500]/30 ring-1 ring-white/25 dark:from-[#ff4533] dark:to-[#F61500]"
        : "text-[var(--muted)] hover:bg-[var(--accent-muted)] hover:text-[var(--foreground)]"
    );

  return (
    <PageShell className="gap-8 pb-16 pt-8 sm:pt-12">
      <header className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--card-border)] pb-4">
          <Link
            href="/"
            className="text-sm font-medium text-[var(--muted)] transition-colors hover:text-[var(--foreground)]"
          >
            ← Accueil
          </Link>
          <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">
            Connexion et caisse
          </span>
        </div>
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-xl">
            <BrandMark />
            <Kicker className="mt-6">Multi-Bilan</Kicker>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Contrôle de caisse</h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--muted)]">
              Bilans du matin et du soir, mouvements hors session et écarts par caisse. Connectez-vous en tant que
              propriétaire ou assistant avec votre code PIN.
            </p>
          </div>
          <div className="w-full max-w-sm space-y-3">
            <div className="overflow-hidden rounded-2xl border border-[var(--card-border)] bg-[var(--card)] p-2 shadow-sm">
              <Image
                src="/illustrations/auth-cashier.svg"
                alt="Illustration de connexion et gestion de caisse"
                width={600}
                height={360}
                className="h-auto w-full"
                priority
              />
            </div>
            <div className="rounded-2xl border border-[var(--card-border)] bg-[var(--card)] px-4 py-3 text-xs backdrop-blur-xl">
              <p className="font-medium text-[var(--muted)]">État du service</p>
              <p className="mt-1 font-mono text-[11px] text-[var(--foreground)]">{health}</p>
            </div>
          </div>
        </div>
        <div className="rounded-2xl border border-[var(--accent)]/25 bg-[var(--accent-muted)]/90 px-4 py-3 text-sm text-[var(--foreground)] shadow-sm backdrop-blur-md">
          {!token
            ? "Tout est prêt. Connectez-vous pour accéder à la caisse ou au tableau de bord."
            : user?.role === "assistant"
              ? "Vous êtes en caisse. Ouvrez la session, enregistrez les mouvements, puis clôturez pour obtenir le récapitulatif."
              : "Redirection vers l’espace propriétaire…"}
        </div>
      </header>

      {!token ? (
        <Card>
          <CardHeader
            title="Connexion"
            description="Propriétaire ou assistant, choisissez comment vous identifier."
          />
          <div className="flex w-full flex-col gap-1 rounded-2xl border border-[var(--card-border)] bg-[var(--surface-elevated)]/70 p-1 shadow-inner backdrop-blur-sm sm:inline-flex sm:w-auto sm:flex-row sm:gap-0 dark:bg-slate-900/40">
            <button
              type="button"
              className={cn(pill(mode === "assistant"), "w-full justify-center sm:w-auto")}
              onClick={() => setMode("assistant")}
            >
              Assistant caisse
            </button>
            <button
              type="button"
              className={cn(pill(mode === "owner"), "w-full justify-center sm:w-auto")}
              onClick={() => setMode("owner")}
            >
              Propriétaire
            </button>
          </div>

          {mode === "owner" ? (
            <div className="mt-8 grid gap-5 sm:max-w-md">
              <Field label="Email" id="login-email">
                <Input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </Field>
              <Field label="Mot de passe" id="login-password">
                <Input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </Field>
              <Field
                label="Code de sécurité à 6 chiffres"
                id="login-owner-otp"
                hint="À remplir seulement si vous avez activé la double authentification."
              >
                <Input
                  id="login-owner-otp"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="123456"
                  value={ownerOtp}
                  onChange={(e) => setOwnerOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                />
              </Field>
              <p className="text-sm text-[var(--muted)]">
                Pas encore de compte ?{" "}
                <Link
                  href="/register"
                  className="font-medium text-[var(--accent)] underline-offset-4 hover:underline"
                >
                  Créer un compte propriétaire
                </Link>
              </p>
            </div>
          ) : (
            <div className="mt-8 grid gap-5 sm:max-w-md">
              <Field
                label="Identifiant de la boutique"
                id="login-store"
                hint="Le code unique fourni par le propriétaire (souvent un bloc de lettres et chiffres)."
              >
                <Input
                  id="login-store"
                  placeholder="Collez l’identifiant ici"
                  value={storeId}
                  onChange={(e) => setStoreId(e.target.value)}
                />
              </Field>
              <Field label="Code PIN à 6 chiffres" id="login-pin">
                <Input
                  id="login-pin"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="••••••"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                />
              </Field>
            </div>
          )}

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Button className="w-full sm:w-auto" size="lg" disabled={busy} onClick={() => void handleLogin()}>
              {busy ? "Connexion…" : "Se connecter"}
            </Button>
            <Link
              href="/register"
              suppressHydrationWarning
              className={buttonStyles({ variant: "secondary", size: "lg", className: "w-full justify-center sm:w-auto" })}
            >
              Créer mon espace
            </Link>
          </div>
        </Card>
      ) : user?.role === "assistant" ? (
        <div className="stagger-children flex flex-col gap-8">
          <div
            className={cn(
              "flex flex-col gap-2 rounded-2xl border px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between",
              online
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-900 dark:text-emerald-100"
                : "border-amber-500/35 bg-amber-500/10 text-amber-950 dark:text-amber-50"
            )}
          >
            <span className="font-semibold">
              {online ? "En ligne, synchronisation active" : "Hors ligne, saisie enregistrée sur l’appareil"}
            </span>
            <span className="text-[var(--muted)]">
              {offlineQueueCount > 0
                ? `${offlineQueueCount} flux en attente de synchronisation`
                : online
                  ? "Aucun flux en attente"
                  : "Ouverture et clôture de session nécessitent le réseau"}
            </span>
          </div>

          <Card>
            <CardHeader
              title="Session active"
              description={`${user?.name} · ${user?.role} · boutique ${resolvedStoreId ?? "n/a"}${todayLabel ? ` · ${todayLabel}` : ""}`}
              action={
                <Button variant="secondary" size="sm" className="w-full sm:w-auto" onClick={logout}>
                  <IconLogout className="transition-transform duration-300" />
                  Déconnexion
                </Button>
              }
            />
            <div className="mt-4 rounded-xl border border-[var(--card-border)] bg-[var(--surface-elevated)]/40 px-4 py-3 text-sm">
              <span className="text-[var(--muted)]">Date du jour: </span>
              <span className="font-semibold">{todayLabel || "—"}</span>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="1 · Ouvrir la session (bilan matin)"
              description="Renseignez le montant réellement présent au début de la journée."
            />
            <div className="grid gap-4 sm:grid-cols-2">
              {wallets.map((wallet) => (
                <Field key={wallet.id} label={wallet.name} id={`morning-${wallet.id}`}>
                  <Input
                    id={`morning-${wallet.id}`}
                    inputMode="decimal"
                    placeholder="0"
                    disabled={sessionLocked}
                    value={morning[wallet.id] ?? ""}
                    onChange={(e) =>
                      setMorning((prev) => ({ ...prev, [wallet.id]: e.target.value }))
                    }
                  />
                </Field>
              ))}
            </div>
            <div className="mt-4 rounded-xl border border-[var(--card-border)] bg-[var(--surface-elevated)]/40 px-4 py-3 text-sm">
              <span className="text-[var(--muted)]">Total saisi (matin): </span>
              <span className="font-semibold tabular-nums">{formatFcfa(morningTotal)}</span>
            </div>
            {sessionId ? (
              <div className="mt-4 rounded-xl border border-[var(--accent)]/35 bg-[var(--accent-muted)]/60 px-4 py-3 text-sm">
                <p className="font-semibold">Bilan matin épinglé</p>
                <p className="mt-1 text-[var(--muted)]">
                  {morningPinnedTotal !== null ? (
                    <>
                      Résultat enregistré:{" "}
                      <span className="font-semibold text-[var(--foreground)] tabular-nums">
                        {formatFcfa(morningPinnedTotal)}
                      </span>
                    </>
                  ) : (
                    "Session reprise: bilan matin déjà confirmé."
                  )}
                </p>
                {sessionLocked ? (
                  <div className="mt-3">
                    <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/70 bg-emerald-500 px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-white shadow-sm shadow-emerald-900/25">
                      <span className="h-2 w-2 rounded-full bg-white" />
                      Session verrouillée
                    </span>
                    <p className="mt-2 text-xs font-medium text-emerald-800 dark:text-emerald-200">
                      Vous pouvez maintenant passer aux flux puis à la clôture.
                    </p>
                  </div>
                ) : (
                  <div className="mt-3 flex justify-end">
                    <Button className="w-full sm:w-auto" size="sm" onClick={handleConfirmSessionLock}>
                      <IconLock className="transition-transform duration-300" />
                      Confirmer et verrouiller la session
                    </Button>
                  </div>
                )}
              </div>
            ) : null}
            <div className="mt-8 flex justify-end">
              <Button
                className="w-full sm:w-auto"
                disabled={busy || wallets.length === 0 || !online || Boolean(sessionId)}
                onClick={() => void handleOpen()}
              >
                <IconPlay className="transition-transform duration-300" />
                {busy ? "Ouverture…" : sessionId ? "Session déjà ouverte" : "Ouvrir la session"}
              </Button>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="2 · Flux hors service"
              description={
                sessionId && sessionLocked
                  ? `Session active · vous pouvez enregistrer des entrées ou sorties.`
                  : "Confirmez d’abord le bilan matin pour déverrouiller cette étape."
              }
            />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="Wallet" id="flow-wallet">
                <Select
                  id="flow-wallet"
                  disabled={!sessionLocked}
                  value={flowWalletId}
                  onChange={(e) => setFlowWalletId(e.target.value)}
                >
                  {wallets.map((wallet) => (
                    <option key={wallet.id} value={wallet.id}>
                      {wallet.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Type" id="flow-type">
                <Select
                  id="flow-type"
                  disabled={!sessionLocked}
                  value={flowType}
                  onChange={(e) => setFlowType(e.target.value as "IN" | "OUT")}
                >
                  <option value="OUT">Sortie</option>
                  <option value="IN">Entrée</option>
                </Select>
              </Field>
              <Field label="Montant (FCFA)" id="flow-amount">
                <Input
                  id="flow-amount"
                  inputMode="decimal"
                  disabled={!sessionLocked}
                  value={flowAmount}
                  onChange={(e) => setFlowAmount(e.target.value)}
                />
              </Field>
              <Field label="Libellé" id="flow-label">
                <Input
                  id="flow-label"
                  placeholder="Ex. Achat monnaie"
                  disabled={!sessionLocked}
                  value={flowLabel}
                  onChange={(e) => setFlowLabel(e.target.value)}
                />
              </Field>
            </div>
            <div className="mt-8 flex justify-end">
              <Button className="w-full sm:w-auto" disabled={busy || !sessionId || !sessionLocked} onClick={() => void handleAddFlow()}>
                <IconPlus className="transition-transform duration-300" />
                {busy ? "Ajout…" : "Ajouter le flux"}
              </Button>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="3 · Clôturer la session (bilan soir)"
              description={
                sessionLocked
                  ? "Renseignez le montant réellement présent en fin de journée."
                  : "Confirmez d’abord le bilan matin pour déverrouiller cette étape."
              }
            />
            <div className="grid gap-4 sm:grid-cols-2">
              {wallets.map((wallet) => (
                <Field key={wallet.id} label={wallet.name} id={`evening-${wallet.id}`}>
                  <Input
                    id={`evening-${wallet.id}`}
                    inputMode="decimal"
                    placeholder="0"
                    disabled={!sessionLocked}
                    value={evening[wallet.id] ?? ""}
                    onChange={(e) =>
                      setEvening((prev) => ({ ...prev, [wallet.id]: e.target.value }))
                    }
                  />
                </Field>
              ))}
            </div>
            <div className="mt-4 rounded-xl border border-[var(--card-border)] bg-[var(--surface-elevated)]/40 px-4 py-3 text-sm">
              <span className="text-[var(--muted)]">Total saisi (soir): </span>
              <span className="font-semibold tabular-nums">{formatFcfa(eveningTotal)}</span>
            </div>
            <div className="mt-8 flex justify-end">
              <Button className="w-full sm:w-auto" disabled={busy || !sessionId || !online || !sessionLocked} onClick={() => void handleClose()}>
                <IconCheck className="transition-transform duration-300" />
                {busy ? "Clôture…" : "Clôturer la session"}
              </Button>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Récapitulatif des écarts"
              description="Détail clair par wallet après la clôture."
            />
            {summary ? (
              <div className="overflow-hidden rounded-xl border border-[var(--card-border)]">
                <div className="space-y-3 p-3 md:hidden">
                  {summary.wallets.map((item) => (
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
                      {summary.wallets.map((item) => (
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
                  Écart total : {formatFcfa(summary.total_gap)}
                </div>
              </div>
            ) : (
              <p className="text-sm text-[var(--muted)]">Aucun récapitulatif pour le moment. Clôturez une session pour en afficher un.</p>
            )}
          </Card>

          <Card>
            <CardHeader
              title="Historique des jours précédents"
              description="Choisissez une date pour revoir le bilan de la journée."
            />
            <div className="grid gap-4 sm:max-w-sm">
              <Field label="Date de session" id="history-date">
                <Input
                  id="history-date"
                  type="date"
                  max={todayIso}
                  value={historyDate}
                  onChange={(e) => setHistoryDate(e.target.value)}
                />
              </Field>
              <div className="flex justify-end">
                <Button
                  variant="secondary"
                  className="w-full sm:w-auto"
                  disabled={historyBusy || !historyDate}
                  onClick={() => void handleLoadHistory()}
                >
                  <IconCalendar className="transition-transform duration-300" />
                  {historyBusy ? "Chargement…" : "Voir l'historique"}
                </Button>
              </div>
            </div>

            {historySummary ? (
              <div className="mt-6 overflow-hidden rounded-xl border border-[var(--card-border)]">
                <div className="border-b border-[var(--card-border)] bg-[var(--surface-elevated)]/70 px-4 py-3 text-sm">
                  <span className="text-[var(--muted)]">Date: </span>
                  <span className="font-semibold">{historySummary.session_date}</span>
                </div>
                <div className="space-y-3 p-3 md:hidden">
                  {historySummary.wallets.map((item) => (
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
                      {historySummary.wallets.map((item) => (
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
                  Écart total : {formatFcfa(historySummary.total_gap)}
                </div>
              </div>
            ) : historyQueried && !historyBusy ? (
              <p className="mt-5 text-sm text-[var(--muted)]">
                Aucun historique disponible pour le {historyDate || "jour sélectionné"}.
              </p>
            ) : (
              <p className="mt-5 text-sm text-[var(--muted)]">
                Sélectionnez une date puis cliquez sur le bouton Voir l historique.
              </p>
            )}
          </Card>
        </div>
      ) : (
        <Card padding="lg">
          <p className="text-[var(--muted)]">Redirection vers l’espace propriétaire…</p>
        </Card>
      )}
    </PageShell>
  );
}
