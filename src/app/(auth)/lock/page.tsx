"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, LogOut, Unlock } from "lucide-react";

import { AnonLayout } from "@/app/(auth)/_components/anon/AnonLayout";
import { Button } from "@/shared/ui/button/Button";
import { PasswordInput } from "@/shared/ui/input/PasswordInput";
import { Checkbox } from "@/shared/ui/toggle/Checkbox";
import { toast } from "@/shared/ui/toast/Toast";
import { createSupabaseBrowserClient } from "@/infrastructure/supabase/client";
import type { Database } from "@/infrastructure/supabase/database.types";
import {
  createNewVaultCrypto,
  destroySecret,
  unlockVaultKey,
  type VaultProfileCrypto,
} from "@/features/vault/api/vault";
import { SupabaseVaultRepository } from "@/features/vault/data/vault-repository";
import { useAuthStore } from "@/features/auth/api/auth";
import { useSensitiveMemoryClearer } from "@/shared/security/use-sensitive-memory-clearer";
import { useTranslation } from "@/shared/i18n";

type RemoteVaultProfile = Database["public"]["Tables"]["vault_profiles"]["Row"];
type ProfileLoadState = "loading" | "ready" | "failed";

function toVaultProfileCrypto(profile: RemoteVaultProfile): VaultProfileCrypto {
  if (profile.kdf_algorithm !== "argon2id") {
    throw new Error("This vault uses an unsupported key derivation algorithm.");
  }

  return {
    cryptoVersion: profile.crypto_version as 1,
    kdfAlgorithm: profile.kdf_algorithm,
    kdfParams: profile.kdf_params as VaultProfileCrypto["kdfParams"],
    kdfSalt: profile.kdf_salt,
    wrappedVaultKey: profile.wrapped_vault_key,
  };
}

