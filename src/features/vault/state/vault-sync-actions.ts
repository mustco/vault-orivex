import type { VaultBootstrap } from "@/features/vault/data/vault-repository";
import {
  decryptAttachmentRecord,
  decryptFolderRecord,
  decryptVaultItemRecord,
  type DecryptedVaultAttachment,
} from "@/features/vault/services/encrypted-vault";

import { applyFolderOrder, getStoredFolderOrder } from "./folder-order";
import { createVaultMemoryReset } from "./vault-store-defaults";
import { sortVaultItems } from "./vault-store-helpers";
import { beginVaultRuntime, isActiveVaultRuntime, requireVaultRuntime } from "./vault-runtime";
import type { VaultRuntime, VaultState, VaultStoreContext } from "./vault-store-types";

type DecryptedBootstrap = Pick<
  VaultState,
  | "items"
  | "ciphers"
  | "folders"
  | "itemRevisions"
  | "folderRevisions"
  | "attachmentsById"
  | "syncedRevision"
>;

// Focus and visibility events commonly arrive together when a mobile browser resumes.
// Keep those hints from starting duplicate ciphertext downloads and decrypt work.
let activeSync: { runtime: VaultRuntime; promise: Promise<void> } | null = null;
const DECRYPT_BATCH_SIZE = 32;

async function yieldToBrowser(): Promise<void> {
  await new Promise<void>((resolve) => setTimeout(resolve, 0));
}

/**
 * Sodium decrypts on the main thread. Yield between small batches so unlocking a
 * large vault does not monopolize touch, paint, and input processing.
 */
async function decryptInBatches<TInput, TOutput>(
  records: readonly TInput[],
  activeRuntime: VaultRuntime,
  decrypt: (record: TInput) => Promise<TOutput>,
): Promise<TOutput[] | null> {
  const decrypted: TOutput[] = [];

  for (let start = 0; start < records.length; start += DECRYPT_BATCH_SIZE) {
    if (!isActiveVaultRuntime(activeRuntime)) return null;

    const batch = await Promise.all(records.slice(start, start + DECRYPT_BATCH_SIZE).map(decrypt));
    decrypted.push(...batch);
    if (!isActiveVaultRuntime(activeRuntime)) return null;

    if (start + DECRYPT_BATCH_SIZE < records.length) await yieldToBrowser();
  }

  return decrypted;
}

async function decryptBootstrap(
  bootstrap: VaultBootstrap,
  activeRuntime: VaultRuntime,
): Promise<DecryptedBootstrap | null> {
  if (!bootstrap.profile) {
    throw new Error("Vault setup is incomplete. Return to the lock screen to finish setup.");
  }

  const [folders, items, attachments] = await Promise.all([
    decryptInBatches(bootstrap.folders, activeRuntime, (folder) =>
      decryptFolderRecord(folder, activeRuntime.userId, activeRuntime.vaultKey),
    ),
    decryptInBatches(bootstrap.items, activeRuntime, (item) =>
      decryptVaultItemRecord(item, activeRuntime.userId, activeRuntime.vaultKey),
    ),
    decryptInBatches(bootstrap.attachments, activeRuntime, (attachment) =>
      decryptAttachmentRecord(attachment, activeRuntime.userId, activeRuntime.vaultKey),
    ),
  ]);

  if (!folders || !items || !attachments || !isActiveVaultRuntime(activeRuntime)) return null;

  const attachmentsByItemId = new Map<string, DecryptedVaultAttachment[]>();
  for (const attachment of attachments) {
    const current = attachmentsByItemId.get(attachment.itemId) ?? [];
    current.push(attachment);
    attachmentsByItemId.set(attachment.itemId, current);
  }

  const activeFolders = folders
    .filter((_, index) => bootstrap.folders[index].deleted_at === null)
    .map(({ folder }) => folder);
  const storedFolderOrder = getStoredFolderOrder(activeRuntime.userId);
  const decryptedItems = sortVaultItems(
    items.map(({ item }) => ({
      ...item,
      attachments: attachmentsByItemId.get(item.id)?.map((attachment) => attachment.attachment) ?? [],
    })),
  );

  return {
    items: decryptedItems,
    ciphers: decryptedItems,
    folders: applyFolderOrder(activeFolders, storedFolderOrder),
    itemRevisions: Object.fromEntries(items.map(({ item, revision }) => [item.id, revision])),
    folderRevisions: Object.fromEntries(folders.map(({ folder, revision }) => [folder.id, revision])),
    attachmentsById: Object.fromEntries(
      attachments.map((attachment) => [attachment.attachment.id, attachment]),
    ),
    syncedRevision: Math.max(
      bootstrap.profile.account_revision,
      ...bootstrap.folders.map((folder) => folder.revision),
      ...bootstrap.items.map((item) => item.revision),
      ...bootstrap.attachments.map((attachment) => attachment.revision),
    ),
  };
}

