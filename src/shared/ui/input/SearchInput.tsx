"use client";

import React from "react";
import { Search, X } from "lucide-react";

import { cn } from "@/shared/styles/cn";
import { IconButton } from "@/shared/ui/button/IconButton";
import { controlClasses } from "./Field";

export interface SearchInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  value: string;
  onClear?: () => void;
  /** Renders the "/" hint on desktop while the field is empty. */
  showShortcutHint?: boolean;
}

export const SearchInput = React.forwardRef<HTMLInputElement, SearchInputProps>(
  (
    { className, value, onClear, onChange, showShortcutHint, placeholder = "Search vault", ...props },
    forwardedRef,
  ) => {
    const innerRef = React.useRef<HTMLInputElement | null>(null);
    React.useImperativeHandle(forwardedRef, () => innerRef.current as HTMLInputElement);

    return (
      <div className={cn("relative flex items-center", className)}>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-3 flex text-muted-foreground"
        >
          <Search className="h-4 w-4" />
        </span>
        <input
          ref={innerRef}
          type="search"
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className={cn(
            controlClasses,
            "h-10 pl-9 [&::-webkit-search-cancel-button]:hidden",
            value ? "pr-11" : "pr-3 sm:pr-20",
          )}
          {...props}
        />
        <span className="absolute right-1.5 flex items-center gap-0.5">
          {value ? (
            <IconButton
              size="sm"
              label="Clear search"
              onClick={() => {
                onClear?.();
                innerRef.current?.focus();
              }}
            >
              <X />
            </IconButton>
          ) : showShortcutHint ? (
            <kbd
              aria-hidden="true"
              className="mr-1.5 hidden rounded-sm border border-border bg-muted px-1.5 py-0.5 font-mono text-[0.6875rem] text-muted-foreground sm:inline-block"
            >
              /
            </kbd>
          ) : null}
        </span>
      </div>
    );
  },
);
SearchInput.displayName = "SearchInput";
