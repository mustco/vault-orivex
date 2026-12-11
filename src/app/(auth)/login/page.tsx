"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowRight } from "lucide-react";

import { AnonLayout } from "@/app/(auth)/_components/anon/AnonLayout";
import { TurnstileWidget, type TurnstileWidgetRef } from "@/features/auth/components/TurnstileWidget";
import { Button } from "@/shared/ui/button/Button";
import { PasswordInput } from "@/shared/ui/input/PasswordInput";
import { TextInput } from "@/shared/ui/input/TextInput";
import { toast } from "@/shared/ui/toast/Toast";
import { useAuthStore } from "@/features/auth/api/auth";
import { useSensitiveMemoryClearer } from "@/shared/security/use-sensitive-memory-clearer";
import { useTranslation } from "@/shared/i18n";

export default function LoginPage() {
  const router = useRouter();
  const { signIn, status, isInitialized, configurationError } = useAuthStore();
  const { t, isIndonesian } = useTranslation();
  const [email, setEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const turnstileRef = useRef<TurnstileWidgetRef>(null);

  useSensitiveMemoryClearer(
    useCallback(() => {
      setAuthPassword("");
      setCaptchaToken(null);
      setLoading(false);
      turnstileRef.current?.reset();
    }, []),
  );

  useEffect(() => {
    if (!isInitialized) return;
    if (status === "unlocked") router.replace("/vault");
    if (status === "mfa_required") router.replace("/2fa");
    if (status === "locked") router.replace("/lock");
  }, [isInitialized, router, status]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!email.trim() || !authPassword) {
      toast.error(isIndonesian ? "Harap masukkan email dan kata sandi akun kamu." : "Please enter your email and account password.");
      return;
    }

    setLoading(true);
    try {
      await signIn(email, authPassword, captchaToken);
      setAuthPassword("");
      if (useAuthStore.getState().status === "mfa_required") {
        toast.success(isIndonesian ? "Kata sandi akun diterima. Lanjutkan verifikasi dua langkah." : "Account password accepted. Complete two-step verification next.");
        router.replace("/2fa");
      } else {
        toast.success(isIndonesian ? "Berhasil masuk. Buka kunci brankas dengan Master Password kamu." : "Signed in. Unlock your vault with your Master Password.");
        router.replace("/lock");
      }
    } catch (error) {
      setAuthPassword("");
      turnstileRef.current?.reset();
      setCaptchaToken(null);
      const err = error as { status?: number; message?: string };
      if (err?.status === 429 || err?.message?.toLowerCase().includes("rate limit")) {
        toast.error(isIndonesian ? "Terlalu banyak percobaan. Harap tunggu beberapa saat sebelum mencoba lagi." : "Too many attempts. Please wait a moment before trying again.");
      } else if (err?.message?.toLowerCase().includes("captcha")) {
        toast.error(isIndonesian ? "Verifikasi keamanan gagal. Harap selesaikan captcha." : "Security verification failed. Please complete the captcha challenge.");
      } else {
        toast.error(isIndonesian ? "Gagal masuk. Periksa kembali email dan kata sandi akun kamu." : "Unable to sign in. Check your email and account password.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnonLayout
      title={t.auth.welcomeBack}
      subtitle={t.auth.loginSubtitle}
      maxWidth="md"
      secondaryContent={
        <div>
          {t.auth.dontHaveAccount}{" "}
          <Link
            href="/register"
            className="font-medium text-emerald-700 hover:underline dark:text-emerald-400"
          >
            {isIndonesian ? "Buat sekarang" : "Create one"}
          </Link>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {configurationError ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-destructive/25 bg-destructive/8 px-3.5 py-3 text-xs leading-5 text-destructive"
          >
            <AlertCircle aria-hidden="true" className="mt-px h-4 w-4 shrink-0" />
            <span>{configurationError}</span>
          </div>
        ) : null}

        <TextInput
          label={t.auth.emailAddress}
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder={t.auth.emailPlaceholder}
          inputMode="email"
          autoComplete="email"
          required
          autoFocus
        />

        <PasswordInput
          label={t.auth.accountPassword}
          copyLabel={t.auth.accountPassword}
          allowCopy={false}
          value={authPassword}
          onChange={(event) => setAuthPassword(event.target.value)}
          placeholder={t.auth.accountPasswordPlaceholder}
          autoComplete="current-password"
          labelAction={
            <Link
              href="/forgot-password"
              className="text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              {t.auth.forgotPassword}
            </Link>
          }
          required
        />

        <TurnstileWidget ref={turnstileRef} onTokenChange={setCaptchaToken} />

        <Button
          type="submit"
          variant="primary"
          size="lg"
          block
          loading={loading}
          disabled={!isInitialized || Boolean(configurationError)}
          endIcon={<ArrowRight aria-hidden="true" />}
          className="mt-1"
        >
          {t.auth.signIn}
        </Button>
      </form>
    </AnonLayout>
  );
}