export async function reloadVault(
  { set }: VaultStoreContext,
  activeRuntime: VaultRuntime,
): Promise<void> {
  const bootstrap = await activeRuntime.repository.getBootstrap();
  const decrypted = await decryptBootstrap(bootstrap, activeRuntime);
  if (!decrypted || !isActiveVaultRuntime(activeRuntime)) return;

  set({
    ...decrypted,
    selectedItemIds: [],
    selectedCipherIds: [],
    syncStatus: "ready",
    syncError: null,
  });
}

export async function reloadAfterConflict(
  context: VaultStoreContext,
  activeRuntime: VaultRuntime,
): Promise<void> {
  try {
    await reloadVault(context, activeRuntime);
  } catch {
    // The original conflict remains the useful error; never replace it with a background refresh failure.
  }
}

export function createVaultSyncActions(
  context: VaultStoreContext,
): Pick<VaultState, "bootstrapVault" | "syncVault" | "retrySync"> {
  const { get, set } = context;

  return {
    bootstrapVault: async (userId, vaultKey) => {
      const activeRuntime = beginVaultRuntime(userId, vaultKey);
      set({
        ...createVaultMemoryReset(),
        syncStatus: "loading",
        selectedFilter: "all",
        searchText: "",
      });

      try {
        await reloadVault(context, activeRuntime);
      } catch (error) {
        if (!isActiveVaultRuntime(activeRuntime)) return;
        set({
          ...createVaultMemoryReset(),
          syncStatus: "error",
          syncError: "We could not load your vault. Check your connection and try again.",
        });
        throw error;
      }
    },

    syncVault: async () => {
      const activeRuntime = requireVaultRuntime();
      if (activeSync?.runtime === activeRuntime) return activeSync.promise;

      const sync = (async () => {
        const changes = await activeRuntime.repository.getChanges(get().syncedRevision);
        if (!isActiveVaultRuntime(activeRuntime) || !changes || changes.length === 0) return;

        set({ syncStatus: "loading", syncError: null });
        try {
          await reloadVault(context, activeRuntime);
        } catch (error) {
          if (!isActiveVaultRuntime(activeRuntime)) return;
          set({
            syncStatus: "error",
            syncError: "We could not sync your vault. Check your connection and try again.",
          });
          throw error;
        }
      })();

      activeSync = { runtime: activeRuntime, promise: sync };
      try {
        await sync;
      } finally {
        if (activeSync?.promise === sync) activeSync = null;
      }
    },

    retrySync: async () => {
      const activeRuntime = requireVaultRuntime();
      set({ syncStatus: "loading", syncError: null });
      try {
        await reloadVault(context, activeRuntime);
      } catch (error) {
        if (!isActiveVaultRuntime(activeRuntime)) return;
        set({
          syncStatus: "error",
          syncError: "We could not load your vault. Check your connection and try again.",
        });
        throw error;
      }
    },
  };
}
