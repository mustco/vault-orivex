"use client";

import React, { useCallback, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowRight, CheckCircle2, RefreshCw } from "lucide-react";

import { AnonLayout } from "@/app/(auth)/_components/anon/AnonLayout";
import { Button } from "@/shared/ui/button/Button";
import { PasswordInput } from "@/shared/ui/input/PasswordInput";
import { toast } from "@/shared/ui/toast/Toast";
import { getUserFacingErrorMessage } from "@/shared/errors/user-facing-error";
import { useAuthStore } from "@/features/auth/api/auth";
import { useSensitiveMemoryClearer } from "@/shared/security/use-sensitive-memory-clearer";
import { useTranslation } from "@/shared/i18n";

export default function ResetPasswordPage() {
  const router = useRouter();
  const { updatePassword } = useAuthStore();
  const { t, isIndonesian } = useTranslation();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useSensitiveMemoryClearer(
    useCallback(() => {
      setPassword("");
      setConfirmPassword("");
      setLoading(false);
    }, []),
  );

  const urlExpired = useSyncExternalStore(
    () => () => {},
    () => {
      if (typeof window === "undefined") return false;

      const searchParams = new URLSearchParams(window.location.search);
      const hashString = window.location.hash.startsWith("#")
        ? window.location.hash.slice(1)
        : window.location.hash;
      const hashParams = new URLSearchParams(hashString);

      const error = searchParams.get("error") || hashParams.get("error");
      const errorCode = searchParams.get("error_code") || hashParams.get("error_code");
      const errorDescription =
        searchParams.get("error_description") || hashParams.get("error_description");

      return Boolean(
        errorCode === "otp_expired" ||
          error === "access_denied" ||
          (errorDescription && /expired|invalid|denied/i.test(errorDescription)),
      );
    },
    () => false,
  );

  const linkError =
    submitError ||
    (urlExpired
      ? isIndonesian
        ? "Tautan reset kata sandi ini sudah pernah digunakan atau telah kedaluwarsa. Harap minta tautan baru."
        : "This password reset link has already been used or has expired. Please request a new link."
      : null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (password.length < 12) {
      toast.error(isIndonesian ? "Kata sandi akun baru minimal harus 12 karakter." : "New account password must contain at least 12 characters.");
      return;
    }
    if (password !== confirmPassword) {
      toast.error(isIndonesian ? "Konfirmasi kata sandi tidak cocok." : "Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      await updatePassword(password);
      setSuccess(true);
      toast.success(isIndonesian ? "Kata sandi akun berhasil diperbarui." : "Account password updated successfully.");
    } catch (error) {
      const rawMessage = error instanceof Error ? error.message : String(error);
      const isSamePassword =
        /different from the old|same_password|should be different/i.test(rawMessage);
      const isExpiredOrInvalid =
        /expired|invalid|otp|session|access denied|token/i.test(rawMessage);

      if (isSamePassword) {
        toast.error(isIndonesian ? "Kata sandi baru harus berbeda dari kata sandi saat ini." : "New password must be different from your current password.");
      } else if (isExpiredOrInvalid) {
        setSubmitError(
          isIndonesian
            ? "Tautan pemulihan kata sandi ini telah kedaluwarsa atau sudah digunakan. Harap minta tautan baru."
            : "This password reset link has expired or has already been used. Please request a new link.",
        );
        toast.error(isIndonesian ? "Tautan pemulihan sudah kedaluwarsa atau tidak valid." : "The recovery link has expired or is invalid.");
      } else {
        toast.error(
          getUserFacingErrorMessage(
            error,
            isIndonesian
              ? "Gagal memperbarui kata sandi. Coba minta tautan reset baru."
              : "Unable to update your password. Please try requesting a new reset link.",
          ),
        );
      }
    } finally {
      setPassword("");
      setConfirmPassword("");
      setLoading(false);
    }
  };

  if (linkError) {
    return (
      <AnonLayout
        title={t.auth.linkExpiredTitle}
        subtitle={t.auth.linkExpiredSubtitle}
        maxWidth="md"
        secondaryContent={
          <Link
            href="/login"
            className="font-medium text-emerald-700 hover:underline dark:text-emerald-400"
          >
            {t.auth.backToSignIn}
          </Link>
        }
      >
        <div className="flex flex-col items-center gap-4 py-2 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-500/10 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400">
            <AlertCircle aria-hidden="true" className="h-6 w-6" />
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
            {linkError}
          </p>
          <Button
            type="button"
            variant="primary"
            size="lg"
            block
            onClick={() => router.replace("/forgot-password")}
            startIcon={<RefreshCw aria-hidden="true" />}
            className="mt-2"
          >
            {t.auth.requestNewLink}
          </Button>
        </div>
      </AnonLayout>
    );
  }

  if (success) {
    return (
      <AnonLayout
        title={isIndonesian ? "Kata sandi diperbarui" : "Password updated"}
        subtitle={isIndonesian ? "Kata sandi akun kamu telah berhasil diubah." : "Your account password has been changed successfully."}
        maxWidth="md"
      >
        <div className="flex flex-col items-center gap-4 py-2 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
            <CheckCircle2 aria-hidden="true" className="h-6 w-6" />
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
            {isIndonesian
              ? "Kamu sekarang dapat masuk ke akun menggunakan kata sandi akun yang baru."
              : "You can now sign in to your account using your new account password."}
          </p>
          <Button
            type="button"
            variant="primary"
            size="lg"
            block
            onClick={() => router.replace("/login")}
            className="mt-2"
          >
            {isIndonesian ? "Masuk ke akun sekarang" : "Sign in to your account"}
          </Button>
        </div>
      </AnonLayout>
    );
  }

  return (
    <AnonLayout
      title={t.auth.resetPasswordTitle}
      subtitle={t.auth.resetPasswordSubtitle}
      maxWidth="md"
      secondaryContent={
        <div>
          {isIndonesian ? "Ingat kata sandi akun kamu?" : "Remember your password?"}{" "}
          <Link
            href="/login"
            className="font-medium text-emerald-700 hover:underline dark:text-emerald-400"
          >
            {t.auth.signIn}
          </Link>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <PasswordInput
          label={isIndonesian ? "Kata sandi akun baru" : "New account password"}
          copyLabel="New account password"
          allowCopy={false}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          showStrengthMeter
          placeholder={isIndonesian ? "Minimal 12 karakter" : "At least 12 characters"}
          autoComplete="new-password"
          required
          autoFocus
        />

        <PasswordInput
          label={isIndonesian ? "Konfirmasi kata sandi baru" : "Confirm new password"}
          copyLabel="Confirm new password"
          allowCopy={false}
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          placeholder={isIndonesian ? "Ulangi kata sandi akun baru" : "Repeat new account password"}
          autoComplete="new-password"
          error={
            confirmPassword && confirmPassword !== password
              ? (isIndonesian ? "Kata sandi belum cocok." : "Passwords do not match yet.")
              : undefined
          }
          required
        />

        <Button
          type="submit"
          variant="primary"
          size="lg"
          block
          loading={loading}
          endIcon={<ArrowRight aria-hidden="true" />}
          className="mt-1"
        >
          {t.auth.updatePassword}
        </Button>
      </form>
    </AnonLayout>
  );
}
