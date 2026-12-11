import { VaultRevisionConflictError } from "@/features/vault/data/vault-repository";
import {
  decryptVaultItemRecord,
  encryptVaultItemRecord,
  type VaultItemRecord,
} from "@/features/vault/services/encrypted-vault";
import { completeItemSave, replaceVaultItem } from "./vault-store-helpers";
import { isActiveVaultRuntime, requireVaultRuntime } from "./vault-runtime";
import { reloadAfterConflict } from "./vault-sync-actions";
import type { VaultState, VaultStoreContext } from "./vault-store-types";

export function createVaultItemActions(
  context: VaultStoreContext,
): Pick<
  VaultState,
  | "saveItem"
  | "saveCipher"
  | "trashItem"
  | "trashCipher"
  | "restoreItem"
  | "restoreCipher"
  | "purgeItem"
  | "purgeCipher"
  | "emptyTrash"
  | "toggleFavorite"
  | "moveItemToFolder"
  | "moveCipherToFolder"
  | "batchTrash"
  | "batchRestore"
  | "batchPurge"
  | "batchMoveToFolder"
> {
  const { get, set } = context;

  return {
    saveItem: async (itemData) => {
      const activeRuntime = requireVaultRuntime();
      const current = itemData.id ? get().items.find((item) => item.id === itemData.id) : undefined;
      const item = completeItemSave(itemData, current);
      const expectedRevision = current ? get().itemRevisions[item.id] : null;

      try {
        const encryptedPayload = await encryptVaultItemRecord(
          item,
          activeRuntime.userId,
          activeRuntime.vaultKey,
        );
        const record = await activeRuntime.repository.upsertItem({
          id: item.id,
          expectedRevision,
          folderId: item.folderId ?? null,
          encryptedPayload,
          cryptoVersion: 1,
        });
        if (!isActiveVaultRuntime(activeRuntime)) {
          throw new Error("Vault was locked before the item could be saved.");
        }

        const decrypted = await decryptVaultItemRecord(
          record as VaultItemRecord,
          activeRuntime.userId,
          activeRuntime.vaultKey,
        );
        replaceVaultItem(set, decrypted.item, decrypted.revision);
        return decrypted.item;
      } catch (error) {
        if (error instanceof VaultRevisionConflictError) await reloadAfterConflict(context, activeRuntime);
        throw error;
      }
    },

    saveCipher: async (cipherData) => get().saveItem(cipherData),

    trashItem: async (id) => {
      const activeRuntime = requireVaultRuntime();
      const revision = get().itemRevisions[id];
      if (revision === undefined) throw new Error("Vault item is no longer available.");

      try {
        const record = await activeRuntime.repository.setItemDeleted(id, revision, true);
        if (!isActiveVaultRuntime(activeRuntime)) return;
        const decrypted = await decryptVaultItemRecord(
          record as VaultItemRecord,
          activeRuntime.userId,
          activeRuntime.vaultKey,
        );
        replaceVaultItem(set, decrypted.item, decrypted.revision);
      } catch (error) {
        if (error instanceof VaultRevisionConflictError) await reloadAfterConflict(context, activeRuntime);
        throw error;
      }
    },

    trashCipher: async (id) => get().trashItem(id),

    restoreItem: async (id) => {
      const activeRuntime = requireVaultRuntime();
      const revision = get().itemRevisions[id];
      if (revision === undefined) throw new Error("Vault item is no longer available.");

      try {
        const record = await activeRuntime.repository.setItemDeleted(id, revision, false);
        if (!isActiveVaultRuntime(activeRuntime)) return;
        const decrypted = await decryptVaultItemRecord(
          record as VaultItemRecord,
          activeRuntime.userId,
          activeRuntime.vaultKey,
        );
        replaceVaultItem(set, decrypted.item, decrypted.revision);

        // A folder may have been deleted while an item was in trash; restore it to the root safely.
        if (decrypted.item.folderId && !get().folders.some((folder) => folder.id === decrypted.item.folderId)) {
          await get().moveItemToFolder(decrypted.item.id, null);
        }
      } catch (error) {
        if (error instanceof VaultRevisionConflictError) await reloadAfterConflict(context, activeRuntime);
        throw error;
      }
    },

    restoreCipher: async (id) => get().restoreItem(id),

    purgeItem: async (id) => {
      const activeRuntime = requireVaultRuntime();
      const revision = get().itemRevisions[id];
      if (revision === undefined) throw new Error("Vault item is no longer available.");

      try {
        for (const attachment of Object.values(get().attachmentsById).filter((item) => item.itemId === id)) {
          await get().deleteAttachment(attachment.attachment.id);
        }
        await activeRuntime.repository.purgeItem(id, revision);
        if (!isActiveVaultRuntime(activeRuntime)) return;
        set((state) => {
          const itemRevisions = { ...state.itemRevisions };
          delete itemRevisions[id];
          const remainingItems = state.items.filter((item) => item.id !== id);
          return {
            items: remainingItems,
            ciphers: remainingItems,
            itemRevisions,
            selectedItemIds: state.selectedItemIds.filter((selectedId) => selectedId !== id),
            selectedCipherIds: state.selectedCipherIds.filter((selectedId) => selectedId !== id),
          };
        });
      } catch (error) {
        if (error instanceof VaultRevisionConflictError) await reloadAfterConflict(context, activeRuntime);
        throw error;
      }
    },

    purgeCipher: async (id) => get().purgeItem(id),

    emptyTrash: async () => {
      const trashedIds = get()
        .items.filter((item) => Boolean(item.deletedDate))
        .map((item) => item.id);
      for (const id of trashedIds) await get().purgeItem(id);
    },

    toggleFavorite: async (id) => {
      const item = get().items.find((current) => current.id === id);
      if (!item) throw new Error("Vault item is no longer available.");
      await get().saveItem({ ...item, favorite: !item.favorite });
    },

    moveItemToFolder: async (id, folderId) => {
      const item = get().items.find((current) => current.id === id);
      if (!item) throw new Error("Vault item is no longer available.");
      await get().saveItem({ ...item, folderId });
    },

    moveCipherToFolder: async (id, folderId) => get().moveItemToFolder(id, folderId),

    batchTrash: async (ids) => {
      for (const id of ids) await get().trashItem(id);
    },
    batchRestore: async (ids) => {
      for (const id of ids) await get().restoreItem(id);
    },
    batchPurge: async (ids) => {
      for (const id of ids) await get().purgeItem(id);
    },
    batchMoveToFolder: async (ids, folderId) => {
      for (const id of ids) await get().moveItemToFolder(id, folderId);
    },
  };
}
