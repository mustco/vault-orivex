"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";

import { cn } from "@/shared/styles/cn";

export interface PageHeaderProps {
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  backTo?: { href: string; label: string };
  className?: string;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  eyebrow,
  title,
  description,
  actions,
  backTo,
  className,
}) => {
  useEffect(() => {
    if (typeof title === "string") {
      document.title = `${title} | Orivex Vault`;
    }
  }, [title]);

  return (
    <header className={cn("flex flex-col gap-4", className)}>
    {backTo ? (
      <Link
        href={backTo.href}
        className="inline-flex w-fit items-center gap-1.5 rounded-sm text-[0.8125rem] text-muted-foreground transition-colors duration-200 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <ChevronLeft aria-hidden="true" className="h-3.5 w-3.5" />
        {backTo.label}
      </Link>
    ) : null}
    <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex max-w-2xl flex-col gap-2">
        {eyebrow ? <span className="type-label text-muted-foreground">{eyebrow}</span> : null}
        <h1 className="type-display m-0 text-balance text-2xl sm:text-[1.75rem]">{title}</h1>
        {description ? (
          <p className="m-0 text-pretty text-sm leading-6 text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
      ) : null}
    </div>
  </header>
);
};

/** Standard content width and rhythm for every non-vault route. */
export const PageBody: React.FC<{
  children: React.ReactNode;
  className?: string;
  width?: "narrow" | "default" | "wide";
}> = ({ children, className, width = "default" }) => (
  <div className="flex-1 min-w-0 overflow-y-auto">
    <div
      className={cn(
        "animate-rise mx-auto flex w-full flex-col gap-8 px-4 py-8 sm:px-6 sm:py-10 lg:px-10 lg:py-12",
        width === "narrow" && "max-w-2xl",
        width === "default" && "max-w-4xl",
        width === "wide" && "max-w-6xl",
        className,
      )}
    >
      {children}
    </div>
  </div>
);

export interface PanelProps {
  title?: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  footer?: React.ReactNode;
  children?: React.ReactNode;
  /** Removes inner padding so lists can sit flush against the border. */
  flush?: boolean;
  tone?: "default" | "danger";
  className?: string;
}

export const Panel: React.FC<PanelProps> = ({
  title,
  description,
  actions,
  footer,
  children,
  flush,
  tone = "default",
  className,
}) => (
  <section
    className={cn(
      "overflow-hidden rounded-xl border bg-card text-card-foreground",
      tone === "danger" ? "border-destructive/30" : "border-border",
      className,
    )}
  >
    {title ? (
      <header
        className={cn(
          "flex flex-wrap items-start justify-between gap-3 px-5 py-4",
          children && "border-b",
          tone === "danger" ? "border-destructive/25 bg-destructive/5" : "border-border",
        )}
      >
        <div className="flex min-w-0 flex-col gap-1">
          <h2
            className={cn(
              "type-title m-0 text-[0.9375rem]",
              tone === "danger" && "text-destructive",
            )}
          >
            {title}
          </h2>
          {description ? (
            <p className="m-0 text-pretty text-[0.8125rem] leading-5 text-muted-foreground">
              {description}
            </p>
          ) : null}
        </div>
        {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
      </header>
    ) : null}
    {children ? <div className={cn(!flush && "px-5 py-5")}>{children}</div> : null}
    {footer ? (
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-surface px-5 py-3.5">
        {footer}
      </footer>
    ) : null}
  </section>
);
