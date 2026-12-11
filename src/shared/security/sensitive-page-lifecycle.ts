export type SensitivePageLifecycleTarget = {
  addEventListener: (type: "pagehide" | "pageshow", listener: (event: PageTransitionEvent) => void) => void;
  removeEventListener: (type: "pagehide" | "pageshow", listener: (event: PageTransitionEvent) => void) => void;
};

/**
 * Clears secrets before a document enters the back-forward cache and again if
 * that cached document is restored. The caller performs the corresponding lock.
 */
export function subscribeSensitivePageLifecycle(
  target: SensitivePageLifecycleTarget,
  onSensitiveLifecycleEvent: () => void,
): () => void {
  const handlePageHide = () => onSensitiveLifecycleEvent();
  const handlePageShow = (event: PageTransitionEvent) => {
    if (event.persisted) onSensitiveLifecycleEvent();
  };

  target.addEventListener("pagehide", handlePageHide);
  target.addEventListener("pageshow", handlePageShow);
  return () => {
    target.removeEventListener("pagehide", handlePageHide);
    target.removeEventListener("pageshow", handlePageShow);
  };
}
