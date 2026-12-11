"use client";

import React from "react";

import { cn } from "@/shared/styles/cn";
import { controlClasses, Field } from "@/shared/ui/input/Field";

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: React.ReactNode;
  hint?: React.ReactNode;
  error?: string;
  mono?: boolean;
  optional?: boolean;
  wrapperClassName?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    { className, label, hint, error, mono, optional, rows = 4, id, wrapperClassName, ...props },
    ref,
  ) => {
    const generatedId = React.useId();
    const textareaId = id ?? (label ? `textarea-${generatedId}` : undefined);

    const control = (
      <textarea
        id={textareaId}
        ref={ref}
        rows={rows}
        aria-invalid={error ? true : props["aria-invalid"]}
        className={cn(
          controlClasses,
          "resize-y py-2.5 leading-relaxed",
          mono && "type-secret text-[0.8125rem]",
          className,
        )}
        {...props}
      />
    );

    if (!label && !hint && !error) return control;

    return (
      <Field
        label={label}
        htmlFor={textareaId}
        hint={hint}
        error={error}
        optional={optional}
        className={wrapperClassName}
      >
        {control}
      </Field>
    );
  },
);
Textarea.displayName = "Textarea";
