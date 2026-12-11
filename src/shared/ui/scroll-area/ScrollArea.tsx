"use client";

import React from "react";

import { cn } from "@/shared/styles/cn";

export interface ScrollAreaProps {
  children: React.ReactNode;
  /** Applied to the scrolling viewport. */
  className?: string;
  /** Applied to the positioning wrapper. */
  wrapperClassName?: string;
}

/**
 * Scroll container whose scrollbar never consumes layout width.
 *
 * The native scrollbar is hidden and a thin thumb is painted as an overlay in
 * the right edge instead, so rows keep an identical width whether the list
 * scrolls or not — which is what keeps trailing counts aligned across groups.
 * The thumb is 4px wide and sits inside a row's existing right padding, so it
 * never covers content.
 */
export const ScrollArea: React.FC<ScrollAreaProps> = ({
  children,
  className,
  wrapperClassName,
}) => {
  const viewportRef = React.useRef<HTMLDivElement>(null);
  const [thumb, setThumb] = React.useState<{ top: number; height: number } | null>(null);

  React.useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    let frame = 0;
    const measure = () => {
      const { scrollHeight, clientHeight, scrollTop } = viewport;

      // Nothing to scroll: drop the thumb entirely.
      if (scrollHeight - clientHeight <= 1) {
        setThumb(null);
        return;
      }

      const height = Math.max(28, (clientHeight / scrollHeight) * clientHeight);
      const travel = clientHeight - height;
      const progress = scrollTop / (scrollHeight - clientHeight);
      setThumb({ top: travel * Math.min(1, Math.max(0, progress)), height });
    };

    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };

    schedule();
    viewport.addEventListener("scroll", schedule, { passive: true });

    /*
     * Observing both the viewport and its content covers every case that can
     * change the thumb: window resizes, and folders being added or removed.
     * React keeps the same content node across renders, so one subscription is
     * enough — no need to re-run this effect on every render.
     */
    const observer = new ResizeObserver(schedule);
    observer.observe(viewport);
    if (viewport.firstElementChild) observer.observe(viewport.firstElementChild);

    return () => {
      cancelAnimationFrame(frame);
      viewport.removeEventListener("scroll", schedule);
      observer.disconnect();
    };
  }, []);

  return (
    <div className={cn("relative flex min-h-0 flex-1 flex-col", wrapperClassName)}>
      <div
        ref={viewportRef}
        className={cn(
          "scrollbar-overlay min-h-0 flex-1 overflow-y-auto overflow-x-hidden",
          className,
        )}
      >
        {children}
      </div>
      {thumb ? (
        <span
          aria-hidden="true"
          style={{ top: thumb.top, height: thumb.height }}
          className="pointer-events-none absolute right-0 w-1 rounded-full bg-border"
        />
      ) : null}
    </div>
  );
};
