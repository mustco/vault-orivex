"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/shared/styles/cn";
import { isNavActive, primaryNav, settingsNav, toolsNav } from "@/shared/config/navigation";
import { Eyebrow } from "@/shared/ui/badge/Badge";
import { AccountMenu } from "@/app/(dashboard)/_components/header/AccountMenu";
import { BrandLockup } from "@/shared/ui/brand/BrandLockup";

import { useTranslation } from "@/shared/i18n";

export interface SideNavProps {
  /** Called after a navigation click so the mobile drawer can close. */
  onNavigate?: () => void;
  className?: string;
}

/** Nexora's navigation rail. Rendered inline on desktop and inside a drawer on mobile. */
export const SideNav: React.FC<SideNavProps> = ({ onNavigate, className }) => {
  const pathname = usePathname();
  const { t } = useTranslation();

  const getPrimaryLabel = (href: string, fallback: string) => {
    if (href === "/vault") return t.nav.vault;
    if (href.startsWith("/tools")) return t.nav.tools;
    if (href === "/reports") return t.nav.reports;
    if (href.startsWith("/settings")) return t.nav.settings;
    return fallback;
  };

  const getContextualLabel = (href: string, fallback: string) => {
    if (href === "/tools/generator") return t.nav.generator;
    if (href === "/tools/import") return t.nav.import;
    if (href === "/tools/export") return t.nav.export;
    if (href === "/settings/account") return t.nav.account;
    if (href === "/settings/security") return t.nav.security;
    if (href === "/settings/appearance") return t.nav.appearance;
    return fallback;
  };

  const contextualNav = pathname.startsWith("/tools")
    ? { label: t.nav.tools, entries: toolsNav }
    : pathname.startsWith("/settings")
      ? { label: t.nav.settings, entries: settingsNav }
      : null;

  return (
    <div
      className={cn(
        "flex h-full flex-col bg-[#1f4b3a] text-emerald-50",
        className,
      )}
    >
      <div className="px-5 pb-5 pt-6">
        <Link
          href="/vault"
          onClick={onNavigate}
          className="inline-flex rounded-md outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          <BrandLockup className="text-emerald-50 [&>svg]:text-emerald-200 [&>span>span:last-child]:text-emerald-100/65" />
        </Link>
      </div>

      <nav aria-label="Primary" className="flex flex-col gap-0.5 px-3">
        {primaryNav.map((link) => {
          const active = isNavActive(pathname, link.href);
          const Icon = link.icon;

          return (
            <Link
              key={link.href}
              href={link.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group relative flex items-center gap-3 rounded-md px-2.5 py-2.5 text-sm transition-colors duration-200",
                "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                active
                  ? "bg-white/15 font-medium text-white shadow-sm"
                  : "text-emerald-100/72 hover:bg-white/8 hover:text-white",
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "absolute left-0 h-[1.125rem] w-0.5 rounded-full bg-emerald-200 transition-opacity duration-200",
                  active ? "opacity-100" : "opacity-0",
                )}
              />
              <Icon
                aria-hidden="true"
                className={cn(
                  "h-[1.125rem] w-[1.125rem] shrink-0",
                  active ? "text-emerald-200" : "text-emerald-100/65",
                )}
              />
              {getPrimaryLabel(link.href, link.label)}
            </Link>
          );
        })}
      </nav>

      {contextualNav ? (
        <nav
          aria-label={`${contextualNav.label} sections`}
          className="mt-3 flex flex-col gap-0.5 border-t border-white/10 px-3 pt-3"
        >
          <Eyebrow className="px-2.5 pb-1 text-[0.5625rem] text-emerald-100/55">{contextualNav.label}</Eyebrow>
          {contextualNav.entries.map((link) => {
            const active = pathname === link.href;
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[0.75rem] outline-none transition-colors duration-200",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  active
                    ? "bg-white/15 text-white"
                    : "text-emerald-100/72 hover:bg-white/8 hover:text-white",
                )}
              >
                <Icon
                  aria-hidden="true"
                  className={cn("h-3.5 w-3.5 shrink-0", active ? "text-emerald-200" : "text-emerald-100/65")}
                />
                <span className="truncate">{getContextualLabel(link.href, link.label)}</span>
              </Link>
            );
          })}
        </nav>
      ) : null}

      <div className="mt-auto flex flex-col gap-4 px-3 pb-3 pt-8">
        <AccountMenu
          onNavigate={onNavigate}
          className="text-emerald-50 hover:!bg-white/10 [&_.text-foreground]:!text-white [&_.text-muted-foreground]:!text-emerald-100/65"
        />
      </div>
    </div>
  );
};
