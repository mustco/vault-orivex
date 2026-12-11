import React from "react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/shared/styles/cn";
import { Badge } from "@/shared/ui/badge/Badge";
import { buttonClasses } from "@/shared/ui/button/Button";

export interface DeferredFeatureProps {
  /** Optional glyph. Defaults are supplied by each route. */
  icon?: LucideIcon;
  eyebrow?: string;
  title: string;
  description: React.ReactNode;
  /** Short list explaining what a complete implementation would require. */
  reason?: string;
  points?: string[];
  primaryAction?: { href: string; label: string };
  secondaryAction?: { href: string; label: string };
  className?: string;
}

/**
 * Shared presentation for every intentionally unavailable route. Keeps the tone
 * calm and explicit rather than showing a broken or fabricated screen.
 */
export function DeferredFeature({
  icon: Icon,
  eyebrow = "Feature availability",
  title,
  description,
  reason,
  points,
  primaryAction = { href: "/vault", label: "Back to vault" },
  secondaryAction,
  className,
}: DeferredFeatureProps) {
  const bullets = points ?? (reason ? [reason] : []);

  return (
    <div
      className={cn(
        "animate-rise mx-auto flex w-full max-w-xl flex-col items-start gap-6 px-4 py-16 sm:px-6 sm:py-24",
        className,
      )}
    >
      {Icon ? (
        <span
          aria-hidden="true"
          className="flex h-11 w-11 items-center justify-center rounded-lg border border-border bg-muted text-muted-foreground"
        >
          <Icon className="h-5 w-5" />
        </span>
      ) : null}

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="type-label text-muted-foreground">{eyebrow}</span>
          <Badge tone="outline">Not available</Badge>
        </div>
        <h1 className="type-display m-0 text-balance text-2xl sm:text-[1.75rem]">{title}</h1>
        <p className="m-0 text-pretty text-sm leading-6 text-muted-foreground">{description}</p>
      </div>

      {bullets.length ? (
        <ul className="flex w-full flex-col divide-y divide-border border-y border-border">
          {bullets.map((point) => (
            <li
              key={point}
              className="flex gap-3 py-3 text-[0.8125rem] leading-6 text-muted-foreground"
            >
              <span
                aria-hidden="true"
                className="mt-2.5 h-1 w-1 shrink-0 rounded-full bg-muted-foreground/50"
              />
              <span className="text-pretty">{point}</span>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <Link href={primaryAction.href} className={buttonClasses("primary", "md")}>
          {primaryAction.label}
        </Link>
        {secondaryAction ? (
          <Link href={secondaryAction.href} className={buttonClasses("ghost", "md")}>
            {secondaryAction.label}
          </Link>
        ) : null}
      </div>
    </div>
  );
}
