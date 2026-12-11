import "client-only";

import { create } from "zustand";

import { createVaultAttachmentActions } from "./vault-attachment-actions";
import { registerSensitiveMemoryClearer } from "@/shared/security/sensitive-memory";
import { createVaultBackupActions } from "./vault-backup-actions";
import { createVaultFolderActions } from "./vault-folder-actions";
import { createVaultItemActions } from "./vault-item-actions";
import { clearVaultRuntime } from "./vault-runtime";
import { createVaultMemoryReset } from "./vault-store-defaults";
import { createVaultSyncActions } from "./vault-sync-actions";
import type { VaultState } from "./vault-store-types";
import { createVaultUiActions } from "./vault-ui-actions";

export type { VaultSyncStatus, VaultState } from "./vault-store-types";

/** Composes focused Vault state actions around a single client-side Zustand store. */
export const useVaultStore = create<VaultState>((set, get) => {
  const context = { set, get };

  return {
    ...createVaultMemoryReset(),
    selectedFilter: "all",
    searchText: "",
    ...createVaultSyncActions(context),
    ...createVaultUiActions(context),
    ...createVaultItemActions(context),
    ...createVaultFolderActions(context),
    ...createVaultAttachmentActions(context),
    ...createVaultBackupActions(context),
  };
});

/** Removes decrypted vault state synchronously when the auth layer locks or signs out. */
export function clearVaultMemory(): void {
  clearVaultRuntime();
  useVaultStore.setState(createVaultMemoryReset());
}

registerSensitiveMemoryClearer(clearVaultMemory);
