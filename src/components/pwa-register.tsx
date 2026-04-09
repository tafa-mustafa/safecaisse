"use client";

import { useEffect } from "react";

export function PwaRegister() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }

    const isDev =
      process.env.NODE_ENV !== "production" ||
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1";

    if (isDev) {
      // Evite les mismatches d'hydratation en dev dus à des HTML/JS servis depuis un cache SW.
      void (async () => {
        const hadController = Boolean(navigator.serviceWorker.controller);
        const regs = await navigator.serviceWorker.getRegistrations();
        const unregistered = await Promise.all(regs.map((reg) => reg.unregister()));
        if ("caches" in window) {
          const keys = await caches.keys();
          await Promise.all(keys.map((k) => caches.delete(k)));
        }
        // Si la page était contrôlée par un SW, on force un reload unique
        // pour repartir sur un cycle SSR/CSR propre sans cache applicatif.
        if (hadController && unregistered.some(Boolean) && !sessionStorage.getItem("sw-dev-reset")) {
          sessionStorage.setItem("sw-dev-reset", "1");
          window.location.reload();
        }
      })();
      return;
    }

    const register = async () => {
      try {
        await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      } catch {
        // Echec silencieux: ne pas bloquer l'app si le SW ne s'enregistre pas.
      }
    };

    void register();
  }, []);

  return null;
}
