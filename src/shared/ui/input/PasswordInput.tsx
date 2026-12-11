"use client";

import React, { useState } from "react";
import { Check, Copy, Eye, EyeOff, RefreshCw } from "lucide-react";

import { copyToClipboard } from "@/shared/browser/clipboard";
import { cn } from "@/shared/styles/cn";
import { IconButton } from "@/shared/ui/button/IconButton";
import { controlClasses, Field } from "./Field";
import { StrengthMeter } from "./StrengthMeter";

export interface PasswordInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  label?: React.ReactNode;
  error?: string;
  helperText?: React.ReactNode;
  showStrengthMeter?: boolean;
  allowGenerate?: boolean;
  generatePassword?: () => string;
  onGeneratePassword?: (newPassword: string) => void;
  /** Adds a copy control next to the reveal toggle. */
  allowCopy?: boolean;
  /** Label used in the reveal/copy accessible names, e.g. "Password". */
  copyLabel?: string;
  /** Extra trailing controls rendered before the reveal toggle. */
  extraActions?: React.ReactNode;
  labelAction?: React.ReactNode;
  wrapperClassName?: string;
}

export const PasswordInput = React.forwardRef<HTMLInputElement, PasswordInputProps>(
  (
    {
      className,
      label,
      error,
      helperText,
      value,
      onChange,
      showStrengthMeter = false,
      allowGenerate = false,
      generatePassword,
      onGeneratePassword,
      allowCopy = true,
      copyLabel = "Password",
      extraActions,
      labelAction,
      id,
      wrapperClassName,
      ...props
    },
    ref,
  ) => {
    const [visible, setVisible] = useState(false);
    const [copied, setCopied] = useState(false);
    const generatedId = React.useId();
    const inputId = id ?? (label ? `password-${generatedId}` : undefined);
    const stringValue = typeof value === "string" ? value : "";
    const noun = copyLabel.toLocaleLowerCase();

    const handleCopy = async () => {
      if (!stringValue) return;
      await copyToClipboard(stringValue);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    };

    const handleGenerate = () => {
      const next = generatePassword?.();
      if (!next) return;
      if (onGeneratePassword) {
        onGeneratePassword(next);
      } else if (onChange) {
        onChange({ target: { value: next } } as React.ChangeEvent<HTMLInputElement>);
      }
    };

    return (
      <Field
        label={label}
        htmlFor={inputId}
        error={error}
        hint={helperText}
        action={labelAction}
        className={wrapperClassName}
      >
        <div className="relative flex items-center">
          <input
            id={inputId}
            ref={ref}
            type={visible ? "text" : "password"}
            value={value}
            onChange={onChange}
            autoComplete={props.autoComplete ?? "off"}
            spellCheck={false}
            aria-invalid={error ? true : props["aria-invalid"]}
            className={cn(
              controlClasses,
              "type-secret h-10 text-[0.8125rem]",
              allowGenerate && generatePassword
                ? "pr-28"
                : allowCopy
                  ? "pr-20"
                  : "pr-11",
              !visible && "tracking-[0.14em]",
              className,
            )}
            {...props}
          />
          <span className="absolute right-1.5 flex items-center gap-0.5">
            {extraActions}
            {allowGenerate && generatePassword ? (
              <IconButton size="sm" label={`Generate new ${noun}`} onClick={handleGenerate}>
                <RefreshCw />
              </IconButton>
            ) : null}
            {allowCopy && stringValue ? (
              <IconButton
                size="sm"
                label={copied ? "Copied" : `Copy ${noun}`}
                onClick={() => void handleCopy()}
              >
                {copied ? <Check className="text-primary" /> : <Copy />}
              </IconButton>
            ) : null}
            <IconButton
              size="sm"
              label={visible ? `Hide ${noun}` : `Show ${noun}`}
              aria-pressed={visible}
              onClick={() => setVisible((current) => !current)}
            >
              {visible ? <EyeOff /> : <Eye />}
            </IconButton>
          </span>
        </div>

        {showStrengthMeter && stringValue ? (
          <StrengthMeter value={stringValue} showHints className="pt-1.5" />
        ) : null}
      </Field>
    );
  },
);
PasswordInput.displayName = "PasswordInput";
