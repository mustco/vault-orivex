import React from "react";
import { cn } from "@/shared/styles/cn";

/** Shared control chrome for every Nexora text-like input. */
export const controlClasses = [
  "w-full rounded-md border border-input bg-elevated px-3 text-sm text-foreground",
  "shadow-quiet transition-[border-color,box-shadow] duration-200 ease-out",
  "placeholder:text-muted-foreground/80",
  "focus-visible:border-ring focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/20",
  "disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground",
  "aria-[invalid=true]:border-destructive aria-[invalid=true]:ring-[3px] aria-[invalid=true]:ring-destructive/15",
].join(" ");

export interface FieldShellProps {
  label?: React.ReactNode;
  htmlFor?: string;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  /** Rendered on the right of the label row — good for small actions. */
  action?: React.ReactNode;
  optional?: boolean;
  className?: string;
  children: React.ReactNode;
}

/** Label + control + hint/error, matching Nexora's field rhythm. */
export const Field: React.FC<FieldShellProps> = ({
  label,
  htmlFor,
  hint,
  error,
  action,
  optional,
  className,
  children,
}) => (
  <div className={cn("flex w-full flex-col gap-1.5", className)}>
    {label || action ? (
      <div className="flex items-baseline justify-between gap-3">
        {label ? (
          <label htmlFor={htmlFor} className="type-label text-muted-foreground">
            {label}
            {optional ? (
              <span className="ml-1.5 normal-case tracking-normal opacity-70">optional</span>
            ) : null}
          </label>
        ) : (
          <span />
        )}
        {action}
      </div>
    ) : null}
    {children}
    {error ? (
      <p className="text-[0.8125rem] leading-5 text-destructive">{error}</p>
    ) : hint ? (
      <p className="text-[0.8125rem] leading-5 text-muted-foreground">{hint}</p>
    ) : null}
  </div>
);

export const FieldGrid: React.FC<{ className?: string; children: React.ReactNode }> = ({
  className,
  children,
}) => <div className={cn("grid gap-4 sm:grid-cols-2", className)}>{children}</div>;
