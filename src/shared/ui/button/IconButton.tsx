"use client";

import React from "react";
import { cn } from "@/shared/styles/cn";
import { Tooltip } from "@/shared/ui/tooltip/Tooltip";
import type { ButtonVariant } from "./Button";

export type IconButtonSize = "sm" | "md" | "lg";

const variantAlias: Record<string, string> = {
  secondary: "outline",
  primaryOutline: "outline",
  primaryGhost: "ghost",
  dangerGhost: "danger",
  subtleGhost: "ghost",
  "danger-outline": "danger",
  "danger-ghost": "danger",
  link: "ghost",
  "primary-outline": "outline",
};

const variantClasses: Record<string, string> = {
  ghost: "text-muted-foreground hover:bg-accent/70 hover:text-foreground",
  outline: "border-border bg-surface text-muted-foreground hover:border-input hover:text-foreground",
  subtle: "bg-accent/70 text-accent-foreground hover:bg-accent",
  primary: "bg-primary text-primary-foreground hover:bg-primary/90",
  danger: "text-destructive hover:bg-destructive/10",
};

const sizeClasses: Record<IconButtonSize, string> = {
  sm: "h-7 w-7 rounded-sm",
  md: "h-9 w-9",
  lg: "h-11 w-11",
};

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: IconButtonSize;
  /** Required — used for both the accessible name and the tooltip. */
  label: string;
  /** Legacy slot. Prefer passing the glyph as children. */
  icon?: React.ReactNode;
  active?: boolean;
  tooltip?: boolean;
  tooltipSide?: "top" | "bottom" | "left" | "right";
}

export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
  (
    {
      className,
      variant = "ghost",
      size = "md",
      label,
      icon,
      active,
      tooltip = true,
      tooltipSide = "top",
      children,
      type,
      ...props
    },
    ref,
  ) => {
    const resolved = variantAlias[variant] ?? variant;

    const button = (
      <button
        ref={ref}
        type={type ?? "button"}
        aria-label={label}
        className={cn(
          "inline-flex shrink-0 cursor-pointer items-center justify-center rounded-md border border-transparent",
          "transition-[background-color,border-color,color,opacity] duration-200 ease-out",
          "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          "disabled:pointer-events-none disabled:opacity-45",
          "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='h-'])]:h-4 [&_svg:not([class*='h-'])]:w-4",
          variantClasses[resolved] ?? variantClasses.ghost,
          sizeClasses[size],
          active && "bg-accent text-foreground",
          className,
        )}
        {...props}
      >
        {children ?? icon}
      </button>
    );

    if (!tooltip) return button;

    return (
      <Tooltip label={label} side={tooltipSide}>
        {button}
      </Tooltip>
    );
  },
);
IconButton.displayName = "IconButton";
