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
import { Checkbox } from "@/shared/ui/toggle/Checkbox";
import { toast } from "@/shared/ui/toast/Toast";
import { useAuthStore } from "@/features/auth/api/auth";
import { useSensitiveMemoryClearer } from "@/shared/security/use-sensitive-memory-clearer";
import { useTranslation } from "@/shared/i18n";

export default function RegisterPage() {
  const router = useRouter();
  const { signUp, status, isInitialized, configurationError } = useAuthStore();
  const { t, isIndonesian } = useTranslation();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [confirmAuthPassword, setConfirmAuthPassword] = useState("");
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const turnstileRef = useRef<TurnstileWidgetRef>(null);

  useSensitiveMemoryClearer(
    useCallback(() => {
      setAuthPassword("");
      setConfirmAuthPassword("");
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
    if (!email.trim()) {
      toast.error(isIndonesian ? "Harap masukkan alamat email yang valid." : "Please enter a valid email address.");
      return;
    }
    if (authPassword.length < 12) {
      toast.error(isIndonesian ? "Kata sandi akun minimal harus 12 karakter." : "Account password must contain at least 12 characters.");
      return;
    }
    if (authPassword !== confirmAuthPassword) {
      toast.error(isIndonesian ? "Konfirmasi kata sandi akun tidak cocok." : "Account passwords do not match.");
      return;
    }
    if (!agreed) {
      toast.error(isIndonesian ? "Harap setujui ketentuan dan pemberitahuan keamanan zero-knowledge." : "Please acknowledge the zero-knowledge security notice.");
      return;
    }

    setLoading(true);
    try {
      const result = await signUp({
        email,
        authPassword,
        displayName: name,
        captchaToken,
      });
      setAuthPassword("");
      setConfirmAuthPassword("");

      if (result.requiresEmailConfirmation) {
        toast.success(isIndonesian ? "Periksa email kamu untuk konfirmasi akun, lalu masuk." : "Check your email to confirm the account, then sign in.");
        router.replace("/login");
      } else {
        toast.success(isIndonesian ? "Akun berhasil dibuat. Atur Master Password kamu di langkah berikutnya." : "Account created. Create your Master Password on the next step.");
        router.replace("/lock?setup=1");
      }
    } catch (error) {
      setAuthPassword("");
      setConfirmAuthPassword("");
      turnstileRef.current?.reset();
      setCaptchaToken(null);
      const err = error as { status?: number; message?: string; code?: string };
      const msg = err?.message?.toLowerCase() || "";
      const code = err?.code?.toLowerCase() || "";
      if (err?.status === 429 || msg.includes("rate limit")) {
        toast.error(isIndonesian ? "Terlalu banyak percobaan. Harap tunggu beberapa saat sebelum mencoba lagi." : "Too many registration attempts. Please wait a moment before trying again.");
      } else if (msg.includes("captcha")) {
        toast.error(isIndonesian ? "Verifikasi keamanan gagal. Harap selesaikan captcha." : "Security verification failed. Please complete the captcha challenge.");
      } else if (
        msg.includes("signups not allowed") ||
        code.includes("signup_disabled") ||
        (msg.includes("signup") && (msg.includes("not allowed") || msg.includes("disabled")))
      ) {
        toast.error(isIndonesian ? "Pendaftaran akun baru saat ini ditutup." : "New registrations are disabled.");
      } else {
        toast.error(isIndonesian ? "Gagal membuat akun. Coba gunakan email lain atau kata sandi yang lebih kuat." : "Unable to create the account. Try another email or a stronger password.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnonLayout
      title={t.auth.createVault}
      subtitle={t.auth.registerSubtitle}
      maxWidth="lg"
      secondaryContent={
        <div>
          {t.auth.alreadyHaveAccount}{" "}
          <Link
            href="/login"
            className="font-medium text-emerald-700 hover:underline dark:text-emerald-400"
          >
            {t.auth.loginHere}
          </Link>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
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

        <TextInput
          label={t.auth.fullName}
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder={t.auth.fullNamePlaceholder}
          autoComplete="name"
          labelAction={
            <span className="text-xs text-muted-foreground/70">{t.common.optional}</span>
          }
        />

        <PasswordInput
          label={t.auth.accountPassword}
          copyLabel={t.auth.accountPassword}
          allowCopy={false}
          value={authPassword}
          onChange={(event) => setAuthPassword(event.target.value)}
          showStrengthMeter
          placeholder={isIndonesian ? "Minimal 12 karakter" : "At least 12 characters"}
          autoComplete="new-password"
          required
        />

        <PasswordInput
          label={t.auth.confirmPassword}
          copyLabel="Confirmation"
          allowCopy={false}
          value={confirmAuthPassword}
          onChange={(event) => setConfirmAuthPassword(event.target.value)}
          placeholder={t.auth.confirmPasswordPlaceholder}
          autoComplete="new-password"
          error={
            confirmAuthPassword && confirmAuthPassword !== authPassword
              ? (isIndonesian ? "Kata sandi belum cocok." : "Passwords do not match yet.")
              : undefined
          }
          required
        />

        <div className="py-0.5">
          <Checkbox
            checked={agreed}
            onChange={setAgreed}
            label={
              <span className="text-xs leading-relaxed text-muted-foreground">
                {isIndonesian
                  ? "Saya menyetujui Ketentuan Layanan dan memahami bahwa data brankas saya terenkripsi secara pribadi."
                  : "I agree to the Terms of Service and acknowledge that my vault data is private and encrypted."}
              </span>
            }
          />
        </div>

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
          {t.auth.createAccount}
        </Button>
      </form>
    </AnonLayout>
  );
}
