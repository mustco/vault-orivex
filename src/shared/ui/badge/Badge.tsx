import React from "react";
import { cn } from "@/shared/styles/cn";

export type BadgeTone = "neutral" | "outline" | "primary" | "danger" | "warning" | "info" | "success";

/** Legacy Web Vault variant names mapped onto Nexora's tone scale. */
export type BadgeVariant = BadgeTone | "secondary" | "premium";

const toneClasses: Record<BadgeTone, string> = {
  neutral: "border-border bg-muted text-muted-foreground",
  outline: "border-input bg-transparent text-muted-foreground",
  primary: "border-primary/25 bg-primary/10 text-primary",
  danger: "border-destructive/25 bg-destructive/10 text-destructive",
  warning: "border-warning/25 bg-warning/10 text-warning",
  info: "border-info/25 bg-info/10 text-info",
  success: "border-success/25 bg-success/10 text-success",
};

const variantAlias: Record<string, BadgeTone> = {
  secondary: "neutral",
  premium: "warning",
};

const sizeClasses = {
  sm: "h-5 px-1.5 text-[0.6875rem]",
  md: "h-6 px-2 text-xs",
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  /** Legacy prop retained so existing feature code keeps rendering. */
  variant?: BadgeVariant;
  size?: keyof typeof sizeClasses;
  mono?: boolean;
}

export const Badge: React.FC<BadgeProps> = ({
  tone,
  variant,
  size = "sm",
  mono,
  className,
  children,
  ...props
}) => {
  const resolved: BadgeTone =
    tone ?? (variant ? (variantAlias[variant] ?? (variant as BadgeTone)) : "neutral");

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-sm border font-medium select-none",
        "[&_svg]:h-3 [&_svg]:w-3 [&_svg]:shrink-0",
        toneClasses[resolved] ?? toneClasses.neutral,
        sizeClasses[size],
        mono && "type-secret",
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
};

/** Small uppercase caption used above groups and in list headers. */
export const Eyebrow: React.FC<React.HTMLAttributes<HTMLSpanElement>> = ({
  className,
  ...props
}) => <span className={cn("type-label text-muted-foreground", className)} {...props} />;
