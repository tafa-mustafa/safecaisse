"use client";

import { ThemeToggle } from "@/components/theme-toggle";
import { usePathname } from "next/navigation";

/**
 * Bouton flottant sur les écrans sans en-tête marketing (caisse, dashboard).
 * Les pages avec {@link SiteHeader} utilisent le bouton inline à la place.
 */
export function ThemeToggleLayout() {
  const pathname = usePathname();
  const showFloating =
    pathname.startsWith("/assistant") || pathname.startsWith("/dashboard");
  if (!showFloating) return null;
  return <ThemeToggle variant="floating" />;
}
