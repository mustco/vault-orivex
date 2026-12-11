"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useState,
  useSyncExternalStore,
  type RefObject,
} from "react";

/*
 * `useLayoutEffect` warns when it runs during SSR. Overlays are portalled and
 * only ever mount on the client, but the module is still imported on the server,
 * so alias to the plain effect there.
 */
const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Keep the visible mobile sheet exit aligned with its CSS animation. */
export const MOBILE_MODAL_EXIT_MS = 200;

const MOBILE_VIEWPORT_QUERY = "(max-width: 639px)";
const getServerNull = () => null;

/** Resolves after hydration so responsive branches can avoid keeping CSS-hidden trees mounted. */
export function useViewportMediaQuery(query: string): boolean | null {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const mediaQuery = window.matchMedia(query);
      mediaQuery.addEventListener("change", onChange);
      return () => mediaQuery.removeEventListener("change", onChange);
    },
    [query],
  );
  const getSnapshot = useCallback(() => window.matchMedia(query).matches, [query]);

  return useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerNull,
  );
}

/** True below Tailwind's `sm` breakpoint, with a server-safe initial value. */
export function useMobileViewport(): boolean {
  return useViewportMediaQuery(MOBILE_VIEWPORT_QUERY) ?? false;
}

/** Prevents background touch scroll while an overlay is open. Ref-counted for nested layers. */
let lockCount = 0;

export function useScrollLock(active: boolean) {
  useIsomorphicLayoutEffect(() => {
    if (!active) return;
    lockCount += 1;

    const preventBackgroundTouch = (event: TouchEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target?.closest?.('[role="dialog"]')) {
        event.preventDefault();
      }
    };

    if (lockCount === 1) {
      document.addEventListener("touchmove", preventBackgroundTouch, { passive: false });
    }

    return () => {
      lockCount -= 1;
      if (lockCount === 0) {
        document.removeEventListener("touchmove", preventBackgroundTouch);
      }
    };
  }, [active]);
}

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

/**
 * Traps Tab focus inside `ref`, moves initial focus in, and restores focus to
 * the previously active element on close.
 *
 * Initial focus goes to `[data-autofocus]` if the panel names one, and otherwise
 * to the panel itself rather than its first focusable child. Focusing a child
 * fired that control's focus affordances on open — the close/favorite buttons
 * carry tooltips, so every modal used to flash a tooltip nobody asked for.
 */
export function useFocusTrap(ref: RefObject<HTMLElement | null>, active: boolean) {
  useEffect(() => {
    if (!active) return;
    const container = ref.current;
    if (!container) return;

    const previous = document.activeElement as HTMLElement | null;

    const focusFirst = () => {
      const explicit = container.querySelector<HTMLElement>("[data-autofocus]");
      (explicit ?? container).focus({ preventScroll: true });
    };

    const frame = requestAnimationFrame(focusFirst);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const nodes = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (node) => node.offsetParent !== null || node === document.activeElement,
      );
      if (nodes.length === 0) {
        event.preventDefault();
        return;
      }
      const first = nodes[0];
      const last = nodes[nodes.length - 1];

      /* Tabbing off the panel itself should enter the content, not leave it. */
      if (document.activeElement === container) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
        return;
      }
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    container.ownerDocument.addEventListener("keydown", onKeyDown);

    return () => {
      cancelAnimationFrame(frame);
      container.ownerDocument.removeEventListener("keydown", onKeyDown);
      previous?.focus?.({ preventScroll: true });
    };
  }, [active, ref]);
}

/** Calls `onClose` when Escape is pressed. */
export function useEscape(active: boolean, onClose: () => void) {
  useEffect(() => {
    if (!active) return;
    const handler = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose();
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [active, onClose]);
}

/** True once mounted on the client — used to gate portals. */
const neverChanges = () => () => { };

export function useMounted(): boolean {
  return useSyncExternalStore(
    neverChanges,
    () => true,
    () => false,
  );
}

export type OverlayPresence = "open" | "closing";

/**
 * Keeps an overlay mounted for the length of its exit animation.
 *
 * `present` is true while anything should render; `state` tells the panel which
 * animation to run. Unmounting straight away made every overlay vanish
 * instantly, which is what made closing feel abrupt next to opening.
 */
export function useOverlayPresence(
  open: boolean,
  durationMs = 200,
): { present: boolean; state: OverlayPresence } {
  const [rendered, setRendered] = useState(open);

  /* Adjusted during render, not in an effect, so a freshly opened overlay never
     paints a frame in its closing state. */
  if (open && !rendered) setRendered(true);
  if (!open && rendered && durationMs <= 0) setRendered(false);

  const closing = !open && rendered;

  useEffect(() => {
    if (!closing || durationMs <= 0) return;
    const timer = window.setTimeout(() => setRendered(false), durationMs);
    return () => window.clearTimeout(timer);
  }, [closing, durationMs]);

  if (durationMs <= 0) {
    return { present: open, state: "open" };
  }

  return { present: open || rendered, state: closing ? "closing" : "open" };
}


/**
 * Remembers the value an overlay was last opened with, so its content survives
 * the exit animation after the store has already cleared the active record.
 *
 * Pass a referentially stable `value` — a store object, or one memoised by the
 * caller. Updating during render rather than in an effect keeps the retained
 * value from ever being one frame behind.
 */
export function useRetainedValue<T>(value: T, active: boolean, preserveWhenInactive = true): T {
  const [retained, setRetained] = useState(value);

  if (active && retained !== value) setRetained(value);

  // Security-sensitive overlays do not animate retained plaintext out. Clear
  // the internal reference as soon as their owning store closes them.
  if (!active && !preserveWhenInactive && retained !== value) setRetained(value);

  return active || !preserveWhenInactive ? value : retained;
}



