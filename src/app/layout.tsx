import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import { ThemeToggleLayout } from "@/components/theme-toggle-layout";
import { ToastProvider } from "@/components/ui/toast-provider";
import { PwaRegister } from "@/components/pwa-register";
import { THEME_STORAGE_KEY } from "@/lib/theme-storage";
import "./globals.css";

const themeInitScript = `(function(){try{var k='${THEME_STORAGE_KEY}';var s=localStorage.getItem(k);var d;if(s==='dark')d=!0;else if(s==='light')d=!1;else d=window.matchMedia('(prefers-color-scheme: dark)').matches;if(d)document.documentElement.classList.add('dark');else document.documentElement.classList.remove('dark')}catch(e){}})();`;

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "SafeCaise · Multi-Bilan — Contrôle de caisse multi-wallet",
    template: "%s · SafeCaise",
  },
  description:
    "Bilan matin et soir, flux hors service, écarts par wallet et pilotage propriétaire. Solution professionnelle pour remplacer le cahier de caisse.",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fr"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body suppressHydrationWarning className="relative min-h-full flex flex-col font-sans">
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <ThemeProvider>
          <div className="app-bg" aria-hidden>
            <div className="app-bg-aurora" />
          </div>
          <PwaRegister />
          <ToastProvider>{children}</ToastProvider>
          <ThemeToggleLayout />
        </ThemeProvider>
      </body>
    </html>
  );
}
