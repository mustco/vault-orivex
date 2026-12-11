"use client";

import React from "react";

import { cn } from "@/shared/styles/cn";

export interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: React.ReactNode;
  description?: React.ReactNode;
  /** Accessible name when no visible label is rendered. */
  ariaLabel?: string;
  id?: string;
  disabled?: boolean;
  className?: string;
}

export const Switch: React.FC<SwitchProps> = ({
  checked,
  onChange,
  label,
  description,
  ariaLabel,
  id,
  disabled = false,
  className,
}) => {
  const generatedId = React.useId();
  const switchId = id ?? `switch-${generatedId}`;

  const control = (
    <button
      type="button"
      id={switchId}
      role="switch"
      aria-checked={checked}
      aria-label={label ? undefined : (ariaLabel ?? "Toggle")}
      disabled={disabled}
      onClick={() => !disabled && onChange(!checked)}
      className={cn(
        "relative inline-flex h-6 w-10 shrink-0 cursor-pointer items-center rounded-full border border-transparent transition-colors duration-200 ease-out",
        "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        checked ? "bg-primary" : "bg-input",
        disabled && "cursor-not-allowed opacity-50",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none ml-0.5 h-5 w-5 rounded-full bg-elevated shadow-quiet transition-transform duration-200 ease-out",
          checked ? "translate-x-4" : "translate-x-0",
        )}
      />
    </button>
  );

  if (!label && !description) return <span className={className}>{control}</span>;

  return (
    <div className={cn("flex items-start justify-between gap-6 py-3", className)}>
      <div className="flex flex-col gap-0.5">
        {label ? (
          <label htmlFor={switchId} className="cursor-pointer text-sm font-medium text-foreground">
            {label}
          </label>
        ) : null}
        {description ? (
          <p className="text-[0.8125rem] leading-5 text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {control}
    </div>
  );
};
