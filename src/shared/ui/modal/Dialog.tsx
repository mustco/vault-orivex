"use client";

import React, { useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

import { cn } from "@/shared/styles/cn";
import { IconButton } from "@/shared/ui/button/IconButton";
import {
  useEscape,
  useFocusTrap,
  useMounted,
  useOverlayPresence,
  useScrollLock,
} from "@/shared/ui/overlay";

/** Instant close without exit animation */
const EXIT_MS = 0;

export interface DialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  /** Rendered next to the close control, e.g. a type badge. */
  headerEnd?: React.ReactNode;
  footer?: React.ReactNode;
  children?: React.ReactNode;
  size?: "sm" | "md" | "lg" | "xl" | "full";
  /** Legacy prop: tints the body with the alternate surface. */
  background?: "default" | "alt";
  /** Hides the header divider for short confirm dialogs. */
  flushHeader?: boolean;
  className?: string;
}

const sizeClasses: Record<NonNullable<DialogProps["size"]>, string> = {
  sm: "sm:max-w-md",
  md: "sm:max-w-xl",
  lg: "sm:max-w-2xl",
  xl: "sm:max-w-4xl",
  full: "sm:max-w-[95vw]",
};

export const Dialog: React.FC<DialogProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  headerEnd,
  footer,
  children,
  size = "md",
  background = "default",
  flushHeader,
  className,
}) => {
  const panelRef = useRef<HTMLDivElement>(null);
  const mounted = useMounted();
  const titleId = React.useId();
  const descriptionId = React.useId();
  const { present, state } = useOverlayPresence(isOpen, EXIT_MS);
  const closing = state === "closing";

  /* Hold the scroll lock through the exit animation: releasing it at the start
     would widen the page behind a panel that is still on screen. */
  useScrollLock(present);
  useEscape(isOpen, onClose);
  useFocusTrap(panelRef, isOpen);

  if (!mounted || !present) return null;

  return createPortal(
    <div
      className={cn(
        "fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-6",
        closing && "pointer-events-none",
      )}
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        onWheel={(e) => e.preventDefault()}
        className={cn(
          "absolute inset-0 bg-foreground/30 overscroll-contain",
          closing ? "opacity-0" : "animate-fade",
        )}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={subtitle ? descriptionId : undefined}
        tabIndex={-1}
        className={cn(
          "relative flex max-h-[92dvh] w-full flex-col overflow-hidden overscroll-contain rounded-t-xl border border-border bg-card text-card-foreground shadow-float outline-none sm:max-h-[85dvh] sm:rounded-xl",
          closing ? "" : "animate-modal-in",
          sizeClasses[size],
          className,
        )}
      >
        <header
          className={cn(
            "flex shrink-0 items-start gap-3 px-5 pb-4 pt-5 sm:px-6",
            !flushHeader && "border-b border-border",
          )}
        >
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <h2 id={titleId} className="type-title m-0 truncate text-lg">
              {title}
            </h2>
            {subtitle ? (
              <p id={descriptionId} className="m-0 text-[0.8125rem] leading-5 text-muted-foreground">
                {subtitle}
              </p>
            ) : null}
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {headerEnd}
            <IconButton label="Close dialog" size="sm" className="-mr-1 mt-0.5" onClick={onClose}>
              <X />
            </IconButton>
          </div>
        </header>

        {children ? (
          <div
            className={cn(
              "scrollbar-quiet min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6",
              background === "alt" && "bg-surface",
            )}
          >
            {children}
          </div>
        ) : null}

        {footer ? (
          <footer className="flex shrink-0 flex-wrap items-center gap-2 border-t border-border bg-surface px-5 py-4 sm:px-6">
            {footer}
          </footer>
        ) : null}
      </div>
    </div>,
    document.body,
  );
};
