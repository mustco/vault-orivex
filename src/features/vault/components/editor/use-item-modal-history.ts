"use client";

import { useCallback, useEffect, useRef } from "react";

const HISTORY_KEY = "__orivexItemModal";
const CLOSE_FALLBACK_MS = 300;

type HistoryState = Record<string, unknown>;
type CloseInterceptor = () => void;
type ModalStage = "view" | "edit";
type HistoryMarker = { token: string; stage: ModalStage };

function currentHistoryState(): HistoryState {
  const state = window.history.state;
  return state && typeof state === "object" && !Array.isArray(state) ? state : {};
}

function readMarker(): HistoryMarker | null {
  const marker = currentHistoryState()[HISTORY_KEY];
  if (!marker || typeof marker !== "object" || Array.isArray(marker)) return null;

  const { token, stage } = marker as Partial<HistoryMarker>;
  return typeof token === "string" && (stage === "view" || stage === "edit") ? { token, stage } : null;
}

function hasMarker(token: string): boolean {
  return readMarker()?.token === token;
}

function removeMarker(token: string): void {
  const state = currentHistoryState();
  if (readMarker()?.token !== token) return;

  const nextState = { ...state };
  delete nextState[HISTORY_KEY];
  window.history.replaceState(nextState, "", window.location.href);
}

/**
 * Makes the global item overlay act like a browser layer without placing item
 * details in the address bar or browser storage.
 */
export function useItemModalHistory({
  open,
  pathname,
  closeItemModal,
}: {
  open: boolean;
  pathname: string;
  closeItemModal: () => void;
}) {
  const openRef = useRef(open);
  const wasOpenRef = useRef(false);
  const openedPathRef = useRef<string | null>(null);
  const tokenRef = useRef<string | null>(null);
  const ownsMarkerRef = useRef(false);
  const browserBackStageRef = useRef<ModalStage | null>(null);
  const programmaticCloseRef = useRef(false);
  const programmaticReturnRef = useRef(false);
  const closeInterceptorRef = useRef<CloseInterceptor | null>(null);
  const fallbackTimerRef = useRef<number | null>(null);

  useEffect(() => {
    openRef.current = open;
  }, [open]);

  const clearFallback = useCallback(() => {
    if (fallbackTimerRef.current !== null) {
      window.clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
  }, []);

  const finishClose = useCallback(() => {
    clearFallback();
    const token = tokenRef.current;
    if (token) removeMarker(token);

    openRef.current = false;
    ownsMarkerRef.current = false;
    browserBackStageRef.current = null;
    programmaticCloseRef.current = false;
    programmaticReturnRef.current = false;
    tokenRef.current = null;
    closeItemModal();
  }, [clearFallback, closeItemModal]);

  const requestClose = useCallback(() => {
    if (!openRef.current) return;

    const token = tokenRef.current;
    if (!token || !ownsMarkerRef.current || !hasMarker(token)) {
      finishClose();
      return;
    }

    programmaticCloseRef.current = true;
    window.history.back();

    // A browser should always dispatch popstate for history.back(). The fallback
    // prevents an inaccessible stuck dialog if an embedded browser does not.
    fallbackTimerRef.current = window.setTimeout(() => {
      if (programmaticCloseRef.current) finishClose();
    }, CLOSE_FALLBACK_MS);
  }, [finishClose]);

  const closeImmediately = useCallback(() => {
    if (!openRef.current) return;
    finishClose();
  }, [finishClose]);

  const registerCloseInterceptor = useCallback((interceptor: CloseInterceptor) => {
    closeInterceptorRef.current = interceptor;
    return () => {
      if (closeInterceptorRef.current === interceptor) {
        closeInterceptorRef.current = null;
      }
    };
  }, []);

  const pushEditLayer = useCallback(() => {
    const token = tokenRef.current;
    if (!openRef.current || !token || !hasMarker(token)) return;

    window.history.pushState(
      { ...currentHistoryState(), [HISTORY_KEY]: { token, stage: "edit" } },
      "",
      window.location.href,
    );
    ownsMarkerRef.current = true;
  }, []);

  const returnToPreview = useCallback(() => {
    if (!openRef.current) return;

    // Hardware Back has already travelled from the edit entry to preview.
    if (browserBackStageRef.current === "view") {
      browserBackStageRef.current = null;
      return;
    }

    const token = tokenRef.current;
    if (!token || !hasMarker(token)) return;

    programmaticReturnRef.current = true;
    window.history.back();
  }, []);

  const restoreAfterCancelledBack = useCallback(() => {
    if (!openRef.current || browserBackStageRef.current !== "view") return;

    const token = tokenRef.current ?? `item-modal-${crypto.randomUUID()}`;
    tokenRef.current = token;
    window.history.pushState(
      { ...currentHistoryState(), [HISTORY_KEY]: { token, stage: "edit" } },
      "",
      window.location.href,
    );
    ownsMarkerRef.current = true;
    browserBackStageRef.current = null;
  }, []);

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      const token = `item-modal-${crypto.randomUUID()}`;
      tokenRef.current = token;
      openedPathRef.current = pathname;
      ownsMarkerRef.current = true;
      browserBackStageRef.current = null;
      programmaticCloseRef.current = false;
      programmaticReturnRef.current = false;
      window.history.pushState(
        { ...currentHistoryState(), [HISTORY_KEY]: { token, stage: "view" } },
        "",
        window.location.href,
      );
    }

    if (!open && wasOpenRef.current) {
      clearFallback();
      const token = tokenRef.current;
      if (token) removeMarker(token);
      openedPathRef.current = null;
      ownsMarkerRef.current = false;
      browserBackStageRef.current = null;
      programmaticCloseRef.current = false;
      programmaticReturnRef.current = false;
      tokenRef.current = null;
      closeInterceptorRef.current = null;
    }

    wasOpenRef.current = open;
  }, [clearFallback, open, pathname]);

  useEffect(() => {
    if (open && openedPathRef.current && pathname !== openedPathRef.current) {
      closeImmediately();
    }
  }, [closeImmediately, open, pathname]);

  useEffect(() => {
    const onPopState = () => {
      if (!openRef.current) return;

      clearFallback();
      const token = tokenRef.current;
      const marker = readMarker();
      ownsMarkerRef.current = Boolean(token && marker?.token === token);

      if (programmaticReturnRef.current) {
        programmaticReturnRef.current = false;
        return;
      }

      if (programmaticCloseRef.current) {
        finishClose();
        return;
      }

      // Moving from edit to preview lands on the existing view entry. Let the
      // editor decide whether it can close or first needs a discard prompt.
      if (token && marker?.token === token && marker.stage === "view") {
        browserBackStageRef.current = "view";
        const interceptor = closeInterceptorRef.current;
        if (interceptor) interceptor();
        return;
      }

      finishClose();
    };

    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [clearFallback, finishClose]);

  useEffect(
    () => () => {
      clearFallback();
    },
    [clearFallback],
  );

  return {
    closeImmediately,
    pushEditLayer,
    registerCloseInterceptor,
    requestClose,
    returnToPreview,
    restoreAfterCancelledBack,
  };
}
