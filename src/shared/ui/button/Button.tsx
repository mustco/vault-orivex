import React from "react";
import { cn } from "@/shared/styles/cn";
import { Loader2 } from "lucide-react";

/**
 * Nexora's button variants. The legacy Web Vault names are kept as aliases so
 * existing feature code keeps working without behavioural changes.
 */
export type ButtonVariant =
  | "primary"
  | "outline"
  | "subtle"
  | "ghost"
  | "danger"
  | "danger-outline"
  | "danger-ghost"
  | "link"
  // Legacy aliases
  | "secondary"
  | "primaryOutline"
  | "primaryGhost"
  | "dangerGhost"
  | "subtleGhost";

export type ButtonSize = "sm" | "md" | "lg" | "none";

const variantAlias: Record<string, string> = {
  secondary: "outline",
  primaryOutline: "primary-outline",
  primaryGhost: "ghost",
  dangerGhost: "danger-ghost",
  subtleGhost: "ghost",
};

export const buttonBase = [
  "relative inline-flex shrink-0 items-center justify-center gap-2 rounded-md border border-transparent",
  "text-sm font-medium whitespace-nowrap select-none cursor-pointer",
  "transition-[background-color,border-color,color,box-shadow,opacity] duration-200 ease-out",
  "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
  "disabled:pointer-events-none disabled:opacity-45",
  "[&_svg]:pointer-events-none [&_svg]:shrink-0",
].join(" ");

export const buttonVariantClasses: Record<string, string> = {
  primary:
    "bg-primary text-primary-foreground shadow-quiet hover:bg-primary/90 active:bg-primary/95 dark:bg-[#1f4b3a] dark:text-[#f4faf6] dark:hover:bg-[#285e48] dark:active:bg-[#193e30]",
  outline: "border-border bg-surface text-foreground hover:border-input hover:bg-accent/60",
  "primary-outline": "border-primary/40 bg-transparent text-primary hover:bg-primary/10",
  subtle: "bg-accent/70 text-accent-foreground hover:bg-accent",
  ghost: "text-muted-foreground hover:bg-accent/70 hover:text-foreground",
  danger: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
  "danger-outline": "border-destructive/35 text-destructive hover:bg-destructive/10",
  "danger-ghost": "text-destructive hover:bg-destructive/10",
  link: "h-auto rounded-sm px-0 text-primary underline decoration-primary/30 decoration-1 underline-offset-4 hover:decoration-primary",
};

export const buttonSizeClasses: Record<ButtonSize, string> = {
  sm: "h-8 px-2.5 text-[0.8125rem]",
  md: "h-9 px-3.5",
  lg: "h-11 px-5 text-[0.9375rem]",
  none: "",
};

export function buttonClasses(
  variant: ButtonVariant = "outline",
  size: ButtonSize = "md",
  block = false,
  className?: string,
) {
  const resolved = variantAlias[variant] ?? variant;
  return cn(
    buttonBase,
    buttonVariantClasses[resolved] ?? buttonVariantClasses.outline,
    buttonSizeClasses[size],
    block && "w-full",
    className,
  );
}

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  block?: boolean;
  startIcon?: React.ReactNode;
  endIcon?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "outline",
      size = "md",
      loading = false,
      disabled,
      block = false,
      startIcon,
      endIcon,
      children,
      type,
      ...props
    },
    ref,
  ) => (
    <button
      ref={ref}
      type={type ?? "button"}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(buttonClasses(variant, size, block), "[&_svg:not([class*='size-'])]:h-4 [&_svg:not([class*='size-'])]:w-4", className)}
      {...props}
    >
      {loading ? (
        <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
      ) : (
        startIcon ?? null
      )}
      {children}
      {!loading && endIcon ? endIcon : null}
    </button>
  ),
);
Button.displayName = "Button";
