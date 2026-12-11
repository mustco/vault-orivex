"use client";

import React from "react";
import { CloudOff, RefreshCw } from "lucide-react";

import { cn } from "@/shared/styles/cn";
import { getUserFacingErrorMessage } from "@/shared/errors/user-facing-error";
import { useVaultStore } from "@/features/vault/api/vault";
import { Tooltip } from "@/shared/ui/tooltip/Tooltip";
import { toast } from "@/shared/ui/toast/Toast";

/** Sync affordance for the vault toolbar. Still calls the encrypted store's sync. */
export const SyncIndicator: React.FC<{ className?: string }> = ({ className }) => {
  const syncStatus = useVaultStore((state) => state.syncStatus);
  const syncVault = useVaultStore((state) => state.syncVault);
  const retrySync = useVaultStore((state) => state.retrySync);

  const label =
    syncStatus === "loading"
      ? "Syncing"
      : syncStatus === "error"
        ? "Sync issue"
        : "Synced";

  const synchronize = async () => {
    try {
      if (syncStatus === "error") await retrySync();
      else await syncVault();
    } catch (error) {
      toast.error(getUserFacingErrorMessage(error, "We could not sync your vault. Try again."));
    }
  };

  return (
    <Tooltip
      label={
        syncStatus === "error"
          ? "Retry loading encrypted vault data"
          : "Synchronize encrypted vault"
      }
    >
      <button
        type="button"
        onClick={() => void synchronize()}
        disabled={syncStatus === "loading"}
        className={cn(
          "inline-flex cursor-pointer items-center gap-2 rounded-md px-2 py-1 text-[0.75rem] text-muted-foreground outline-none transition-colors duration-200 hover:bg-accent/60 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60",
          className,
        )}
      >
        {syncStatus === "error" ? (
          <CloudOff aria-hidden="true" className="h-3.5 w-3.5 text-warning" />
        ) : syncStatus === "loading" ? (
          <RefreshCw aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 rounded-full bg-primary ring-[3px] ring-primary/20"
          />
        )}
        <span className="hidden sm:inline">{label}</span>
        <span aria-live="polite" className="sr-only">
          {label}
        </span>
      </button>
    </Tooltip>
  );
};
