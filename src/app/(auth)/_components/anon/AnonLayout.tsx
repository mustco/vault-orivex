"use client";

import React, { useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import { Languages, Moon, Sun } from "lucide-react";

import { cn } from "@/shared/styles/cn";
import { BrandLockup } from "@/shared/ui/brand/BrandLockup";
import { AuthBackground } from "./AuthBackground";
import { useSettingsStore } from "@/shared/preferences/user-preferences-store";
import { useTranslation } from "@/shared/i18n";

export interface AnonLayoutProps {
  children: React.ReactNode;
  icon?: React.ReactNode;
  eyebrow?: React.ReactNode;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  secondaryContent?: React.ReactNode;
  maxWidth?: "sm" | "md" | "lg" | "xl";
  aside?: {
    heading: React.ReactNode;
    body: React.ReactNode;
    points?: React.ReactNode[];
  };
}

const maxWidthClasses = {
  sm: "max-w-sm",
  md: "max-w-[470px]",
  lg: "max-w-[470px]",
  xl: "max-w-xl",
};

/**
 * Modern, focused single-column auth layout for Nexora Vault.
 */
export const AnonLayout: React.FC<AnonLayoutProps> = ({
  children,
  title,
  subtitle,
  secondaryContent,
  maxWidth = "md",
}) => {
  const { preferences, setTheme, setLanguage } = useSettingsStore();
  const { isIndonesian } = useTranslation();
  const isDark = preferences.theme === "dark";

  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  useEffect(() => {
    if (title && typeof title === "string") {
      document.title = `${title} | Orivex Vault`;
    }
  }, [title]);

  return (
    <div className="relative flex min-h-dvh flex-col bg-background selection:bg-emerald-500/20">
      {/* Ambient background aura & grid */}
      <AuthBackground />

      {/* Top action bar: Language and Theme toggle, cleanly docked top-right */}
      <header className="relative z-10 flex items-center justify-end gap-2 px-6 py-4 sm:px-8">
        <button
          type="button"
          onClick={() => setLanguage(isIndonesian ? "en-US" : "id-ID")}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border/50 bg-card/60 px-2.5 py-1.5 text-xs text-muted-foreground backdrop-blur-sm transition-colors hover:bg-accent/70 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          aria-label="Switch language"
        >
          <Languages aria-hidden="true" className="h-3.5 w-3.5 text-primary" />
          <span suppressHydrationWarning>
            {mounted ? (isIndonesian ? "ID" : "EN") : "EN"}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setTheme(isDark ? "light" : "dark")}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border/50 bg-card/60 px-2.5 py-1.5 text-xs text-muted-foreground backdrop-blur-sm transition-colors hover:bg-accent/70 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          aria-label={`Switch to ${isDark ? "light" : "dark"} theme`}
        >
          {mounted && isDark ? (
            <Moon aria-hidden="true" className="h-3.5 w-3.5 text-emerald-400" />
          ) : (
            <Sun aria-hidden="true" className="h-3.5 w-3.5 text-amber-500" />
          )}
          <span suppressHydrationWarning>
            {mounted
              ? isDark
                ? isIndonesian
                  ? "Gelap"
                  : "Dark"
                : isIndonesian
                  ? "Terang"
                  : "Light"
              : "Theme"}
          </span>
        </button>
      </header>

      {/* Center main container */}
      <main className="relative z-10 mx-auto flex w-full flex-1 flex-col items-center justify-center px-4 pb-12 pt-2 sm:px-6">
        <div className={cn("flex w-full flex-col items-center gap-5", maxWidthClasses[maxWidth])}>
          {/* Single clean brand lockup at top */}
          <Link
            href="/login"
            className="group flex items-center transition-transform hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring rounded-lg"
          >
            <BrandLockup size="lg" />
          </Link>

          {/* Elevated Glass Form Card */}
          <div className="w-full rounded-2xl border border-border/80 bg-card p-6 shadow-[0_12px_36px_rgba(0,0,0,0.05)] backdrop-blur-md sm:p-8 dark:bg-card/95 dark:shadow-[0_12px_36px_rgba(0,0,0,0.35)]">
            {/* Form Header */}
            {title ? (
              <div className="mb-5 text-center">
                <h1 className="m-0 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                  {title}
                </h1>
                {subtitle ? (
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                    {subtitle}
                  </p>
                ) : null}
              </div>
            ) : null}

            {/* Form Fields */}
            {children}
          </div>

          {/* Secondary Links below Card */}
          {secondaryContent ? (
            <div className="text-center text-xs leading-relaxed text-muted-foreground sm:text-sm">
              {secondaryContent}
            </div>
          ) : null}
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 py-3 text-center text-[0.6875rem] text-muted-foreground/50">
        © {new Date().getFullYear()} Orivex Vault
      </footer>
    </div>
  );
};
