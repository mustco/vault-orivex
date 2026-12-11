"use client";

import React, { useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

import { cn } from "@/shared/styles/cn";
import { IconButton, type IconButtonSize } from "@/shared/ui/button/IconButton";
import {
  useEscape,
  useFocusTrap,
  MOBILE_MODAL_EXIT_MS,
  useMounted,
  useMobileViewport,
  useOverlayPresence,
  useScrollLock,
} from "@/shared/ui/overlay";

const EXIT_MS = 0;

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  /** `left` for navigation, `right` for contextual panels, `center` for editors. */
  side?: "left" | "right" | "center";
  title?: React.ReactNode;
  description?: React.ReactNode;
  headerActions?: React.ReactNode;
  footer?: React.ReactNode;
  /** Width utility for the right drawer. */
  width?: string;
  /** Width utility for the centred panel. */
  centerWidth?: string;
  /** Renders children directly so the panel can own its own scroll regions. */
  bare?: boolean;
  showClose?: boolean;
  closeButtonSize?: IconButtonSize;
  closeButtonClassName?: string;
  closeIconClassName?: string;
  headerClassName?: string;
  ariaLabel?: string;
  className?: string;
  children: React.ReactNode;
}

export const Drawer: React.FC<DrawerProps> = ({
  open,
  onClose,
  side = "right",
  title,
  description,
  headerActions,
  footer,
  width = "sm:max-w-lg",
  centerWidth = "sm:max-w-xl",
  bare,
  showClose = true,
  closeButtonSize = "sm",
  closeButtonClassName,
  closeIconClassName,
  headerClassName,
  ariaLabel,
  className,
  children,
}) => {
  const panelRef = useRef<HTMLDivElement>(null);
  const mounted = useMounted();
  const isMobileViewport = useMobileViewport();
  const titleId = React.useId();
  const exitMs = side === "center" && isMobileViewport ? MOBILE_MODAL_EXIT_MS : EXIT_MS;
  const { present, state } = useOverlayPresence(open, exitMs);
  const closing = state === "closing";

  /* Hold the scroll lock through the exit animation: releasing it at the start
     would widen the page behind a panel that is still on screen. */
  useScrollLock(present);
  useEscape(open, onClose);
  useFocusTrap(panelRef, open);

  if (!mounted || !present) return null;

  return createPortal(
    <div
      className={cn(
        "fixed inset-0 z-[80] flex",
        side === "right" && "justify-end",
        side === "left" && "justify-start",
        side === "center" && "items-end justify-center sm:items-center sm:p-6",
        /* A closing overlay must not swallow clicks aimed at the page behind it. */
        closing && "pointer-events-none",
      )}
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        onWheel={(e) => e.preventDefault()}
        className={cn(
          "absolute inset-0 bg-foreground/30 overscroll-contain will-change-opacity",
          closing ? "animate-fade-out" : "animate-fade",
        )}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title ? undefined : ariaLabel}
        aria-labelledby={title ? titleId : undefined}
        tabIndex={-1}
        className={cn(
          "relative flex w-full flex-col overflow-hidden overscroll-contain border-border bg-card text-card-foreground shadow-float outline-none will-change-transform",
          side === "right" &&
          cn("h-full border-l sm:w-full", width, closing ? "" : "animate-sheet-in"),
          side === "left" &&
          cn(
            "h-full w-64 max-w-[calc(100vw-2rem)] border-r",
            closing ? "" : "animate-sheet-in-left",
          ),
          side === "center" &&
          cn(
            "max-h-[92dvh] rounded-t-xl border sm:max-h-[85dvh] sm:rounded-xl",
            centerWidth,
            closing ? "animate-modal-out" : "animate-modal-in",
          ),
          className,
        )}
      >
        {title ? (
          <header className={cn("flex shrink-0 items-start gap-3 border-b border-border px-5 pb-4 pt-5", headerClassName)}>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <h2 id={titleId} className="type-title m-0 truncate text-lg">
                {title}
              </h2>
              {description ? (
                <p className="m-0 text-[0.8125rem] leading-5 text-muted-foreground">{description}</p>
              ) : null}
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {headerActions}
              {showClose ? (
                <IconButton label="Close" size={closeButtonSize} className={closeButtonClassName} onClick={onClose}>
                  <X className={closeIconClassName} />
                </IconButton>
              ) : null}
            </div>
          </header>
        ) : null}

        {bare ? (
          <div className="flex min-h-0 flex-1 flex-col">{children}</div>
        ) : (
          <div className="scrollbar-quiet min-h-0 flex-1 overflow-y-auto">{children}</div>
        )}

        {footer ? (
          <footer className="flex shrink-0 flex-col-reverse gap-2 border-t border-border bg-surface px-5 py-4 sm:flex-row sm:justify-end">
            {footer}
          </footer>
        ) : null}
      </div>
    </div>,
    document.body,
  );
};