export default function LockPage() {
  const router = useRouter();
  const { user, status, isInitialized, completeUnlock, logout } = useAuthStore();
  const { t, isIndonesian } = useTranslation();
  const [masterPassword, setMasterPassword] = useState("");
  const [confirmMasterPassword, setConfirmMasterPassword] = useState("");
  const [agreedSetup, setAgreedSetup] = useState(false);
  const [profile, setProfile] = useState<RemoteVaultProfile | null>(null);
  const [profileLoadState, setProfileLoadState] = useState<ProfileLoadState>("loading");
  const [loading, setLoading] = useState(false);

  useSensitiveMemoryClearer(
    useCallback(() => {
      setMasterPassword("");
      setConfirmMasterPassword("");
      setLoading(false);
    }, []),
  );

  useEffect(() => {
    if (!isInitialized) return;
    if (status === "unauthenticated") router.replace("/login");
    if (status === "mfa_required") router.replace("/2fa");
    if (status === "unlocked") router.replace("/vault");
  }, [isInitialized, router, status]);

  useEffect(() => {
    if (!isInitialized || status !== "locked" || !user) return;

    let cancelled = false;
    const repository = new SupabaseVaultRepository(createSupabaseBrowserClient());
    void repository
      .getProfile()
      .then((remoteProfile) => {
        if (cancelled) return;
        setProfile(remoteProfile);
        setProfileLoadState("ready");
      })
      .catch(() => {
        if (!cancelled) setProfileLoadState("failed");
      });

    return () => {
      cancelled = true;
    };
  }, [isInitialized, status, user]);

  const isSetup = profileLoadState === "ready" && profile === null;

  const handleUnlock = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user || !masterPassword || profileLoadState !== "ready") {
      toast.error(
        isIndonesian
          ? "Tunggu profil brankas selesai dimuat, lalu masukkan Master Password kamu."
          : "Wait for your vault profile to load, then enter your Master Password.",
      );
      return;
    }
    if (isSetup && masterPassword !== confirmMasterPassword) {
      toast.error(t.auth.masterPasswordMismatch);
      return;
    }
    if (isSetup && !agreedSetup) {
      toast.error(
        isIndonesian
          ? "Harap setujui bahwa Master Password tidak dapat dipulihkan jika lupa."
          : "Please acknowledge that your Master Password cannot be recovered.",
      );
      return;
    }

    setLoading(true);
    try {
      const repository = new SupabaseVaultRepository(createSupabaseBrowserClient());

      if (profile) {
        const vaultKey = await unlockVaultKey(masterPassword, toVaultProfileCrypto(profile), user.id);
        await completeUnlock(vaultKey);
      } else {
        const newVault = await createNewVaultCrypto(masterPassword, user.id);
        try {
          const initializedProfile = await repository.initializeProfile({
            displayName: user.name,
            avatarColor: user.avatarColor ?? null,
            locale: user.culture ?? (isIndonesian ? "id-ID" : "en-US"),
            cryptoVersion: newVault.profile.cryptoVersion,
            kdfAlgorithm: newVault.profile.kdfAlgorithm,
            kdfParams: newVault.profile.kdfParams,
            kdfSalt: newVault.profile.kdfSalt,
            wrappedVaultKey: newVault.profile.wrappedVaultKey,
          });

          if (
            !initializedProfile ||
            initializedProfile.user_id !== user.id ||
            initializedProfile.wrapped_vault_key !== newVault.profile.wrappedVaultKey
          ) {
            throw new Error("Vault profile was initialized by another session.");
          }
          await completeUnlock(newVault.vaultKey);
        } catch (error) {
          await destroySecret(newVault.vaultKey);
          throw error;
        }
      }

      setMasterPassword("");
      setConfirmMasterPassword("");
      toast.success(
        isSetup
          ? (isIndonesian ? "Brankas berhasil dibuat dan dibuka." : "Vault created and unlocked.")
          : (isIndonesian ? "Kunci brankas berhasil dibuka." : "Vault unlocked."),
      );
      router.replace("/vault");
    } catch {
      setMasterPassword("");
      setConfirmMasterPassword("");
      toast.error(
        isSetup
          ? (isIndonesian
              ? "Gagal membuat brankas. Akun kamu masih aktif; coba lagi."
              : "Unable to create the vault. Your account is still signed in; try again.")
          : (isIndonesian
              ? "Gagal membuka brankas. Periksa kembali Master Password kamu."
              : "Unable to unlock the vault. Check your Master Password."),
      );
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch {
      toast.error(isIndonesian ? "Gagal keluar dari browser ini." : "Unable to sign out from this browser.");
    } finally {
      router.replace("/login");
    }
  };

  const title = isSetup ? t.auth.createMasterPasswordTitle : t.auth.unlockVault;
  const subtitle = isSetup
    ? t.auth.createMasterPasswordSubtitle
    : t.auth.unlockSubtitle;

  return (
    <AnonLayout
      title={title}
      subtitle={subtitle}
      maxWidth="md"
      secondaryContent={
        <button
          type="button"
          onClick={() => void handleLogout()}
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-destructive"
        >
          <LogOut aria-hidden="true" className="h-3.5 w-3.5" />
          <span>{isIndonesian ? "Masuk dengan akun lain" : "Sign in to a different account"}</span>
        </button>
      }
    >
      <form onSubmit={handleUnlock} className="flex flex-col gap-4">
        {/* User Identity Chip */}
        <div className="flex items-center justify-between rounded-xl border border-border/80 bg-surface px-3.5 py-2.5 text-xs text-muted-foreground">
          <span className="truncate">
            {isIndonesian ? "Masuk sebagai" : "Signed in as"}{" "}
            <strong className="font-medium text-foreground">{user?.email || user?.name || (isIndonesian ? "Pengguna" : "User")}</strong>
          </span>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="ml-2 shrink-0 font-medium text-emerald-700 hover:underline dark:text-emerald-400"
          >
            {isIndonesian ? "Ganti" : "Change"}
          </button>
        </div>

        {profileLoadState === "failed" ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-destructive/25 bg-destructive/8 px-3.5 py-3 text-xs leading-5 text-destructive"
          >
            <AlertCircle aria-hidden="true" className="mt-px h-4 w-4 shrink-0" />
            <span>
              {isIndonesian
                ? "Gagal memuat profil brankas. Periksa koneksi kamu dan masuk kembali."
                : "We could not load your vault profile. Check your connection and sign in again."}
            </span>
          </div>
        ) : null}

        <PasswordInput
          label="Master Password"
          copyLabel="Master Password"
          allowCopy={false}
          value={masterPassword}
          onChange={(event) => setMasterPassword(event.target.value)}
          placeholder={t.auth.masterPasswordPlaceholder}
          autoComplete={isSetup ? "new-password" : "current-password"}
          showStrengthMeter={isSetup}
          helperText={
            isSetup
              ? (isIndonesian
                  ? "Master Password tidak pernah dikirim ke server. Simpan salinan offline yang aman."
                  : "Your Master Password is never sent to our servers. Keep an offline copy.")
              : undefined
          }
          required
          autoFocus
          disabled={profileLoadState !== "ready"}
        />

        {isSetup ? (
          <PasswordInput
            label={isIndonesian ? "Konfirmasi Master Password" : "Confirm Master Password"}
            copyLabel="Master Password confirmation"
            allowCopy={false}
            value={confirmMasterPassword}
            onChange={(event) => setConfirmMasterPassword(event.target.value)}
            placeholder={isIndonesian ? "Ulangi Master Password kamu" : "Repeat your Master Password"}
            autoComplete="new-password"
            error={
              confirmMasterPassword && confirmMasterPassword !== masterPassword
                ? (isIndonesian ? "Kedua Master Password belum cocok." : "The two Master Passwords do not match yet.")
                : undefined
            }
            required
          />
        ) : null}

        {isSetup ? (
          <div className="py-0.5">
            <Checkbox
              checked={agreedSetup}
              onChange={setAgreedSetup}
              label={
                <span className="text-xs leading-relaxed text-muted-foreground">
                  {isIndonesian
                    ? "Saya memahami bahwa Master Password tidak dapat dipulihkan atau direset oleh Orivex jika saya lupa."
                    : "I understand that my Master Password cannot be recovered or reset by Orivex if I forget it."}
                </span>
              }
            />
          </div>
        ) : null}

        <Button
          type="submit"
          variant="primary"
          size="lg"
          block
          loading={loading || profileLoadState === "loading"}
          disabled={!isInitialized || status !== "locked" || profileLoadState !== "ready"}
          startIcon={<Unlock aria-hidden="true" />}
          className="mt-1"
        >
          {isSetup ? (isIndonesian ? "Buat dan buka brankas" : "Create and unlock") : (isIndonesian ? "Buka kunci brankas" : "Unlock vault")}
        </Button>
      </form>
    </AnonLayout>
  );
}
