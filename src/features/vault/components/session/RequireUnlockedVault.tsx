"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CloudOff } from "lucide-react";

import { BrandLockup } from "@/shared/ui/brand/BrandLockup";
import { Button } from "@/shared/ui/button/Button";
import { getUserFacingErrorMessage } from "@/shared/errors/user-facing-error";
import { useAuthStore } from "@/features/auth/api/auth";
import { useVaultStore } from "@/features/vault/api/vault";

import { useTranslation } from "@/shared/i18n";

/** Prevents dashboard UI from rendering until the session and browser lock state agree. */
export function RequireUnlockedVault({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const isInitialized = useAuthStore((state) => state.isInitialized);
  const status = useAuthStore((state) => state.status);
  const syncStatus = useVaultStore((state) => state.syncStatus);
  const syncError = useVaultStore((state) => state.syncError);
  const retrySync = useVaultStore((state) => state.retrySync);
  const { isIndonesian } = useTranslation();

  const unlocked = isInitialized && status === "unlocked";

  /*
   * Latches once the vault has decrypted successfully, and resets when the
   * session leaves the unlocked state.
   *
   * The store reports "loading" for background re-syncs too — and those fire on
   * every window focus. Treating one as a cold start tore the whole dashboard
   * down and rebuilt it, discarding scroll position, any open overlay, and the
   * item list; that teardown is what made changing filters look like the content
   * jumped. After the first successful load, a re-sync is surfaced by the
   * toolbar's sync indicator instead of a full-screen splash.
   *
   * Both updates happen during render rather than in an effect, so no frame is
   * ever painted from a stale value.
   */
  const [decryptedOnce, setDecryptedOnce] = useState(false);
  const [wasUnlocked, setWasUnlocked] = useState(unlocked);

  if (wasUnlocked !== unlocked) {
    setWasUnlocked(unlocked);
    if (!unlocked) setDecryptedOnce(false);
  }
  if (unlocked && syncStatus === "ready" && !decryptedOnce) {
    setDecryptedOnce(true);
  }

  const ready = unlocked && (syncStatus === "ready" || decryptedOnce);

  useEffect(() => {
    if (!isInitialized) return;
    if (status === "unauthenticated") router.replace("/login");
    if (status === "mfa_required") router.replace("/2fa");
    if (status === "locked") router.replace("/lock");
  }, [isInitialized, router, status]);

  if (syncStatus === "error") {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-background px-6 py-16 text-center">
        <span
          aria-hidden="true"
          className="flex h-11 w-11 items-center justify-center rounded-lg border border-warning/25 bg-warning/10 text-warning"
        >
          <CloudOff className="h-5 w-5" />
        </span>
        <div className="flex max-w-sm flex-col gap-1.5">
          <h1 className="type-title m-0 text-[0.9375rem]">
            {isIndonesian ? "Data brankas tidak dapat dimuat" : "Vault data could not be loaded"}
          </h1>
          <p className="m-0 text-pretty text-[0.8125rem] leading-6 text-muted-foreground">
            {getUserFacingErrorMessage(
              syncError ? new Error(syncError) : null,
              isIndonesian
                ? "Gagal memuat brankas Anda. Periksa koneksi internet Anda dan coba lagi."
                : "We could not load your vault. Check your connection and try again.",
            )}
          </p>
        </div>
        <Button variant="primary" onClick={() => void retrySync().catch(() => undefined)}>
          {isIndonesian ? "Coba lagi" : "Try again"}
        </Button>
      </main>
    );
  }

  if (!ready) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-8 bg-background px-6 py-16">
        <BrandLockup size="md" />
        <div role="status" className="flex flex-col items-center gap-3 text-muted-foreground">
          <span aria-hidden="true" className="flex gap-1.5">
            {[0, 1, 2].map((index) => (
              <span
                key={index}
                className="h-1.5 w-1.5 animate-pulse rounded-full bg-muted-foreground/50"
                style={{ animationDelay: `${index * 140}ms` }}
              />
            ))}
          </span>
          <span className="text-[0.8125rem]">
            {status === "locked"
              ? (isIndonesian ? "Mengamankan brankas Anda..." : "Securing your vault...")
              : (isIndonesian ? "Mendekripsi brankas Anda..." : "Decrypting your vault")}
          </span>
        </div>
      </main>
    );
  }

  return <>{children}</>;
}
