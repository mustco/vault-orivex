"use client";

import React from "react";
import { create } from "zustand";
import { AlertTriangle, Check, Info, X } from "lucide-react";

import { cn } from "@/shared/styles/cn";
import { registerSensitiveMemoryClearer } from "@/shared/security/sensitive-memory";

export type ToastType = "success" | "error" | "info";

export interface ToastMessage {
  id: string;
  type: ToastType;
  title?: string;
  message: string;
  duration?: number;
  /** Compact pill used for discreet feedback such as "Copied". */
  discreet?: boolean;
}

interface ToastStore {
  toasts: ToastMessage[];
  addToast: (toast: Omit<ToastMessage, "id">) => void;
  removeToast: (id: string) => void;
}

const toastTimers = new Map<string, ReturnType<typeof setTimeout>>();

export const useToastStore = create<ToastStore>((set) => ({
  toasts: [],
  addToast: (toast) => {
    const id = Math.random().toString(36).substring(2);
    // Keep the stack compact so it does not hide controls on narrow screens.
    set((state) => ({ toasts: [...state.toasts, { ...toast, id }].slice(-3) }));

    const duration = toast.duration ?? (toast.discreet ? 1600 : 3600);
    const timer = setTimeout(() => {
      toastTimers.delete(id);
      set((state) => ({ toasts: state.toasts.filter((entry) => entry.id !== id) }));
    }, duration);
    toastTimers.set(id, timer);
  },
  removeToast: (id) => {
    const timer = toastTimers.get(id);
    if (timer) clearTimeout(timer);
    toastTimers.delete(id);
    set((state) => ({ toasts: state.toasts.filter((entry) => entry.id !== id) }));
  },
}));

/** Removes messages and timers that can include a vault item or folder label. */
export function clearToastMemory(): void {
  for (const timer of toastTimers.values()) clearTimeout(timer);
  toastTimers.clear();
  useToastStore.setState({ toasts: [] });
}

registerSensitiveMemoryClearer(clearToastMemory);

export const toast = {
  success: (message: string, title?: string) =>
    useToastStore.getState().addToast({ type: "success", message, title }),
  error: (message: string, title?: string) =>
    useToastStore.getState().addToast({ type: "error", message, title }),
  info: (message: string, title?: string) =>
    useToastStore.getState().addToast({ type: "info", message, title }),
  /** Short-lived pill for low-stakes confirmations such as clipboard copies. */
  discreet: (message: string) =>
    useToastStore.getState().addToast({ type: "success", message, discreet: true }),
};

const accentByType: Record<ToastType, string> = {
  success: "text-primary",
  error: "text-destructive",
  info: "text-info",
};

function iconFor(type: ToastType) {
  if (type === "error") return <AlertTriangle aria-hidden="true" className="h-4 w-4 shrink-0" />;
  if (type === "info") return <Info aria-hidden="true" className="h-4 w-4 shrink-0" />;
  return <Check aria-hidden="true" className="h-4 w-4 shrink-0" />;
}

export const ToastContainer: React.FC = () => {
  const { toasts, removeToast } = useToastStore();

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-[90] flex flex-col items-center gap-2 p-4 sm:items-end sm:p-6"
    >
      {toasts.map((entry) => (
        <div
          key={entry.id}
          role="status"
          className={cn(
            "animate-rise pointer-events-auto flex items-start gap-2.5 rounded-lg border border-border bg-popover text-popover-foreground shadow-float",
            entry.discreet ? "px-3 py-2" : "w-full max-w-sm px-3.5 py-3",
          )}
        >
          <span className={cn("mt-px", accentByType[entry.type])}>{iconFor(entry.type)}</span>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <p className={cn("m-0 font-medium", entry.discreet ? "text-[0.8125rem]" : "text-sm")}>
              {entry.title ?? entry.message}
            </p>
            {entry.title ? (
              <p className="m-0 break-words text-[0.8125rem] leading-5 text-muted-foreground">
                {entry.message}
              </p>
            ) : null}
          </div>
          {entry.discreet ? null : (
            <button
              type="button"
              onClick={() => removeToast(entry.id)}
              aria-label="Dismiss notification"
              className="-mr-1 cursor-pointer rounded-sm p-1 text-muted-foreground outline-none transition-colors duration-200 hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <X aria-hidden="true" className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      ))}
    </div>
  );
};
