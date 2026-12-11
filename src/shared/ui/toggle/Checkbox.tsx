"use client";

import React from "react";
import { Check, Minus } from "lucide-react";

import { cn } from "@/shared/styles/cn";

export interface CheckboxProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type" | "onChange"> {
  checked: boolean;
  /** Receives the next checked value. */
  onChange: (checked: boolean) => void;
  label?: React.ReactNode;
  description?: React.ReactNode;
  indeterminate?: boolean;
  boxClassName?: string;
}

/**
 * Native checkbox with a painted box on top, so form semantics and keyboard
 * behaviour stay intact while matching Nexora's control chrome.
 */
export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  (
    { checked, onChange, label, description, indeterminate, disabled, className, boxClassName, id, ...props },
    forwardedRef,
  ) => {
    const innerRef = React.useRef<HTMLInputElement | null>(null);
    React.useImperativeHandle(forwardedRef, () => innerRef.current as HTMLInputElement);

    React.useEffect(() => {
      if (innerRef.current) innerRef.current.indeterminate = Boolean(indeterminate);
    }, [indeterminate]);

    const generatedId = React.useId();
    const inputId = id ?? `checkbox-${generatedId}`;

    const box = (
      <span className={cn("relative inline-flex h-[1.125rem] w-[1.125rem] shrink-0", boxClassName)}>
        <input
          id={inputId}
          ref={innerRef}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(event) => onChange(event.target.checked)}
          className="peer h-full w-full cursor-pointer appearance-none rounded-sm border border-input bg-elevated shadow-quiet transition-colors duration-200 ease-out checked:border-primary checked:bg-primary indeterminate:border-primary indeterminate:bg-primary hover:border-ring disabled:cursor-not-allowed disabled:opacity-50"
          {...props}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center text-primary-foreground opacity-0 transition-opacity duration-150 peer-checked:opacity-100 peer-indeterminate:opacity-0"
        >
          <Check className="h-3.5 w-3.5" strokeWidth={3} />
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center text-primary-foreground opacity-0 transition-opacity duration-150 peer-indeterminate:opacity-100"
        >
          <Minus className="h-3.5 w-3.5" strokeWidth={3} />
        </span>
      </span>
    );

    if (!label && !description) {
      return <span className={cn("inline-flex", className)}>{box}</span>;
    }

    return (
      <label
        htmlFor={inputId}
        className={cn(
          "flex cursor-pointer items-start gap-3 py-1 text-sm text-foreground select-none",
          disabled && "cursor-not-allowed opacity-60",
          className,
        )}
      >
        <span className="mt-0.5 inline-flex">{box}</span>
        <span className="flex flex-col gap-0.5">
          {label ? <span className="leading-5">{label}</span> : null}
          {description ? (
            <span className="text-[0.8125rem] leading-5 text-muted-foreground">{description}</span>
          ) : null}
        </span>
      </label>
    );
  },
);
Checkbox.displayName = "Checkbox";
