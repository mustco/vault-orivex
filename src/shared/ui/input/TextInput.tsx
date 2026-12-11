import React from "react";
import { cn } from "@/shared/styles/cn";
import { controlClasses, Field } from "./Field";

export interface TextInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: React.ReactNode;
  error?: string;
  helperText?: React.ReactNode;
  /** Leading affordance rendered inside the control. */
  startAddon?: React.ReactNode;
  /** Trailing affordance rendered inside the control. */
  endAddon?: React.ReactNode;
  /** Rendered on the right of the label row. */
  labelAction?: React.ReactNode;
  mono?: boolean;
  inputSize?: "md" | "lg";
  wrapperClassName?: string;
}

export const TextInput = React.forwardRef<HTMLInputElement, TextInputProps>(
  (
    {
      className,
      label,
      error,
      helperText,
      startAddon,
      endAddon,
      labelAction,
      mono,
      inputSize = "md",
      id,
      wrapperClassName,
      ...props
    },
    ref,
  ) => {
    const generatedId = React.useId();
    const inputId = id ?? (label ? `text-${generatedId}` : undefined);

    const input = (
      <input
        id={inputId}
        ref={ref}
        aria-invalid={error ? true : props["aria-invalid"]}
        className={cn(
          controlClasses,
          inputSize === "lg" ? "h-11" : "h-10",
          mono && "type-secret text-[0.8125rem]",
          startAddon && "pl-9",
          endAddon && "pr-10",
          className,
        )}
        {...props}
      />
    );

    return (
      <Field
        label={label}
        htmlFor={inputId}
        error={error}
        hint={helperText}
        action={labelAction}
        className={wrapperClassName}
      >
        {startAddon || endAddon ? (
          <div className="relative flex items-center">
            {startAddon ? (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-3 flex text-muted-foreground [&_svg]:h-4 [&_svg]:w-4"
              >
                {startAddon}
              </span>
            ) : null}
            {input}
            {endAddon ? (
              <span className="absolute right-3 flex items-center text-muted-foreground">
                {endAddon}
              </span>
            ) : null}
          </div>
        ) : (
          input
        )}
      </Field>
    );
  },
);
TextInput.displayName = "TextInput";
