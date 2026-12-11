"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { copyToClipboard } from "@/shared/browser/clipboard";
import { useSensitiveMemoryClearer } from "@/shared/security/use-sensitive-memory-clearer";
import { toast } from "@/shared/ui/toast/Toast";

/**
 * Copies text to the clipboard and exposes a short-lived `copied` flag so
 * callers can show discreet inline feedback next to the control that was used.
 */
export function useCopy(resetAfter = 1600) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  useSensitiveMemoryClearer(
    useCallback(() => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = null;
      setCopiedKey(null);
    }, []),
  );

  const copy = useCallback(
    async (value: string | undefined, options?: { label?: string; key?: string; silent?: boolean }) => {
      if (!value) return false;
      const key = options?.key ?? options?.label ?? "value";
      const ok = await copyToClipboard(value);

      if (!ok) {
        toast.error("Your browser blocked clipboard access.", "Could not copy");
        return false;
      }

      setCopiedKey(key);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopiedKey(null), resetAfter);

      if (!options?.silent) {
        toast.discreet(options?.label ? `${options.label} copied` : "Copied");
      }
      return true;
    },
    [resetAfter],
  );

  return { copy, copiedKey, isCopied: (key: string) => copiedKey === key };
}
