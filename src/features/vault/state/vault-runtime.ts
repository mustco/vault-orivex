import { createBrowserVaultRepository } from "@/features/vault/data/vault-repository";

import type { VaultKey } from "@/features/vault/crypto";
import type { VaultRuntime } from "./vault-store-types";

let runtime: VaultRuntime | null = null;

export function beginVaultRuntime(userId: string, vaultKey: VaultKey): VaultRuntime {
  const activeRuntime: VaultRuntime = {
    userId,
    vaultKey,
    repository: createBrowserVaultRepository(),
  };
  runtime = activeRuntime;
  return activeRuntime;
}

export function requireVaultRuntime(): VaultRuntime {
  if (!runtime) throw new Error("Unlock the vault before changing encrypted data.");
  return runtime;
}

export function isActiveVaultRuntime(candidate: VaultRuntime): boolean {
  return runtime === candidate;
}

export function getVaultRuntime(): VaultRuntime | null {
  return runtime;
}

export function clearVaultRuntime(): void {
  // The Auth store owns the same key reference and also clears it. Wipe here
  // too so a runtime-only cleanup cannot leave an immediately usable key.
  runtime?.vaultKey.fill(0);
  runtime = null;
}
