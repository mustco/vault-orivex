"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Mail } from "lucide-react";

import { AnonLayout } from "@/app/(auth)/_components/anon/AnonLayout";
import { TurnstileWidget, type TurnstileWidgetRef } from "@/features/auth/components/TurnstileWidget";
import { Button } from "@/shared/ui/button/Button";
import { TextInput } from "@/shared/ui/input/TextInput";
import { toast } from "@/shared/ui/toast/Toast";
import { getUserFacingErrorMessage } from "@/shared/errors/user-facing-error";
import { useAuthStore } from "@/features/auth/api/auth";
import { useTranslation } from "@/shared/i18n";

export default function ForgotPasswordPage() {
  const { requestPasswordReset } = useAuthStore();
  const { t, isIndonesian } = useTranslation();
  const [email, setEmail] = useState("");
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const turnstileRef = useRef<TurnstileWidgetRef>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!email.trim()) {
      toast.error(isIndonesian ? "Harap masukkan alamat email kamu." : "Please enter your email address.");
      return;
    }

    setLoading(true);
    try {
      await requestPasswordReset(email, captchaToken);
      setSubmitted(true);
      toast.success(isIndonesian ? "Email reset kata sandi telah dikirim." : "Password reset email sent.");
    } catch (error) {
      turnstileRef.current?.reset();
      setCaptchaToken(null);
      toast.error(
        getUserFacingErrorMessage(
          error,
          isIndonesian
            ? "Gagal mengirim petunjuk reset. Harap periksa email kamu dan coba lagi."
            : "Unable to send reset instructions. Please check your email and try again.",
        ),
      );
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <AnonLayout
        title={t.auth.resetLinkSentTitle}
        subtitle={`${t.auth.resetLinkSentSubtitle} ${email}.`}
        maxWidth="md"
        secondaryContent={
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 font-medium text-emerald-700 hover:underline dark:text-emerald-400"
          >
            <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
            <span>{t.auth.backToSignIn}</span>
          </Link>
        }
      >
        <div className="flex flex-col items-center gap-4 py-2 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
            <Mail aria-hidden="true" className="h-6 w-6" />
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
            {isIndonesian
              ? "Klik tautan di email untuk mengatur kata sandi akun baru. Jika tidak terlihat, periksa folder spam."
              : "Click the link in the email to set a new account password. If you don't see it, check your spam folder."}
          </p>
          <Button
            type="button"
            variant="outline"
            size="md"
            block
            onClick={() => {
              setSubmitted(false);
              setEmail("");
            }}
            className="mt-2"
          >
            {isIndonesian ? "Kirim ulang atau coba email lain" : "Resend or try another email"}
          </Button>
        </div>
      </AnonLayout>
    );
  }

  return (
    <AnonLayout
      title={t.auth.forgotPasswordTitle}
      subtitle={t.auth.forgotPasswordSubtitle}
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

        <TurnstileWidget ref={turnstileRef} onTokenChange={setCaptchaToken} />

        <Button
          type="submit"
          variant="primary"
          size="lg"
          block
          loading={loading}
          endIcon={<ArrowRight aria-hidden="true" />}
          className="mt-1"
        >
          {t.auth.sendResetLink}
        </Button>
      </form>
    </AnonLayout>
  );
}
