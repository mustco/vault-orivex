"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";

import { generateTotp } from "@/features/vault/crypto/totp";
import { useSensitiveMemoryClearer } from "@/shared/security/use-sensitive-memory-clearer";

interface TotpState {
  code: string;
  secondsRemaining: number;
  progressPercent: number;
}

const EMPTY: TotpState = { code: "------", secondsRemaining: 30, progressPercent: 100 };

/** Recomputes the RFC 6238 code every second for a single secret. */
export function useTotp(secret?: string | null): TotpState {
  const [state, setState] = useState<TotpState>(EMPTY);
  const cleared = useRef(false);

  useSensitiveMemoryClearer(
    useCallback(() => {
      cleared.current = true;
      setState(EMPTY);
    }, []),
  );

  useEffect(() => {
    if (!secret) return;

    cleared.current = false;
    let active = true;
    const compute = async () => {
      const next = await generateTotp(secret);
      if (active && !cleared.current) setState(next);
    };

    void compute();
    const timer = window.setInterval(() => void compute(), 1_000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [secret]);

  return secret ? state : EMPTY;
}

export interface TotpCodeProps {
  code: string;
  progressPercent: number;
  secondsRemaining?: number;
  /** Renders a compact inline variant for list rows. */
  compact?: boolean;
}

export const TotpCode: React.FC<TotpCodeProps> = ({
  code,
  progressPercent,
  secondsRemaining,
  compact,
}) => {
  const grouped = code.length === 6 ? `${code.slice(0, 3)} ${code.slice(3)}` : code;

  if (compact) {
    return (
      <span className="type-secret inline-flex items-center gap-1.5 text-[0.8125rem] tabular-nums">
        {grouped}
        <Ring progress={progressPercent / 100} secondsRemaining={secondsRemaining} />
      </span>
    );
  }

  return (
    <span className="flex items-center gap-3">
      <span className="type-secret text-lg tabular-nums tracking-[0.12em]">{grouped}</span>
      <Ring progress={progressPercent / 100} secondsRemaining={secondsRemaining} />
      <span aria-live="polite" className="sr-only">
        {`One-time code ${code.split("").join(" ")}${
          secondsRemaining !== undefined ? `, ${secondsRemaining} seconds remaining` : ""
        }`}
      </span>
    </span>
  );
};

function Ring({ progress, secondsRemaining }: { progress: number; secondsRemaining?: number }) {
  const circumference = 2 * Math.PI * 7;
  const low = secondsRemaining !== undefined && secondsRemaining <= 5;

  return (
    <span
      className="relative inline-flex h-4 w-4 shrink-0 items-center justify-center"
      title={secondsRemaining !== undefined ? `${secondsRemaining}s remaining` : undefined}
    >
      <svg viewBox="0 0 18 18" className="h-4 w-4 -rotate-90" aria-hidden="true">
        <circle cx="9" cy="9" r="7" fill="none" strokeWidth="2" className="stroke-border" />
        <circle
          cx="9"
          cy="9"
          r="7"
          fill="none"
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - Math.max(0, Math.min(1, progress)))}
          className={low ? "stroke-warning" : "stroke-primary"}
        />
      </svg>
    </span>
  );
}
