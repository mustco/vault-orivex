"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { BrandLockup } from "@/shared/ui/brand/BrandLockup";
import { useAuthStore } from "@/features/auth/api/auth";

import { useTranslation } from "@/shared/i18n";

export default function RootPage() {
  const router = useRouter();
  const { isInitialized, status } = useAuthStore();
  const { isIndonesian } = useTranslation();

  useEffect(() => {
    if (!isInitialized) return;
    if (status === "unauthenticated") {
      router.replace("/login");
    } else if (status === "mfa_required") {
      router.replace("/2fa");
    } else if (status === "locked") {
      router.replace("/lock");
    } else if (status === "unlocked") {
      router.replace("/vault");
    }
  }, [isInitialized, router, status]);

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-10 bg-background px-6 py-16">
      <div className="flex flex-col items-center gap-5 text-center">
        <BrandLockup size="lg" />
        <p className="m-0 max-w-sm text-pretty text-sm leading-6 text-muted-foreground">
          {isIndonesian
            ? "Tempat yang tenang dan privat untuk kredensial digital Anda."
            : "A quiet, private place for the credentials that run your life."}
        </p>
      </div>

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
          {isIndonesian ? "Menyiapkan sesi Anda..." : "Preparing your session"}
        </span>
      </div>
    </main>
  );
}
