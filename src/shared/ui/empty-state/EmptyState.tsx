import React from "react";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/shared/styles/cn";

export interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: React.ReactNode;
  actions?: React.ReactNode;
  /** `inline` sits inside a list; `page` centres in a full route. */
  layout?: "inline" | "page";
  tone?: "neutral" | "warning";
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon,
  title,
  description,
  actions,
  layout = "inline",
  tone = "neutral",
  className,
}) => (
  <div
    className={cn(
      "flex flex-col items-center text-center",
      layout === "page" ? "gap-5 px-6 py-20" : "gap-4 px-6 py-14",
      className,
    )}
  >
    <span
      aria-hidden="true"
      className={cn(
        "flex h-11 w-11 items-center justify-center rounded-lg border",
        tone === "warning"
          ? "border-warning/25 bg-warning/10 text-warning"
          : "border-border bg-muted text-muted-foreground",
      )}
    >
      <Icon className="h-5 w-5" />
    </span>
    <div className="flex max-w-sm flex-col gap-1.5">
      <h3 className="type-title m-0 text-[0.9375rem]">{title}</h3>
      <p className="m-0 text-pretty text-[0.8125rem] leading-6 text-muted-foreground">
        {description}
      </p>
    </div>
    {actions ? (
      <div className="flex flex-wrap items-center justify-center gap-2">{actions}</div>
    ) : null}
  </div>
);
