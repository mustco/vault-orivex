"use client";

import React from "react";

import { cn } from "@/shared/styles/cn";

export interface CodeInputProps {
  value: string;
  onValueChange: (value: string) => void;
  length?: number;
  label: string;
  invalid?: boolean;
  disabled?: boolean;
  onComplete?: (value: string) => void;
  autoFocus?: boolean;
  className?: string;
}

/**
 * Paste-friendly digit input. A single visually-hidden field owns the value and
 * the keyboard, so pasting a full code works and screen readers get one control.
 */
export const CodeInput: React.FC<CodeInputProps> = ({
  value,
  onValueChange,
  length = 6,
  label,
  invalid,
  disabled,
  onComplete,
  autoFocus,
  className,
}) => {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [focused, setFocused] = React.useState(false);
  const digits = value.padEnd(length, " ").slice(0, length).split("");
  const activeIndex = Math.min(value.length, length - 1);

  const handleChange = (raw: string) => {
    const next = raw.replace(/\D/g, "").slice(0, length);
    onValueChange(next);
    if (next.length === length) onComplete?.(next);
  };

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        onClick={() => inputRef.current?.focus()}
        className="flex cursor-text justify-between gap-2"
      >
        {digits.map((digit, index) => {
          const filled = digit.trim() !== "";
          const isActive = focused && index === activeIndex;
          return (
            <span
              key={index}
              className={cn(
                "type-secret flex h-14 flex-1 items-center justify-center rounded-md border bg-elevated text-xl tabular-nums shadow-quiet transition-[border-color,box-shadow] duration-200",
                filled ? "text-foreground" : "text-muted-foreground",
                invalid
                  ? "border-destructive ring-[3px] ring-destructive/15"
                  : isActive
                    ? "border-ring ring-[3px] ring-ring/20"
                    : "border-input",
              )}
            >
              {filled ? digit : ""}
            </span>
          );
        })}
      </button>

      <input
        ref={inputRef}
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]*"
        maxLength={length}
        aria-label={label}
        aria-invalid={invalid}
        disabled={disabled}
        autoFocus={autoFocus}
        value={value}
        onChange={(event) => handleChange(event.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onPaste={(event) => {
          event.preventDefault();
          handleChange(event.clipboardData.getData("text"));
        }}
        className="sr-only"
      />
    </div>
  );
};
