"use client";

import { THEME_STORAGE_KEY, type ThemePreference } from "@/lib/theme-storage";
import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useState,
  type ReactNode,
} from "react";

function applyDomTheme(t: ThemePreference): void {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("dark", t === "dark");
}

type ThemeContextValue = {
  theme: ThemePreference;
  setTheme: (t: ThemePreference) => void;
  toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

function readThemeFromDom(): ThemePreference {
  if (typeof document === "undefined") return "light";
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  // Toujours « light » au premier rendu (SSR + 1er rendu client) pour matcher le HTML serveur.
  // Le script inline a déjà posé la classe sur <html> ; on resynchronise juste après hydratation.
  const [theme, setThemeState] = useState<ThemePreference>("light");

  useLayoutEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- alignement unique avec le DOM réel
    setThemeState(readThemeFromDom());
  }, []);

  const setTheme = useCallback((t: ThemePreference) => {
    localStorage.setItem(THEME_STORAGE_KEY, t);
    applyDomTheme(t);
    setThemeState(t);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const next: ThemePreference = prev === "dark" ? "light" : "dark";
      localStorage.setItem(THEME_STORAGE_KEY, next);
      applyDomTheme(next);
      return next;
    });
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme doit être utilisé dans ThemeProvider.");
  }
  return ctx;
}
