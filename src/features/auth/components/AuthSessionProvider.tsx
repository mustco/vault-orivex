"use client";

import { useEffect, useRef } from "react";

import { useAuthStore } from "@/features/auth/api/auth";
import { useSettingsStore } from "@/shared/preferences/user-preferences-store";
import { subscribeSensitivePageLifecycle } from "@/shared/security/sensitive-page-lifecycle";

/** Starts the browser-only Supabase session observer and enforces vault timeout policies. */
export function AuthSessionProvider({ children }: { children: React.ReactNode }) {
  const initialize = useAuthStore((state) => state.initialize);
  const status = useAuthStore((state) => state.status);
  const touchActivity = useAuthStore((state) => state.touchActivity);
  const lock = useAuthStore((state) => state.lock);
  const logout = useAuthStore((state) => state.logout);

  const vaultTimeout = useSettingsStore((state) => state.preferences.vaultTimeout);
  const vaultTimeoutAction = useSettingsStore((state) => state.preferences.vaultTimeoutAction);

  const lastTouchRef = useRef<number>(0);

  useEffect(() => {
    void initialize();
  }, [initialize]);

  useEffect(() => {
    // Lock before BFCache snapshots and on their restoration, so a restored
    // page never renders a previously decrypted vault without unlocking again.
    return subscribeSensitivePageLifecycle(window, () => {
      void lock();
    });
  }, [lock]);

  // Track user activity and enforce vault inactivity timeouts
  useEffect(() => {
    if (status !== "unlocked") return;

    const performTimeoutAction = () => {
      if (vaultTimeoutAction === "logOut") {
        void logout();
      } else {
        void lock();
      }
    };

    // Throttle user activity touches to at most once every 5 seconds
    const handleUserActivity = () => {
      const now = Date.now();
      if (now - lastTouchRef.current >= 5000) {
        lastTouchRef.current = now;
        touchActivity();
      }
    };

    // Check inactivity every 5 seconds
    const interval = setInterval(() => {
      if (vaultTimeout <= 0) return;
      const currentLastActive = useAuthStore.getState().lastActive;
      if (!currentLastActive) return;

      const elapsedMs = Date.now() - currentLastActive;
      const timeoutMs = vaultTimeout * 60 * 1000;
      if (elapsedMs >= timeoutMs) {
        performTimeoutAction();
      }
    }, 5000);

    // Handle tab visibility changes (e.g. system sleep wake-up or "Immediately" timeout setting)
    const handleVisibilityChange = () => {
      if (document.hidden) {
        if (vaultTimeout === 0) {
          performTimeoutAction();
        }
      } else {
        // Tab just became visible: check if timeout elapsed during sleep or background
        if (vaultTimeout > 0) {
          const currentLastActive = useAuthStore.getState().lastActive;
          if (currentLastActive && Date.now() - currentLastActive >= vaultTimeout * 60 * 1000) {
            performTimeoutAction();
          }
        }
      }
    };

    const activityEvents: (keyof WindowEventMap)[] = ["pointerdown", "keydown", "wheel", "touchstart"];
    for (const eventName of activityEvents) {
      window.addEventListener(eventName, handleUserActivity, { passive: true });
    }
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      clearInterval(interval);
      for (const eventName of activityEvents) {
        window.removeEventListener(eventName, handleUserActivity);
      }
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [status, vaultTimeout, vaultTimeoutAction, touchActivity, lock, logout]);

  return <>{children}</>;
}
