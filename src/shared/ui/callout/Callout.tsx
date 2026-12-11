import React from "react";
import { cn } from "@/shared/styles/cn";
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from "lucide-react";

export type CalloutType = "info" | "warning" | "danger" | "success" | "subtle";

export interface CalloutProps {
  type?: CalloutType;
  title?: React.ReactNode;
  children: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}

const typeConfig: Record<
  CalloutType,
  { shell: string; accent: string; icon: React.ReactNode }
> = {
  info: {
    shell: "border-info/25 bg-info/8",
    accent: "text-info",
    icon: <Info aria-hidden="true" className="h-4 w-4 shrink-0" />,
  },
  warning: {
    shell: "border-warning/30 bg-warning/10",
    accent: "text-warning",
    icon: <AlertTriangle aria-hidden="true" className="h-4 w-4 shrink-0" />,
  },
  danger: {
    shell: "border-destructive/25 bg-destructive/8",
    accent: "text-destructive",
    icon: <AlertCircle aria-hidden="true" className="h-4 w-4 shrink-0" />,
  },
  success: {
    shell: "border-primary/25 bg-primary/8",
    accent: "text-primary",
    icon: <CheckCircle2 aria-hidden="true" className="h-4 w-4 shrink-0" />,
  },
  subtle: {
    shell: "border-border bg-surface",
    accent: "text-muted-foreground",
    icon: <Info aria-hidden="true" className="h-4 w-4 shrink-0" />,
  },
};

/** Inline advisory block using Nexora's quiet tinted-surface treatment. */
export const Callout: React.FC<CalloutProps> = ({
  type = "info",
  title,
  children,
  icon,
  className,
}) => {
  const config = typeConfig[type];

  return (
    <div className={cn("flex items-start gap-3 rounded-xl border px-4 py-3.5", config.shell, className)}>
      <span className={cn("mt-0.5", config.accent)}>{icon ?? config.icon}</span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {title ? (
          <p className={cn("m-0 text-[0.8125rem] font-medium leading-5", config.accent)}>{title}</p>
        ) : null}
        <div className="text-pretty text-[0.8125rem] leading-5 text-muted-foreground">{children}</div>
      </div>
    </div>
  );
};
