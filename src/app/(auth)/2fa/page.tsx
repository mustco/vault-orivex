"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft, ShieldCheck } from "lucide-react";

import { AnonLayout } from "@/app/(auth)/_components/anon/AnonLayout";
import { Button } from "@/shared/ui/button/Button";
import { CodeInput } from "@/shared/ui/input/CodeInput";
import { Field } from "@/shared/ui/input/Field";
import { Select } from "@/shared/ui/select/Select";
import { toast } from "@/shared/ui/toast/Toast";
import { createSupabaseBrowserClient } from "@/infrastructure/supabase/client";
import { getUserFacingErrorMessage } from "@/shared/errors/user-facing-error";
import { listAuthenticatorFactors, normalizeTotpCode, type AuthenticatorFactor } from "@/features/auth/api/auth";
import { useAuthStore } from "@/features/auth/api/auth";
import { useSensitiveMemoryClearer } from "@/shared/security/use-sensitive-memory-clearer";
import { useTranslation } from "@/shared/i18n";

export default function TwoFactorPage() {
  const router = useRouter();
  const { status, isInitialized, logout, verifyMfaCode } = useAuthStore();
  const { t, isIndonesian } = useTranslation();
  const [code, setCode] = useState("");
  const [factors, setFactors] = useState<AuthenticatorFactor[]>([]);
  const [selectedFactorId, setSelectedFactorId] = useState("");
  const [isLoadingFactors, setIsLoadingFactors] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useSensitiveMemoryClearer(
    useCallback(() => {
      setCode("");
      setIsSubmitting(false);
    }, []),
  );

  useEffect(() => {
    if (!isInitialized) return;
    if (status === "unauthenticated") router.replace("/login");
    if (status === "locked" || status === "unlocked") router.replace(status === "unlocked" ? "/vault" : "/lock");
  }, [isInitialized, router, status]);

  useEffect(() => {
    if (!isInitialized || status !== "mfa_required") return;

    let cancelled = false;
    void listAuthenticatorFactors(createSupabaseBrowserClient())
      .then((availableFactors) => {
        if (cancelled) return;
        setFactors(availableFactors);
        setSelectedFactorId((current) => current || availableFactors[0]?.id || "");
      })
      .catch((cause) => {
        if (!cancelled) {
          toast.error(
            getUserFacingErrorMessage(
              cause,
              isIndonesian
                ? "Gagal memuat metode autentikator kamu. Coba lagi."
                : "We could not load your authenticator methods. Try again.",
            ),
          );
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingFactors(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isInitialized, status, isIndonesian]);

  const submit = async (value: string) => {
    if (!selectedFactorId) {
      setError(
        isIndonesian
          ? "Tidak ada metode autentikator yang terverifikasi untuk akun ini."
          : "No verified authenticator factor is available for this account.",
      );
      return;
    }
    if (value.length < 6) {
      setError(
        isIndonesian
          ? "Masukkan seluruh 6 digit kode dari aplikasi autentikator kamu."
          : "Enter all six digits from your authenticator app.",
      );
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      await verifyMfaCode(selectedFactorId, value);
      setCode("");
      toast.success(
        isIndonesian
          ? "Verifikasi dua langkah berhasil. Buka kunci brankas kamu di langkah berikutnya."
          : "Two-step verification confirmed. Unlock your vault next.",
      );
      router.replace("/lock");
    } catch (cause) {
      setCode("");
      setError(
        getUserFacingErrorMessage(
          cause,
          isIndonesian
            ? "Kode tidak valid atau sudah kedaluwarsa. Kode berganti setiap 30 detik."
            : "That code was not accepted. Codes rotate every 30 seconds.",
        ),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
    } finally {
      router.replace("/login");
    }
  };

  const disabled = isLoadingFactors || factors.length === 0 || !selectedFactorId;

  return (
    <AnonLayout
      eyebrow={isIndonesian ? "Langkah 2 dari 2" : "Step 2 of 2"}
      title={t.auth.twoFactorTitle}
      subtitle={t.auth.twoFactorSubtitle}
      maxWidth="sm"
      secondaryContent={
        <button
          type="button"
          onClick={() => void handleLogout()}
          className="inline-flex cursor-pointer items-center gap-1.5 text-[0.8125rem] text-destructive underline decoration-destructive/30 underline-offset-4 hover:decoration-destructive"
        >
          <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
          <span>{t.nav.logOut}</span>
        </button>
      }
    >
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void submit(code);
        }}
        className="flex flex-col gap-5"
      >
        {error ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-destructive/25 bg-destructive/8 px-3.5 py-3 text-[0.8125rem] leading-5 text-destructive"
          >
            <AlertCircle aria-hidden="true" className="mt-px h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}

        {factors.length > 1 ? (
          <Field label={isIndonesian ? "Aplikasi Autentikator" : "Authenticator app"} htmlFor="mfa-factor">
            <Select
              id="mfa-factor"
              value={selectedFactorId}
              onChange={(event) => setSelectedFactorId(event.target.value)}
              disabled={isLoadingFactors || isSubmitting}
              options={factors.map((factor) => ({ value: factor.id, label: factor.friendlyName }))}
            />
          </Field>
        ) : null}

        <CodeInput
          autoFocus
          label={isIndonesian ? "Enam digit kode verifikasi" : "Six-digit authentication code"}
          value={code}
          onValueChange={(value) => {
            setCode(normalizeTotpCode(value));
            if (error) setError(null);
          }}
          onComplete={(value) => void submit(value)}
          invalid={Boolean(error)}
          disabled={disabled || isSubmitting}
        />

        {isLoadingFactors ? (
          <p className="m-0 text-[0.8125rem] text-muted-foreground">
            {t.common.loading}
          </p>
        ) : factors.length === 0 ? (
          <div
            role="alert"
            className="rounded-lg border border-destructive/25 bg-destructive/8 px-3.5 py-3 text-[0.8125rem] leading-5 text-destructive"
          >
            {isIndonesian
              ? "Tidak ada metode autentikator yang aktif. Silakan keluar dan hubungi pemilik akun."
              : "No verified authenticator factor is available. Log out and contact the account owner before continuing."}
          </div>
        ) : (
          <p className="m-0 text-[0.75rem] leading-5 text-muted-foreground">
            {isIndonesian
              ? "Tempel 6 digit kode dari aplikasi autentikator. Kode ini bukan Master Password kamu dan tidak pernah disimpan."
              : "Paste the whole code and it fills every field. This code is verified securely; it is not your Master Password and is never stored by the vault."}
          </p>
        )}

        <Button
          type="submit"
          variant="primary"
          size="lg"
          block
          loading={isSubmitting}
          disabled={disabled}
          endIcon={<ShieldCheck aria-hidden="true" />}
        >
          {t.auth.verify}
        </Button>

        <Link
          href="/login"
          className="text-center text-[0.8125rem] text-muted-foreground underline decoration-border underline-offset-4 transition-colors hover:text-foreground"
        >
          {isIndonesian ? "Gunakan akun lain" : "Use another account"}
        </Link>
      </form>
    </AnonLayout>
  );
}
