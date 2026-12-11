"use client";

import React, { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { cn } from "@/shared/styles/cn";
import { useMounted } from "@/shared/ui/overlay";

type Side = "top" | "bottom" | "left" | "right";

export interface TooltipProps {
  label: React.ReactNode;
  side?: Side;
  children: React.ReactNode;
  className?: string;
}

/**
 * Minimal hover/focus tooltip. Interactive triggers must still carry their own
 * accessible name (`aria-label`), so the bubble itself is decorative.
 */
export function Tooltip({ label, side = "top", children, className }: TooltipProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLSpanElement>(null);
  const tooltipRef = useRef<HTMLSpanElement>(null);
  const [position, setPosition] = useState<React.CSSProperties | null>(null);
  const mounted = useMounted();

  /* Tooltips need the same escape hatch as menus when their trigger scrolls. */
  useLayoutEffect(() => {
    if (!open) return;

    const updatePosition = () => {
      const triggerRect = rootRef.current?.getBoundingClientRect();
      const tooltipRect = tooltipRef.current?.getBoundingClientRect();
      if (!triggerRect || !tooltipRect) return;

      const verticalCenter = triggerRect.top + triggerRect.height / 2 - tooltipRect.height / 2;
      const horizontalCenter = triggerRect.left + triggerRect.width / 2 - tooltipRect.width / 2;
      const coordinates: Record<Side, { top: number; left: number }> = {
        top: { top: triggerRect.top - tooltipRect.height - 8, left: horizontalCenter },
        bottom: { top: triggerRect.bottom + 8, left: horizontalCenter },
        left: { top: verticalCenter, left: triggerRect.left - tooltipRect.width - 8 },
        right: { top: verticalCenter, left: triggerRect.right + 8 },
      };
      const next = coordinates[side];
      setPosition({
        top: Math.max(8, Math.min(next.top, window.innerHeight - tooltipRect.height - 8)),
        left: Math.max(8, Math.min(next.left, window.innerWidth - tooltipRect.width - 8)),
      });
    };

    const frame = requestAnimationFrame(updatePosition);
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open, side]);

  const show = () => {
    // Clear the previous placement so the bubble stays hidden until re-measured.
    setPosition(null);
    setOpen(true);
  };
  const hide = () => setOpen(false);

  /*
   * Only keyboard focus opens the tooltip. A programmatic `focus()` — the one an
   * overlay performs when it traps focus — also fires this handler, which used to
   * pop a tooltip open next to the first control of every modal.
   */
  const showOnKeyboardFocus = (event: React.FocusEvent<HTMLSpanElement>) => {
    const target = event.target as HTMLElement | null;
    try {
      if (!target?.matches(":focus-visible")) return;
    } catch {
      // Very old engines lack :focus-visible; opening is the safer fallback.
    }
    show();
  };

  return (
    <span
      ref={rootRef}
      className={cn("relative inline-flex", className)}
      onPointerEnter={show}
      onPointerLeave={hide}
      onFocus={showOnKeyboardFocus}
      onBlur={hide}
      onKeyDown={(event) => {
        if (event.key === "Escape") hide();
      }}
    >
      {children}
      {open && mounted
        ? createPortal(
            <span
              ref={tooltipRef}
              role="tooltip"
              aria-hidden="true"
              className={cn(
                "animate-pop pointer-events-none fixed z-[100] whitespace-nowrap rounded-md border border-border bg-popover px-2 py-1 text-xs font-medium text-popover-foreground shadow-lifted",
                !position && "invisible",
              )}
              style={position ?? undefined}
            >
              {label}
            </span>,
            document.body,
          )
        : null}
    </span>
  );
}
