"use client";

import { useCallback, useEffect, useState } from "react";

import { PageBody, PageHeader, Panel } from "@/shared/ui/page/PageFrame";
import { Badge } from "@/shared/ui/badge/Badge";
import { Button } from "@/shared/ui/button/Button";
import { Callout } from "@/shared/ui/callout/Callout";
import { TextInput } from "@/shared/ui/input/TextInput";
import { Select } from "@/shared/ui/select/Select";
import { ConfirmationDialog } from "@/shared/ui/modal/ConfirmationDialog";
import { toast } from "@/shared/ui/toast/Toast";
import { createSupabaseBrowserClient } from "@/infrastructure/supabase/client";
import { getUserFacingErrorMessage } from "@/shared/errors/user-facing-error";
import {
  beginTotpEnrollment,
  discardIncompleteAuthenticatorFactors,
  listAuthenticatorFactors,
  listIncompleteAuthenticatorFactors,
  normalizeTotpCode,
  unenrollTotpFactor,
  verifyTotpFactor,
  type AuthenticatorFactor,
  type IncompleteAuthenticatorFactor,
  type PendingTotpEnrollment,
} from "@/features/auth/api/auth";
import { useAuthStore } from "@/features/auth/api/auth";
import { useSettingsStore } from "@/shared/preferences/user-preferences-store";
import { useSensitiveMemoryClearer } from "@/shared/security/use-sensitive-memory-clearer";

import { useTranslation } from "@/shared/i18n";

