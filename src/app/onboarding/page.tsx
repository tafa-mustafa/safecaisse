"use client";

import { TOKEN_KEY, USER_KEY } from "@/lib/auth-storage";
import {
  fetchMe,
  onboardingStep1Store,
  onboardingStep2Wallets,
  onboardingStep3Assistant,
  onboardingStep4Alerts,
  type AuthUser,
} from "@/lib/backend";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/field";
import { BrandMark, Kicker, PageShell } from "@/components/ui/page-shell";
import { useToast } from "@/components/ui/toast-provider";
import { StepIndicator } from "@/components/ui/step-indicator";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type Step = 1 | 2 | 3 | 4;

type WalletRow = {
  name: string;
  type: "mobile_money" | "cash" | "bank" | "other";
  initial_balance: number;
  operator: string;
};

const STEP_LABELS = ["Boutique", "Wallets", "Assistant", "Alertes"];

export default function OnboardingPage() {
  const router = useRouter();
  const { pushToast } = useToast();
  const [step, setStep] = useState<Step>(1);
  const [token, setToken] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [storeName, setStoreName] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");

  const [wallets, setWallets] = useState<WalletRow[]>([
    { name: "Wave", type: "mobile_money", initial_balance: 0, operator: "Wave" },
  ]);

  const [assistantName, setAssistantName] = useState("");
  const [assistantPin, setAssistantPin] = useState("");
  const [assistantPhone, setAssistantPhone] = useState("");

  const [threshold, setThreshold] = useState("500");
  const [chanPush, setChanPush] = useState(true);
  const [chanEmail, setChanEmail] = useState(false);
  const [chanSms, setChanSms] = useState(false);

  useEffect(() => {
    const t = localStorage.getItem(TOKEN_KEY);
    const u = localStorage.getItem(USER_KEY);
    if (!t || !u) {
      router.replace("/");
      return;
    }
    const user = JSON.parse(u) as AuthUser;
    if (user.role !== "owner") {
      router.replace("/");
      return;
    }
    if (user.onboarding_completed_at) {
      router.replace("/dashboard");
      return;
    }
    queueMicrotask(() => setToken(t));
  }, [router]);

  const addWalletRow = () => {
    setWallets((prev) => [
      ...prev,
      { name: "Cash", type: "cash" as const, initial_balance: 0, operator: "" },
    ]);
  };

  const updateWallet = (index: number, patch: Partial<WalletRow>) => {
    setWallets((prev) => prev.map((w, i) => (i === index ? { ...w, ...patch } : w)));
  };

  const handleStep1 = async () => {
    if (!token) return;
    setBusy(true);
    try {
      await onboardingStep1Store(token, {
        name: storeName,
        address: address || undefined,
        phone: phone || undefined,
        city: city || undefined,
      });
      const me = await fetchMe(token);
      localStorage.setItem(USER_KEY, JSON.stringify(me.data));
      pushToast("Parfait, les informations de la boutique sont enregistrées.", "success");
      setStep(2);
    } catch (e) {
      pushToast(
        e instanceof Error ? e.message : "Impossible d'enregistrer la boutique pour l'instant.",
        "error"
      );
    } finally {
      setBusy(false);
    }
  };

  const handleStep2 = async () => {
    if (!token) return;
    setBusy(true);
    try {
      await onboardingStep2Wallets(
        token,
        wallets.map((w) => ({
          name: w.name,
          type: w.type,
          initial_balance: Number(w.initial_balance),
          operator: w.operator || undefined,
        }))
      );
      pushToast("Super, vos wallets sont configurés.", "success");
      setStep(3);
    } catch (e) {
      pushToast(
        e instanceof Error ? e.message : "Impossible d'enregistrer les wallets pour l'instant.",
        "error"
      );
    } finally {
      setBusy(false);
    }
  };

  const handleStep3 = async () => {
    if (!token) return;
    setBusy(true);
    try {
      await onboardingStep3Assistant(token, {
        name: assistantName,
        pin: assistantPin,
        phone: assistantPhone || undefined,
      });
      pushToast("Assistant créé avec succès.", "success");
      setStep(4);
    } catch (e) {
      pushToast(
        e instanceof Error ? e.message : "Impossible de créer l'assistant pour l'instant.",
        "error"
      );
    } finally {
      setBusy(false);
    }
  };

  const handleStep4 = async () => {
    if (!token) return;
    setBusy(true);
    try {
      const channels: Array<"push" | "email" | "sms"> = [];
      if (chanPush) channels.push("push");
      if (chanEmail) channels.push("email");
      if (chanSms) channels.push("sms");
      if (channels.length === 0) {
        pushToast("Sélectionnez au moins un canal de notification.", "error");
        setBusy(false);
        return;
      }
      const res = await onboardingStep4Alerts(token, {
        alert_threshold: Number(threshold),
        notification_channels: channels,
      });
      const updated = res.data.user as AuthUser;
      localStorage.setItem(USER_KEY, JSON.stringify(updated));
      pushToast("Configuration terminée. Redirection vers votre tableau de bord…", "success");
      router.replace("/dashboard");
    } catch (e) {
      pushToast(
        e instanceof Error ? e.message : "Impossible d'enregistrer les alertes pour l'instant.",
        "error"
      );
    } finally {
      setBusy(false);
    }
  };

  if (!token) {
    return (
      <div className="relative z-10 flex min-h-[100dvh] flex-col">
        <SiteHeader />
        <main className="flex flex-1 flex-col">
          <PageShell narrow className="flex flex-1 items-center justify-center py-24">
            <div className="flex flex-col items-center gap-4 text-center">
              <div className="h-10 w-10 animate-pulse rounded-full bg-[var(--accent-muted)]" />
              <p className="text-sm text-[var(--muted)]">Chargement de votre espace…</p>
            </div>
          </PageShell>
        </main>
        <SiteFooter />
      </div>
    );
  }

  return (
    <div className="relative z-10 flex min-h-[100dvh] flex-col">
      <SiteHeader />
      <main className="flex flex-1 flex-col">
    <PageShell className="gap-10 pb-16 pt-8 sm:pt-12">
      <header className="space-y-6">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <BrandMark />
            <Kicker className="mt-6">Configuration initiale</Kicker>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Configurons votre espace en toute confiance</h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--muted)]">
              En quelques étapes, mettez en place votre boutique, vos moyens de paiement et vos alertes.
              Vous pourrez modifier tout cela plus tard.
            </p>
          </div>
        </div>
        <StepIndicator current={step} total={4} labels={STEP_LABELS} />
      </header>

      {step === 1 && (
        <Card>
          <CardHeader
            title="Votre boutique"
            description="Ces informations apparaîtront dans vos bilans et exports."
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nom de la boutique" id="store-name" className="sm:col-span-2">
              <Input
                id="store-name"
                placeholder="Ex. Épicerie du centre"
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
              />
            </Field>
            <Field label="Adresse" id="store-address" className="sm:col-span-2">
              <Input
                id="store-address"
                placeholder="Rue, complément"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </Field>
            <Field label="Ville" id="store-city">
              <Input id="store-city" placeholder="Ville" value={city} onChange={(e) => setCity(e.target.value)} />
            </Field>
            <Field label="Téléphone" id="store-phone">
              <Input
                id="store-phone"
                type="tel"
                placeholder="+33 …"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </Field>
          </div>
          <div className="mt-8 flex justify-end">
            <Button disabled={busy || !storeName.trim()} onClick={() => void handleStep1()}>
              {busy ? "Enregistrement…" : "Continuer"}
            </Button>
          </div>
        </Card>
      )}

      {step === 2 && (
        <Card>
          <CardHeader
            title="Wallets de caisse"
            description="Chaque wallet représente une caisse ou un moyen de paiement que vous suivez."
          />
          <div className="space-y-4">
            {wallets.map((w, i) => (
              <div
                key={i}
                className="rounded-xl border border-[var(--card-border)] bg-[var(--surface-elevated)]/60 p-4 shadow-sm dark:bg-slate-900/40"
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Nom" id={`w-name-${i}`}>
                    <Input
                      id={`w-name-${i}`}
                      value={w.name}
                      onChange={(e) => updateWallet(i, { name: e.target.value })}
                    />
                  </Field>
                  <Field label="Type" id={`w-type-${i}`}>
                    <Select
                      id={`w-type-${i}`}
                      value={w.type}
                      onChange={(e) =>
                        updateWallet(i, { type: e.target.value as WalletRow["type"] })
                      }
                    >
                      <option value="mobile_money">Mobile money</option>
                      <option value="cash">Espèces</option>
                      <option value="bank">Banque</option>
                      <option value="other">Autre</option>
                    </Select>
                  </Field>
                  <Field label="Solde initial (FCFA)" id={`w-bal-${i}`}>
                    <Input
                      id={`w-bal-${i}`}
                      type="number"
                      value={w.initial_balance}
                      onChange={(e) => updateWallet(i, { initial_balance: Number(e.target.value) })}
                    />
                  </Field>
                  <Field label="Opérateur (optionnel)" id={`w-op-${i}`}>
                    <Input
                      id={`w-op-${i}`}
                      value={w.operator}
                      onChange={(e) => updateWallet(i, { operator: e.target.value })}
                    />
                  </Field>
                </div>
              </div>
            ))}
          </div>
          <button
            type="button"
            className="mt-4 text-sm font-medium text-[var(--accent)] underline-offset-4 transition-colors hover:underline"
            onClick={addWalletRow}
          >
            + Ajouter un wallet
          </button>
          <div className="mt-8 flex justify-end">
            <Button disabled={busy || wallets.length === 0} onClick={() => void handleStep2()}>
              {busy ? "Enregistrement…" : "Continuer"}
            </Button>
          </div>
        </Card>
      )}

      {step === 3 && (
        <Card>
          <CardHeader
            title="Premier assistant"
            description="Cet assistant se connectera avec un PIN sur l'écran caisse."
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Prénom ou nom" id="asst-name" className="sm:col-span-2">
              <Input
                id="asst-name"
                value={assistantName}
                onChange={(e) => setAssistantName(e.target.value)}
              />
            </Field>
            <Field label="PIN à 6 chiffres" id="asst-pin">
              <Input
                id="asst-pin"
                inputMode="numeric"
                maxLength={6}
                placeholder="••••••"
                value={assistantPin}
                onChange={(e) => setAssistantPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
              />
            </Field>
            <Field label="Téléphone (optionnel)" id="asst-phone">
              <Input
                id="asst-phone"
                type="tel"
                value={assistantPhone}
                onChange={(e) => setAssistantPhone(e.target.value)}
              />
            </Field>
          </div>
          <div className="mt-8 flex justify-end">
            <Button
              disabled={busy || assistantName.trim().length < 2 || assistantPin.length !== 6}
              onClick={() => void handleStep3()}
            >
              {busy ? "Création…" : "Continuer"}
            </Button>
          </div>
        </Card>
      )}

      {step === 4 && (
        <Card>
          <CardHeader
            title="Seuils et canaux"
            description="Définissez quand et comment vous souhaitez être alerté en cas d'écart."
          />
          <Field label="Seuil d’écart (FCFA)" id="threshold">
            <Input
              id="threshold"
              type="number"
              value={threshold}
              onChange={(e) => setThreshold(e.target.value)}
            />
          </Field>
          <div className="mt-6 space-y-3">
            <p className="text-xs font-medium uppercase tracking-wide text-[var(--muted)]">Canaux</p>
            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-[var(--card-border)] bg-[var(--surface-elevated)]/50 px-4 py-3 transition-colors hover:border-[var(--accent)]/40">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-[var(--card-border)] text-[var(--accent)] focus:ring-[var(--ring)]"
                checked={chanPush}
                onChange={(e) => setChanPush(e.target.checked)}
              />
              <span className="text-sm">Notifications push</span>
            </label>
            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-[var(--card-border)] bg-[var(--surface-elevated)]/50 px-4 py-3 transition-colors hover:border-[var(--accent)]/40">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-[var(--card-border)] text-[var(--accent)] focus:ring-[var(--ring)]"
                checked={chanEmail}
                onChange={(e) => setChanEmail(e.target.checked)}
              />
              <span className="text-sm">Email</span>
            </label>
            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-[var(--card-border)] bg-[var(--surface-elevated)]/50 px-4 py-3 transition-colors hover:border-[var(--accent)]/40">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-[var(--card-border)] text-[var(--accent)] focus:ring-[var(--ring)]"
                checked={chanSms}
                onChange={(e) => setChanSms(e.target.checked)}
              />
              <span className="text-sm">SMS</span>
            </label>
          </div>
          <div className="mt-8 flex justify-end">
            <Button size="lg" disabled={busy} onClick={() => void handleStep4()}>
              {busy ? "Finalisation…" : "Finaliser et ouvrir mon tableau de bord"}
            </Button>
          </div>
        </Card>
      )}
    </PageShell>
      </main>
      <SiteFooter />
    </div>
  );
}
