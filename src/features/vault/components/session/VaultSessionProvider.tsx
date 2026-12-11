"use client";

import { useEffect } from "react";

import { useAuthStore } from "@/features/auth/api/auth";
import { useVaultStore } from "@/features/vault/api/vault";

/** Loads ciphertext only after browser unlock, and treats focus as a sync invalidation hint. */
export function VaultSessionProvider({ children }: { children: React.ReactNode }) {
  const status = useAuthStore((state) => state.status);
  const userId = useAuthStore((state) => state.user?.id);
  const vaultKey = useAuthStore((state) => state.vaultKey);
  const bootstrapVault = useVaultStore((state) => state.bootstrapVault);
  const syncVault = useVaultStore((state) => state.syncVault);
  const syncStatus = useVaultStore((state) => state.syncStatus);

  useEffect(() => {
    if (status !== "unlocked" || !userId || !vaultKey) return;

    let active = true;
    void bootstrapVault(userId, vaultKey).catch(() => {
      // The vault store exposes a generic error state without logging data or ciphertext.
      if (!active) return;
    });

    return () => {
      active = false;
    };
  }, [bootstrapVault, status, userId, vaultKey]);

  useEffect(() => {
    if (status !== "unlocked" || syncStatus !== "ready") return;

    const synchronizeWhenVisible = () => {
      if (document.visibilityState === "visible") void syncVault().catch(() => undefined);
    };

    window.addEventListener("focus", synchronizeWhenVisible);
    document.addEventListener("visibilitychange", synchronizeWhenVisible);
    return () => {
      window.removeEventListener("focus", synchronizeWhenVisible);
      document.removeEventListener("visibilitychange", synchronizeWhenVisible);
    };
  }, [status, syncStatus, syncVault]);

  return <>{children}</>;
}
