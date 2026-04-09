"use client";

import { TOKEN_KEY, USER_KEY } from "@/lib/auth-storage";
import {
  createAssistant,
  deleteAssistant,
  disableTwoFactor,
  enableTwoFactor,
  fetchAssistants,
  fetchBillingSubscription,
  fetchMe,
  fetchStore,
  logout,
  type AssistantSummary,
  type AuthUser,
  type BillingSubscriptionPayload,
  type StoreRecord,
  setupTwoFactor,
  updateAssistantPin,
  updateAssistantStatus,
  updateProfile,
  updateStore,
} from "@/lib/backend";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { IconArrowLeft, IconCheck, IconCopy, IconLogout, IconPlus, IconRefresh } from "@/components/ui/icons";
import { BrandMark, Kicker, PageShell } from "@/components/ui/page-shell";
import { useToast } from "@/components/ui/toast-provider";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

export default function DashboardSettingsPage() {
  const router = useRouter();
  const { pushToast } = useToast();
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [store, setStore] = useState<StoreRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const [profileName, setProfileName] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newPassword2, setNewPassword2] = useState("");

  const [storeName, setStoreName] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [phone, setPhone] = useState("");

  const [assistants, setAssistants] = useState<AssistantSummary[]>([]);
  /** Brouillons PIN par assistant (changement de PIN). */
  const [pinDrafts, setPinDrafts] = useState<Record<string, { pin: string; pin2: string }>>({});
  const [pinSavingId, setPinSavingId] = useState<string | null>(null);
  const [newAsstName, setNewAsstName] = useState("");
  const [newAsstPhone, setNewAsstPhone] = useState("");
  const [newAsstPin, setNewAsstPin] = useState("");
  const [newAsstPin2, setNewAsstPin2] = useState("");
  const [addAsstBusy, setAddAsstBusy] = useState(false);
  const [deleteBusyId, setDeleteBusyId] = useState<string | null>(null);
  const [statusBusyId, setStatusBusyId] = useState<string | null>(null);
  const [twoFaSecret, setTwoFaSecret] = useState("");
  const [twoFaOtp, setTwoFaOtp] = useState("");
  const [twoFaPassword, setTwoFaPassword] = useState("");
  const [twoFaBusy, setTwoFaBusy] = useState(false);
  const [billing, setBilling] = useState<BillingSubscriptionPayload | null>(null);

  const load = useCallback(async (t: string, u: AuthUser) => {
    if (!u.store_id) return;
    const [storeRes, asstRes, billRes] = await Promise.allSettled([
      fetchStore(t, u.store_id),
      fetchAssistants(t, u.store_id),
      fetchBillingSubscription(t, u.store_id),
    ]);

    if (storeRes.status === "fulfilled") {
      setStore(storeRes.value.data);
      setStoreName(storeRes.value.data.name);
      setAddress(storeRes.value.data.address ?? "");
      setCity(storeRes.value.data.city ?? "");
      setPhone(storeRes.value.data.phone ?? "");
    } else {
      throw storeRes.reason;
    }

    if (asstRes.status === "fulfilled") {
      setAssistants(asstRes.value.data.assistants);
    } else {
      setAssistants([]);
    }

    if (billRes.status === "fulfilled") {
      setBilling(billRes.value.data);
    } else {
      setBilling(null);
    }
  }, []);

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
    setProfileName(parsed.name);

    if (!parsed.store_id) {
      setLoading(false);
      return;
    }

    void (async () => {
      try {
        await load(t, parsed);
      } catch (e) {
        pushToast(
          e instanceof Error ? e.message : "Impossible de charger vos paramètres pour l'instant.",
          "error"
        );
      } finally {
        setLoading(false);
      }
    })();
  }, [router, load, pushToast]);

  const persistUser = async (t: string) => {
    const me = await fetchMe(t);
    localStorage.setItem(USER_KEY, JSON.stringify(me.data));
    setUser(me.data);
    setProfileName(me.data.name);
  };

  const saveProfile = async () => {
    if (!token) return;
    setBusy(true);
    try {
      if (newPassword || newPassword2 || currentPassword) {
        if (newPassword !== newPassword2) {
          pushToast("Les mots de passe ne correspondent pas.", "error");
          setBusy(false);
          return;
        }
        await updateProfile(token, {
          name: profileName,
          password: newPassword,
          password_confirmation: newPassword2,
          current_password: currentPassword,
        });
        setCurrentPassword("");
        setNewPassword("");
        setNewPassword2("");
      } else {
        await updateProfile(token, { name: profileName });
      }
      await persistUser(token);
      pushToast("Votre profil a bien été mis à jour.", "success");
    } catch (e) {
      pushToast(e instanceof Error ? e.message : "La mise à jour du profil a échoué.", "error");
    } finally {
      setBusy(false);
    }
  };

  const saveStore = async () => {
    if (!token || !user?.store_id) return;
    setBusy(true);
    try {
      const res = await updateStore(token, user.store_id, {
        name: storeName,
        address: address || undefined,
        city: city || undefined,
        phone: phone || undefined,
      });
      setStore(res.data);
      pushToast("Les informations de la boutique ont été mises à jour.", "success");
    } catch (e) {
      pushToast(e instanceof Error ? e.message : "La mise à jour de la boutique a échoué.", "error");
    } finally {
      setBusy(false);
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

  const refreshAssistants = async () => {
    if (!token || !user?.store_id) return;
    const refreshed = await fetchAssistants(token, user.store_id);
    setAssistants(refreshed.data.assistants);
  };

  const saveAssistantPin = async (a: AssistantSummary) => {
    if (!token || !user?.store_id) return;
    const d = pinDrafts[a.id] ?? { pin: "", pin2: "" };
    if (d.pin.length !== 6 || d.pin !== d.pin2) {
      pushToast("Le PIN doit comporter 6 chiffres et les deux champs doivent correspondre.", "error");
      return;
    }
    setPinSavingId(a.id);
    try {
      await updateAssistantPin(token, user.store_id, a.id, {
        pin: d.pin,
        pin_confirmation: d.pin2,
      });
      await refreshAssistants();
      setPinDrafts((prev) => {
        const next = { ...prev };
        delete next[a.id];
        return next;
      });
      pushToast("PIN assistant mis à jour.", "success");
    } catch (e) {
      pushToast(e instanceof Error ? e.message : "Impossible de mettre à jour le PIN.", "error");
    } finally {
      setPinSavingId(null);
    }
  };

  const submitNewAssistant = async () => {
    if (!token || !user?.store_id) return;
    if (!newAsstName.trim()) {
      pushToast("Indiquez un nom pour l'assistant.", "error");
      return;
    }
    if (newAsstPin.length !== 6 || newAsstPin !== newAsstPin2) {
      pushToast("Le PIN doit comporter 6 chiffres et les deux champs doivent correspondre.", "error");
      return;
    }
    setAddAsstBusy(true);
    try {
      await createAssistant(token, user.store_id, {
        name: newAsstName.trim(),
        pin: newAsstPin,
        pin_confirmation: newAsstPin2,
        phone: newAsstPhone.trim() || undefined,
      });
      setNewAsstName("");
      setNewAsstPhone("");
      setNewAsstPin("");
      setNewAsstPin2("");
      await refreshAssistants();
      pushToast("Assistant ajouté.", "success");
    } catch (e) {
      pushToast(e instanceof Error ? e.message : "Impossible de créer l'assistant.", "error");
    } finally {
      setAddAsstBusy(false);
    }
  };

  const removeAssistant = async (a: AssistantSummary) => {
    if (!token || !user?.store_id) return;
    const ok =
      typeof window !== "undefined"
        ? window.confirm(
            `Supprimer l'assistant « ${a.name} » ? Impossible s'il existe déjà des opérations de caisse liées.`
          )
        : true;
    if (!ok) return;
    setDeleteBusyId(a.id);
    try {
      await deleteAssistant(token, user.store_id, a.id);
      await refreshAssistants();
      pushToast("Assistant supprimé.", "success");
    } catch (e) {
      pushToast(e instanceof Error ? e.message : "Suppression impossible.", "error");
    } finally {
      setDeleteBusyId(null);
    }
  };

  const toggleAssistantStatus = async (a: AssistantSummary) => {
    if (!token || !user?.store_id) return;
    setStatusBusyId(a.id);
    try {
      await updateAssistantStatus(token, user.store_id, a.id, !a.is_active);
      await refreshAssistants();
      pushToast(a.is_active ? "Assistant désactivé." : "Assistant activé.", "success");
    } catch (e) {
      pushToast(e instanceof Error ? e.message : "Mise à jour du statut impossible.", "error");
    } finally {
      setStatusBusyId(null);
    }
  };

  const handleCopyStoreId = async () => {
    if (!store?.id) return;
    try {
      await navigator.clipboard.writeText(store.id);
      pushToast("Identifiant boutique copié dans le presse-papiers.", "success");
    } catch {
      pushToast("Impossible de copier l'identifiant boutique.", "error");
    }
  };

  const handleSetup2FA = async () => {
    if (!token || !twoFaPassword) return;
    setTwoFaBusy(true);
    try {
      const res = await setupTwoFactor(token, twoFaPassword);
      setTwoFaSecret(res.data.secret);
      pushToast("Secret 2FA généré. Configurez votre application d'authentification.", "success");
    } catch (e) {
      pushToast(e instanceof Error ? e.message : "Impossible de générer le secret 2FA.", "error");
    } finally {
      setTwoFaBusy(false);
    }
  };

  const handleEnable2FA = async () => {
    if (!token || !twoFaSecret || twoFaOtp.length !== 6 || !twoFaPassword) return;
    setTwoFaBusy(true);
    try {
      await enableTwoFactor(token, {
        secret: twoFaSecret,
        otp: twoFaOtp,
        current_password: twoFaPassword,
      });
      await persistUser(token);
      setTwoFaOtp("");
      pushToast("Double authentification activée.", "success");
    } catch (e) {
      pushToast(e instanceof Error ? e.message : "Activation 2FA impossible.", "error");
    } finally {
      setTwoFaBusy(false);
    }
  };

  const handleDisable2FA = async () => {
    if (!token || twoFaOtp.length !== 6 || !twoFaPassword) return;
    setTwoFaBusy(true);
    try {
      await disableTwoFactor(token, {
        otp: twoFaOtp,
        current_password: twoFaPassword,
      });
      await persistUser(token);
      setTwoFaSecret("");
      setTwoFaOtp("");
      pushToast("Double authentification désactivée.", "success");
    } catch (e) {
      pushToast(e instanceof Error ? e.message : "Désactivation 2FA impossible.", "error");
    } finally {
      setTwoFaBusy(false);
    }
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
          <CardHeader title="Aucune boutique" description="Complétez l’onboarding d’abord." />
          <Link href="/onboarding" className={buttonStyles({ variant: "secondary", size: "md" })}>
            Onboarding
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
          <Kicker className="mt-6">Paramètres</Kicker>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Compte et boutique</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Gérez votre identité, votre sécurité et les informations visibles de votre point de vente.
          </p>
        </div>
        {user.role === "super_admin" ? (
          <Link
            href="/dashboard/admin/saas"
            className={buttonStyles({ variant: "secondary", size: "sm", className: "w-full justify-center sm:w-auto" })}
          >
            Plateforme SaaS
          </Link>
        ) : null}
        <Link
          href="/dashboard"
          className={buttonStyles({ variant: "secondary", size: "sm", className: "w-full justify-center sm:w-auto" })}
        >
          <IconArrowLeft className="transition-transform duration-300" />
          Tableau de bord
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
      </header>

      {loading ? (
        <p className="text-sm text-[var(--muted)]">Chargement de la boutique…</p>
      ) : (
        <>
          <Card>
            <CardHeader
              title="Mon compte"
              description="Nom affiché et mot de passe de connexion propriétaire."
            />
            <div className="grid gap-4 sm:max-w-md">
              <Field label="Nom" id="prof-name">
                <Input
                  id="prof-name"
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  autoComplete="name"
                />
              </Field>
              <p className="text-xs font-medium uppercase tracking-wide text-[var(--muted)]">
                Modifier le mot de passe (optionnel)
              </p>
              <Field label="Mot de passe actuel" id="prof-cur">
                <Input
                  id="prof-cur"
                  type="password"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
              </Field>
              <Field label="Nouveau mot de passe" id="prof-new">
                <Input
                  id="prof-new"
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </Field>
              <Field label="Confirmation" id="prof-new2">
                <Input
                  id="prof-new2"
                  type="password"
                  autoComplete="new-password"
                  value={newPassword2}
                  onChange={(e) => setNewPassword2(e.target.value)}
                />
              </Field>
              <p className="text-xs text-[var(--muted)]">
                Conseil sécurité: 10 caractères minimum, avec une majuscule, un chiffre et un caractère spécial.
              </p>
            </div>
            <div className="mt-6 flex justify-end">
              <Button className="w-full sm:w-auto" disabled={busy} onClick={() => void saveProfile()}>
                <IconCheck className="transition-transform duration-300" />
                {busy ? "Enregistrement…" : "Sauvegarder le profil"}
              </Button>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Sécurité 2FA (owner)"
              description="Activez une double authentification TOTP pour renforcer la sécurité de connexion."
            />
            <div className="grid gap-4 sm:max-w-md">
              <Field label="Mot de passe actuel" id="twofa-password">
                <Input
                  id="twofa-password"
                  type="password"
                  autoComplete="current-password"
                  value={twoFaPassword}
                  onChange={(e) => setTwoFaPassword(e.target.value)}
                />
              </Field>
              <Field
                label="Code OTP (6 chiffres)"
                id="twofa-otp"
                hint="Après génération du secret, scannez-le dans Google Authenticator / Aegis puis saisissez le code."
              >
                <Input
                  id="twofa-otp"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="123456"
                  value={twoFaOtp}
                  onChange={(e) => setTwoFaOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                />
              </Field>
              {twoFaSecret ? (
                <div className="rounded-xl border border-[var(--card-border)] bg-[var(--surface-elevated)]/50 px-3 py-2">
                  <p className="text-xs text-[var(--muted)]">Secret 2FA</p>
                  <p className="mt-1 break-all font-mono text-sm">{twoFaSecret}</p>
                </div>
              ) : null}
            </div>
            <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-end">
              <Button
                variant="secondary"
                className="w-full sm:w-auto"
                disabled={twoFaBusy || !twoFaPassword}
                onClick={() => void handleSetup2FA()}
              >
                Générer le secret
              </Button>
              {user.two_factor_enabled ? (
                <Button
                  className="w-full sm:w-auto"
                  variant="danger"
                  disabled={twoFaBusy || twoFaOtp.length !== 6 || !twoFaPassword}
                  onClick={() => void handleDisable2FA()}
                >
                  Désactiver 2FA
                </Button>
              ) : (
                <Button
                  className="w-full sm:w-auto"
                  disabled={twoFaBusy || !twoFaSecret || twoFaOtp.length !== 6 || !twoFaPassword}
                  onClick={() => void handleEnable2FA()}
                >
                  Activer 2FA
                </Button>
              )}
            </div>
            <p className="mt-3 text-xs text-[var(--muted)]">
              Statut actuel: {user.two_factor_enabled ? "Activé" : "Désactivé"}
            </p>
          </Card>

          <Card>
            <CardHeader
              title="Assistants caisse"
              description="Chaque assistant se connecte avec le store_id de la boutique et un PIN à 6 chiffres. Les PIN doivent être uniques au sein de la même boutique."
            />
            <div className="space-y-6">
              <div className="rounded-xl border border-[var(--card-border)] bg-[var(--surface-elevated)]/40 p-4 dark:bg-slate-900/25">
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                  Ajouter un assistant
                </p>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <Field label="Nom" id="new-asst-name" className="sm:col-span-2">
                    <Input
                      id="new-asst-name"
                      value={newAsstName}
                      onChange={(e) => setNewAsstName(e.target.value)}
                      autoComplete="name"
                    />
                  </Field>
                  <Field label="Téléphone (optionnel)" id="new-asst-phone" className="sm:col-span-2">
                    <Input
                      id="new-asst-phone"
                      type="tel"
                      value={newAsstPhone}
                      onChange={(e) => setNewAsstPhone(e.target.value)}
                    />
                  </Field>
                  <Field label="PIN (6 chiffres)" id="new-asst-pin">
                    <Input
                      id="new-asst-pin"
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="••••••"
                      value={newAsstPin}
                      onChange={(e) => setNewAsstPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    />
                  </Field>
                  <Field label="Confirmer le PIN" id="new-asst-pin2">
                    <Input
                      id="new-asst-pin2"
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="••••••"
                      value={newAsstPin2}
                      onChange={(e) => setNewAsstPin2(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    />
                  </Field>
                </div>
                <div className="mt-4 flex justify-end">
                  <Button
                    className="w-full sm:w-auto"
                    disabled={
                      addAsstBusy ||
                      !newAsstName.trim() ||
                      newAsstPin.length !== 6 ||
                      newAsstPin2.length !== 6
                    }
                    onClick={() => void submitNewAssistant()}
                  >
                    <IconPlus className="transition-transform duration-300" />
                    {addAsstBusy ? "Création…" : "Ajouter l'assistant"}
                  </Button>
                </div>
              </div>

              {assistants.length === 0 ? (
                <p className="text-sm text-[var(--muted)]">
                  Aucun assistant pour l&apos;instant. Utilisez le formulaire ci-dessus ou l&apos;onboarding initial.
                </p>
              ) : (
                <div className="space-y-4">
                  {assistants.map((a) => {
                    const draft = pinDrafts[a.id] ?? { pin: "", pin2: "" };
                    return (
                      <div
                        key={a.id}
                        className="rounded-xl border border-[var(--card-border)] bg-[var(--surface-elevated)]/50 p-4 dark:bg-slate-900/30"
                      >
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div>
                            <p className="text-sm font-semibold text-[var(--foreground)]">{a.name}</p>
                            <p className="mt-1 text-xs">
                              <span
                                className={
                                  a.is_active
                                    ? "rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-emerald-700 dark:text-emerald-300"
                                    : "rounded-full border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 text-amber-700 dark:text-amber-300"
                                }
                              >
                                {a.is_active ? "Active" : "Désactivée"}
                              </span>
                            </p>
                            <p className="mt-0.5 font-mono text-[11px] text-[var(--muted)]">ID {a.id.slice(0, 8)}…</p>
                            {a.phone ? (
                              <p className="mt-1 text-xs text-[var(--muted)]">Tél. {a.phone}</p>
                            ) : null}
                            {a.pin_changed_at ? (
                              <p className="mt-1 text-xs text-[var(--muted)]">
                                PIN modifié le{" "}
                                {new Date(a.pin_changed_at).toLocaleString("fr-FR", {
                                  dateStyle: "short",
                                  timeStyle: "short",
                                })}
                              </p>
                            ) : null}
                          </div>
                          <button
                            type="button"
                            className={buttonStyles({
                              variant: "secondary",
                              size: "sm",
                              className: "w-full shrink-0 sm:w-auto",
                            })}
                            disabled={statusBusyId === a.id}
                            onClick={() => void toggleAssistantStatus(a)}
                          >
                            <IconRefresh className={statusBusyId === a.id ? "animate-spin" : "transition-transform duration-300"} />
                            {statusBusyId === a.id
                              ? "Mise à jour…"
                              : a.is_active
                                ? "Désactiver"
                                : "Activer"}
                          </button>
                          <button
                            type="button"
                            className={buttonStyles({
                              variant: "secondary",
                              size: "sm",
                              className: "w-full shrink-0 sm:w-auto",
                            })}
                            disabled={deleteBusyId === a.id}
                            onClick={() => void removeAssistant(a)}
                          >
                            {deleteBusyId === a.id ? "Suppression…" : "Supprimer"}
                          </button>
                        </div>
                        <div className="mt-4 grid gap-4 sm:max-w-md">
                          <Field label="Nouveau PIN (6 chiffres)" id={`pin-a-${a.id}`}>
                            <Input
                              id={`pin-a-${a.id}`}
                              inputMode="numeric"
                              maxLength={6}
                              autoComplete="new-password"
                              placeholder="••••••"
                              value={draft.pin}
                              onChange={(e) =>
                                setPinDrafts((prev) => {
                                  const cur = prev[a.id] ?? { pin: "", pin2: "" };
                                  return {
                                    ...prev,
                                    [a.id]: {
                                      ...cur,
                                      pin: e.target.value.replace(/\D/g, "").slice(0, 6),
                                    },
                                  };
                                })
                              }
                            />
                          </Field>
                          <Field label="Confirmer le PIN" id={`pin-b-${a.id}`}>
                            <Input
                              id={`pin-b-${a.id}`}
                              inputMode="numeric"
                              maxLength={6}
                              autoComplete="new-password"
                              placeholder="••••••"
                              value={draft.pin2}
                              onChange={(e) =>
                                setPinDrafts((prev) => {
                                  const cur = prev[a.id] ?? { pin: "", pin2: "" };
                                  return {
                                    ...prev,
                                    [a.id]: {
                                      ...cur,
                                      pin2: e.target.value.replace(/\D/g, "").slice(0, 6),
                                    },
                                  };
                                })
                              }
                            />
                          </Field>
                        </div>
                        <div className="mt-4 flex justify-end">
                          <Button
                            className="w-full sm:w-auto"
                            disabled={
                              pinSavingId === a.id ||
                              draft.pin.length !== 6 ||
                              draft.pin2.length !== 6
                            }
                            onClick={() => void saveAssistantPin(a)}
                          >
                            <IconCheck className="transition-transform duration-300" />
                            {pinSavingId === a.id ? "Enregistrement…" : "Mettre à jour le PIN"}
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Boutique"
              description={
                store
                  ? "Identifiant complet de la boutique (store_id)."
                  : "Informations du point de vente."
              }
            />
            {store ? (
              <p className="mb-4 text-xs text-[var(--muted)]">
                store_id:{" "}
                <span className="rounded-md border border-[var(--card-border)] bg-[var(--surface-elevated)] px-2 py-1 font-mono text-[var(--foreground)]">
                  {store.id}
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopyStoreId()}
                  className="ml-2 inline-flex rounded-md border border-[var(--card-border)] px-2 py-1 text-[11px] font-semibold text-[var(--foreground)] transition hover:bg-[var(--surface-elevated)]"
                >
                  <IconCopy className="mr-1" />
                  Copier
                </button>
              </p>
            ) : null}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nom de la boutique" id="st-name" className="sm:col-span-2">
                <Input id="st-name" value={storeName} onChange={(e) => setStoreName(e.target.value)} />
              </Field>
              <Field label="Adresse" id="st-addr" className="sm:col-span-2">
                <Input id="st-addr" value={address} onChange={(e) => setAddress(e.target.value)} />
              </Field>
              <Field label="Ville" id="st-city">
                <Input id="st-city" value={city} onChange={(e) => setCity(e.target.value)} />
              </Field>
              <Field label="Téléphone" id="st-phone">
                <Input id="st-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
              </Field>
            </div>
            <div className="mt-6 flex justify-end">
              <Button className="w-full sm:w-auto" disabled={busy || !storeName.trim()} onClick={() => void saveStore()}>
                <IconCheck className="transition-transform duration-300" />
                {busy ? "Enregistrement…" : "Sauvegarder la boutique"}
              </Button>
            </div>
          </Card>

          {billing ? (
            <Card>
              <CardHeader
                title="Abonnement (SaaS)"
                description="Limites du plan actuel pour cette boutique. Pour changer d’offre, contactez l’équipe Multi-Bilan."
              />
              <div className="space-y-3 text-sm">
                <p>
                  <span className="text-[var(--muted)]">Plan : </span>
                  <span className="font-semibold">{billing.plan.name}</span>
                  {billing.plan.slug === "enterprise" ? (
                    <span className="text-[var(--muted)]"> — tarif sur devis</span>
                  ) : billing.plan.price_monthly_cents > 0 ? (
                    <span className="text-[var(--muted)]">
                      {" "}
                      — {(billing.plan.price_monthly_cents / 100).toLocaleString("fr-FR")}{" "}
                      {billing.plan.currency} / mois
                    </span>
                  ) : (
                    <span className="text-[var(--muted)]"> — inclus (0)</span>
                  )}
                </p>
                <ul className="grid gap-2 text-[var(--muted)] sm:grid-cols-2">
                  <li>
                    Portefeuilles :{" "}
                    <span className="font-medium text-[var(--foreground)]">{billing.usage.wallets}</span> /{" "}
                    {billing.plan.max_wallets ?? "∞"}
                  </li>
                  <li>
                    Assistants :{" "}
                    <span className="font-medium text-[var(--foreground)]">{billing.usage.assistants}</span> /{" "}
                    {billing.plan.max_assistants ?? "∞"}
                  </li>
                  <li>Historique consultable : {billing.plan.history_months ?? "Illimité"} mois</li>
                  <li>Export PDF mensuel : {billing.plan.pdf_monthly ? "Oui" : "Non"}</li>
                </ul>
                <p className="text-xs text-[var(--muted)]">
                  Statut : {billing.subscription.status}
                  {billing.subscription.current_period_end
                    ? ` — fin de période : ${new Date(billing.subscription.current_period_end).toLocaleDateString("fr-FR")}`
                    : ""}
                </p>
              </div>
            </Card>
          ) : null}
        </>
      )}
    </PageShell>
  );
}
