"use client";

import { TOKEN_KEY, USER_KEY } from "@/lib/auth-storage";
import { registerOwner } from "@/lib/backend";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { Kicker, PageShell } from "@/components/ui/page-shell";
import { useToast } from "@/components/ui/toast-provider";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function RegisterPage() {
  const router = useRouter();
  const { pushToast } = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    try {
      const res = await registerOwner(name, email, password);
      localStorage.setItem(TOKEN_KEY, res.data.token);
      localStorage.setItem(USER_KEY, JSON.stringify(res.data.user));
      router.replace("/onboarding");
    } catch (e) {
      pushToast(
        e instanceof Error ? e.message : "Inscription impossible pour le moment.",
        "error"
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative z-10 flex min-h-[100dvh] flex-col">
      <SiteHeader />
      <main className="flex-1">
        <PageShell narrow className="justify-center py-14 sm:py-20">
          <div className="mx-auto w-full max-w-md space-y-8">
            <div className="text-center">
              <div className="mx-auto mb-4 w-full max-w-[280px] overflow-hidden rounded-2xl border border-[var(--card-border)] bg-[var(--card)] p-2 shadow-sm">
                <Image
                  src="/illustrations/register-owner.svg"
                  alt="Illustration de création de compte propriétaire"
                  width={520}
                  height={320}
                  className="h-auto w-full"
                  priority
                />
              </div>
              <Kicker className="mt-2">Compte propriétaire</Kicker>
              <h1 className="mt-4 text-3xl font-semibold tracking-tight text-[var(--foreground)] sm:text-4xl">
                Créer votre espace
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
                Un seul compte pour piloter votre boutique. Ensuite, vous renseignez la fiche magasin, les portefeuilles
                et votre premier assistant.
              </p>
            </div>

            <Card padding="lg">
              <div className="space-y-5">
                <Field label="Nom" id="reg-name">
                  <Input
                    id="reg-name"
                    autoComplete="name"
                    placeholder="Votre nom ou celui de l’enseigne"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </Field>
                <Field label="Email" id="reg-email">
                  <Input
                    id="reg-email"
                    type="email"
                    autoComplete="email"
                    placeholder="vous@exemple.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </Field>
                <Field
                  label="Mot de passe"
                  id="reg-password"
                  hint="Au moins 10 caractères, avec une majuscule, un chiffre et un caractère spécial."
                >
                  <Input
                    id="reg-password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="••••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </Field>
              </div>

              <Button
                className="mt-6 w-full"
                size="lg"
                disabled={busy}
                onClick={() => void submit()}
              >
                {busy ? "Création du compte…" : "Créer mon espace"}
              </Button>
            </Card>

            <p className="text-center text-sm text-[var(--muted)]">
              <Link
                className="font-medium text-[var(--accent)] underline-offset-4 transition-colors hover:text-[var(--accent-hover)] hover:underline"
                href="/"
              >
                Retour à l’accueil
              </Link>
              {" "}
              <span className="text-[var(--foreground)]/40">ou</span>
              {" "}
              <Link
                className="font-medium text-[var(--accent)] underline-offset-4 transition-colors hover:text-[var(--accent-hover)] hover:underline"
                href="/assistant"
              >
                Accéder à la caisse
              </Link>
            </p>
          </div>
        </PageShell>
      </main>
      <SiteFooter />
    </div>
  );
}