export function SecuritySettings() {
  const { preferences, setVaultTimeout, setVaultTimeoutAction } = useSettingsStore();
  const refreshMfaAssurance = useAuthStore((state) => state.refreshMfaAssurance);
  const [factors, setFactors] = useState<AuthenticatorFactor[]>([]);
  const [incompleteFactors, setIncompleteFactors] = useState<IncompleteAuthenticatorFactor[]>([]);
  const [pendingEnrollment, setPendingEnrollment] = useState<PendingTotpEnrollment | null>(null);
  const [verificationCode, setVerificationCode] = useState("");
  const [isLoadingFactors, setIsLoadingFactors] = useState(true);
  const [isWorking, setIsWorking] = useState(false);
  const [factorToRemove, setFactorToRemove] = useState<AuthenticatorFactor | null>(null);
  const { t, isIndonesian } = useTranslation();

  useSensitiveMemoryClearer(
    useCallback(() => {
      setPendingEnrollment(null);
      setVerificationCode("");
      setFactorToRemove(null);
      setIsWorking(false);
    }, []),
  );

  const timeoutOptions = [
    { value: "0", label: isIndonesian ? "Segera" : "Immediately" },
    { value: "1", label: isIndonesian ? "1 menit" : "1 minute" },
    { value: "5", label: isIndonesian ? "5 menit" : "5 minutes" },
    { value: "15", label: isIndonesian ? "15 menit (bawaan)" : "15 minutes (default)" },
    { value: "30", label: isIndonesian ? "30 menit" : "30 minutes" },
    { value: "60", label: isIndonesian ? "1 jam" : "1 hour" },
    { value: "240", label: isIndonesian ? "4 jam" : "4 hours" },
    { value: "-1", label: isIndonesian ? "Saat browser dimulai ulang" : "On browser restart" },
    { value: "-2", label: isIndonesian ? "Jangan pernah" : "Never" },
  ];

  const timeoutActionOptions = [
    {
      value: "lock",
      label: isIndonesian ? "Kunci" : "Lock",
    },
    {
      value: "logOut",
      label: isIndonesian ? "Keluar" : "Log out",
    },
  ];

  const loadFactors = async () => {
    const supabase = createSupabaseBrowserClient();
    const [availableFactors, incompleteSetup] = await Promise.all([
      listAuthenticatorFactors(supabase),
      listIncompleteAuthenticatorFactors(supabase),
    ]);
    setFactors(availableFactors);
    setIncompleteFactors(incompleteSetup);
  };

  // This fetch subscribes component state to the remote Auth factor list after initial render.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    void loadFactors()
      .catch((error) =>
        toast.error(
          getUserFacingErrorMessage(
            error,
            isIndonesian ? "Gagal memuat metode autentikator kamu. Coba lagi." : "We could not load your authenticator methods. Try again.",
          ),
        ),
      )
      .finally(() => setIsLoadingFactors(false));
  }, [isIndonesian]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const handleBeginEnrollment = async () => {
    setIsWorking(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const discardedCount = await discardIncompleteAuthenticatorFactors(supabase);
      const enrollment = await beginTotpEnrollment(supabase);
      setPendingEnrollment(enrollment);
      setIncompleteFactors([]);
      setVerificationCode("");
      toast.info(
        discardedCount > 0
          ? (isIndonesian
              ? "Penyiapan yang belum selesai telah dibuang. Tambahkan kunci baru ini ke aplikasi autentikator kamu."
              : "An incomplete setup was discarded. Add this new key to your authenticator app.")
          : (isIndonesian
              ? "Tambahkan kunci penyiapan ke aplikasi autentikator kamu, lalu masukkan kode pertamanya."
              : "Add the setup key to your authenticator app, then enter its first code."),
      );
    } catch (error) {
      toast.error(
        getUserFacingErrorMessage(
          error,
          isIndonesian ? "Gagal memulai penyiapan autentikator. Coba lagi." : "We could not start authenticator setup. Try again.",
        ),
      );
    } finally {
      setIsWorking(false);
    }
  };

  const handleVerifyEnrollment = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!pendingEnrollment) return;

    setIsWorking(true);
    try {
      await verifyTotpFactor(
        createSupabaseBrowserClient(),
        pendingEnrollment.factorId,
        verificationCode,
      );
      // Supabase promotes this session to AAL2 before database access is granted.
      await refreshMfaAssurance();
      setPendingEnrollment(null);
      setVerificationCode("");
      await loadFactors();
      toast.success(
        isIndonesian
          ? "Aplikasi autentikator berhasil diaktifkan. Sesi akun di perangkat lain telah dikeluarkan."
          : "Authenticator app enabled. Other account sessions were signed out.",
      );
    } catch (error) {
      toast.error(
        getUserFacingErrorMessage(
          error,
          isIndonesian ? "Gagal memverifikasi kode tersebut. Periksa dan coba lagi." : "We could not verify that code. Check it and try again.",
        ),
      );
    } finally {
      setIsWorking(false);
    }
  };

  const handleRemoveFactor = async () => {
    if (!factorToRemove) return;

    setIsWorking(true);
    try {
      await unenrollTotpFactor(createSupabaseBrowserClient(), factorToRemove.id);
      await refreshMfaAssurance();
      await loadFactors();
      toast.success(isIndonesian ? "Faktor autentikator berhasil dihapus." : "Authenticator factor removed.");
      setFactorToRemove(null);
    } catch (error) {
      toast.error(
        getUserFacingErrorMessage(
          error,
          isIndonesian ? "Gagal menghapus metode autentikator ini. Coba lagi." : "We could not remove this authenticator method. Try again.",
        ),
      );
    } finally {
      setIsWorking(false);
    }
  };

  const handleCancelEnrollment = async () => {
    if (!pendingEnrollment) return;

    setIsWorking(true);
    try {
      // Supabase keeps unverified factors unless this explicit server-side cleanup succeeds.
      await unenrollTotpFactor(createSupabaseBrowserClient(), pendingEnrollment.factorId);
      setPendingEnrollment(null);
      setVerificationCode("");
      await loadFactors();
      toast.success(isIndonesian ? "Penyiapan autentikator yang belum selesai telah dibatalkan." : "Incomplete authenticator setup discarded.");
    } catch (error) {
      // Keep the current seed visible if cleanup failed, so the user can retry or verify it safely.
      toast.error(
        getUserFacingErrorMessage(
          error,
          isIndonesian ? "Gagal membatalkan penyiapan autentikator. Coba lagi." : "We could not cancel authenticator setup. Try again.",
        ),
      );
    } finally {
      setIsWorking(false);
    }
  };

  return (
    <PageBody width="narrow">
      <PageHeader
        eyebrow={isIndonesian ? "Pengaturan / Keamanan" : "Settings / security"}
        title={t.settings.security}
        description={isIndonesian ? "Kelola autentikasi akun dan durasi brankas tetap terbuka saat tidak aktif." : "Manage account authentication and how long an inactive vault remains unlocked."}
      />

      <Panel
        title="Master Password"
        description={
          isIndonesian
            ? "Kunci enkripsi zero-knowledge yang mengamankan seluruh data brankas secara lokal."
            : "Zero-knowledge encryption key securing all vault records locally."
        }
      />

      <Panel
        title={isIndonesian ? "Aplikasi autentikator (2FA)" : "Authenticator app"}
        description={isIndonesian ? "Diperlukan sebagai langkah kedua sebelum data brankas terenkripsi dibuka." : "Required as a second step before your encrypted vault data is released."}
        actions={
          <Badge tone={factors.length > 0 ? "primary" : "neutral"}>
            {factors.length > 0 ? (isIndonesian ? "Aktif" : "Enabled") : (isIndonesian ? "Belum diatur" : "Not configured")}
          </Badge>
        }
      >
        {pendingEnrollment ? (
          <form
            onSubmit={(event) => void handleVerifyEnrollment(event)}
            className="flex flex-col gap-4 rounded-lg border border-primary/25 bg-primary/5 p-4"
          >
            <div className="flex flex-col gap-1">
              <h3 className="type-title m-0 text-sm">{isIndonesian ? "Selesaikan penyiapan autentikator" : "Finish authenticator setup"}</h3>
              <p className="m-0 text-xs leading-5 text-muted-foreground">
                {isIndonesian
                  ? "Tambahkan kunci penyiapan sementara ini secara manual di aplikasi autentikator. Kunci ini hanya disimpan di memori halaman ini dan tidak pernah dikirim ke URL, localStorage, atau log aplikasi."
                  : "Add this temporary setup key manually in your authenticator app. It is held only in this page's memory; it is never placed in a URL, localStorage, analytics event, or application log."}
              </p>
            </div>
            <code className="type-secret select-all break-all rounded-md border border-input bg-elevated px-3 py-2.5 text-[0.8125rem] text-foreground">
              {pendingEnrollment.manualEntrySecret}
            </code>
            <TextInput
              label={isIndonesian ? "Masukkan 6 digit kode pertama" : "First six-digit code"}
              value={verificationCode}
              onChange={(event) => setVerificationCode(normalizeTotpCode(event.target.value))}
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="123456"
              mono
              required
              autoFocus
            />
            <div className="flex flex-wrap gap-2">
              <Button type="submit" variant="primary" loading={isWorking}>
                {isIndonesian ? "Verifikasi dan aktifkan" : "Verify and enable"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                disabled={isWorking}
                onClick={() => void handleCancelEnrollment()}
              >
                {isIndonesian ? "Batalkan penyiapan" : "Cancel setup"}
              </Button>
            </div>
          </form>
        ) : (
          <div className="flex flex-col gap-3">
            {factors.map((factor) => (
              <div
                key={factor.id}
                className="flex items-center justify-between gap-4 rounded-lg border border-border bg-surface px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="m-0 truncate text-sm font-medium">{factor.friendlyName}</p>
                  <p className="m-0 mt-0.5 text-xs text-muted-foreground">
                    {isIndonesian ? "Faktor autentikator terverifikasi" : "Verified authenticator factor"}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="danger-ghost"
                  size="sm"
                  disabled={isWorking}
                  onClick={() => setFactorToRemove(factor)}
                >
                  {isIndonesian ? "Hapus" : "Remove"}
                </Button>
              </div>
            ))}

            {incompleteFactors.length > 0 ? (
              <Callout type="warning" title={isIndonesian ? "Penyiapan belum selesai ditemukan" : "Incomplete setup found"}>
                {isIndonesian
                  ? "Memulai penyiapan lagi dengan aman akan membuang penyiapan yang belum diverifikasi dan membuat kunci baru."
                  : "Starting setup again safely discards only this app's unverified setup and creates a fresh key."}
              </Callout>
            ) : null}

            <div>
              <Button
                type="button"
                variant="outline"
                loading={isWorking || isLoadingFactors}
                onClick={() => void handleBeginEnrollment()}
              >
                {factors.length > 0
                  ? (isIndonesian ? "Tambah autentikator lain" : "Add another authenticator")
                  : (isIndonesian ? "Siapkan aplikasi autentikator" : "Set up authenticator app")}
              </Button>
            </div>
          </div>
        )}
      </Panel>

      <Panel title={t.settings.vaultTimeout} description={isIndonesian ? "Lindungi brankas secara otomatis saat tidak aktif." : "Automatically protect your vault when inactive."}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label={isIndonesian ? "Kunci setelah tidak aktif" : "Lock after inactivity"}
            value={String(preferences.vaultTimeout)}
            options={timeoutOptions}
            onChange={(event) => {
              setVaultTimeout(Number.parseInt(event.target.value, 10));
              toast.success(isIndonesian ? "Preferensi batas waktu brankas disimpan" : "Vault timeout preference saved");
            }}
          />
          <Select
            label={isIndonesian ? "Aksi batas waktu" : "Timeout action"}
            value={preferences.vaultTimeoutAction}
            options={timeoutActionOptions}
            onChange={(event) => {
              if (event.target.value === "lock" || event.target.value === "logOut") {
                setVaultTimeoutAction(event.target.value);
                toast.success(isIndonesian ? "Preferensi aksi batas waktu disimpan" : "Timeout action preference saved");
              }
            }}
          />
        </div>
      </Panel>

      <ConfirmationDialog
        isOpen={factorToRemove !== null}
        onClose={() => setFactorToRemove(null)}
        onConfirm={() => void handleRemoveFactor()}
        loading={isWorking}
        tone="danger"
        title={isIndonesian ? `Hapus ${factorToRemove?.friendlyName ?? "faktor ini"}?` : `Remove ${factorToRemove?.friendlyName ?? "this factor"}?`}
        body={
          isIndonesian
            ? "Faktor ini tidak akan lagi diminta saat masuk akun. Hapus hanya jika masih terdapat metode lain untuk menyelesaikan verifikasi dua langkah."
            : "You will no longer be prompted for this factor when signing in. Remove it only if you still have another way to complete two-step login."
        }
        confirmLabel={isIndonesian ? "Hapus faktor" : "Remove factor"}
        cancelLabel={t.common.cancel}
      />
    </PageBody>
  );
}
