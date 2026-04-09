"use client";

import { TOKEN_KEY, USER_KEY } from "@/lib/auth-storage";
import {
  correctMorningBalance,
  fetchSessions,
  fetchWallets,
  type AuthUser,
  type DailySessionListItem,
  type Wallet,
} from "@/lib/backend";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/field";
import { BrandMark, Kicker, PageShell } from "@/components/ui/page-shell";
import { useToast } from "@/components/ui/toast-provider";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

export default function CorrectSessionPage() {
  const params = useSearchParams();
  const { pushToast } = useToast();
  const defaultSessionId = params.get("session_id") ?? "";

  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [sessions, setSessions] = useState<DailySessionListItem[]>([]);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [sessionId, setSessionId] = useState(defaultSessionId);
  const [walletId, setWalletId] = useState("");
  const [amount, setAmount] = useState("0");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const t = localStorage.getItem(TOKEN_KEY);
    const raw = localStorage.getItem(USER_KEY);
    if (!t || !raw) return;
    const parsed = JSON.parse(raw) as AuthUser;
    if (parsed.role !== "owner" && parsed.role !== "super_admin") return;
    setToken(t);
    setUser(parsed);
  }, []);

  useEffect(() => {
    if (!token || !user?.store_id) return;
    void (async () => {
      try {
        const [sessionsRes, walletsRes] = await Promise.all([
          fetchSessions(token, user.store_id!, { per_page: 30, page: 1 }),
          fetchWallets(token, user.store_id!),
        ]);
        setSessions(sessionsRes.data.sessions);
        setWallets(walletsRes.data);
        if (!sessionId && sessionsRes.data.sessions.length > 0) setSessionId(sessionsRes.data.sessions[0].id);
        if (walletsRes.data.length > 0) setWalletId(walletsRes.data[0].id);
      } catch (e) {
        pushToast(
          e instanceof Error ? e.message : "Impossible de charger les données pour le moment.",
          "error"
        );
      }
    })();
  }, [token, user, sessionId, pushToast]);

  const submit = async () => {
    if (!token || !user?.store_id) return;
    setBusy(true);
    try {
      const res = await correctMorningBalance(
        token,
        sessionId,
        { wallet_id: walletId, amount: Number(amount), reason },
        user.store_id
      );
      pushToast(`Correction appliquée. Nouveau statut : ${res.data.status}.`, "success");
    } catch (e) {
      pushToast(
        e instanceof Error ? e.message : "Impossible d'appliquer la correction pour le moment.",
        "error"
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <PageShell narrow className="gap-8 pb-16 pt-8 sm:pt-12">
      <header className="flex flex-col gap-4 border-b border-[var(--card-border)] pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <BrandMark />
          <Kicker className="mt-6">Contrôle</Kicker>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Correction manuelle sécurisée</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Ajustez un bilan du matin avec un motif obligatoire, en conservant une traçabilité complète.
          </p>
        </div>
        <Link
          href="/dashboard/sessions"
          className={buttonStyles({ variant: "secondary", size: "sm", className: "w-full justify-center sm:w-auto" })}
        >
          ← Sessions
        </Link>
      </header>

      <Card>
        <CardHeader title="Formulaire de correction" description="Chaque correction est enregistrée dans le journal d'audit." />
        <div className="grid gap-4">
          <Field label="Session" id="corr-session">
            <Select id="corr-session" value={sessionId} onChange={(e) => setSessionId(e.target.value)}>
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.session_date} · {s.status} · {s.id.slice(0, 8)}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Wallet" id="corr-wallet">
            <Select id="corr-wallet" value={walletId} onChange={(e) => setWalletId(e.target.value)}>
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} ({w.type})
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Nouveau montant matin" id="corr-amount">
            <Input id="corr-amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </Field>

          <Field label="Motif" id="corr-reason">
            <Input
              id="corr-reason"
              placeholder="Ex: Erreur de saisie constatee apres verification"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </Field>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Button
            className="w-full sm:w-auto"
            disabled={busy || !sessionId || !walletId || !reason.trim() || Number.isNaN(Number(amount))}
            onClick={() => void submit()}
          >
            {busy ? "Application…" : "Appliquer la correction"}
          </Button>
          <Link href="/dashboard/audit-logs" className={buttonStyles({ variant: "secondary", className: "w-full justify-center sm:w-auto" })}>
            Voir le journal d&apos;audit
          </Link>
        </div>

      </Card>
    </PageShell>
  );
}

