import { VaultRevisionConflictError } from "@/features/vault/data/vault-repository";
import {
  createVaultRecordId,
  decryptFolderRecord,
  encryptFolderName,
} from "@/features/vault/services/encrypted-vault";
import type { FolderView } from "@/features/vault/model/folder";

import { saveStoredFolderOrder } from "./folder-order";
import { getVaultRuntime, isActiveVaultRuntime, requireVaultRuntime } from "./vault-runtime";
import { reloadAfterConflict } from "./vault-sync-actions";
import type { VaultState, VaultStoreContext } from "./vault-store-types";

export function createVaultFolderActions(
  context: VaultStoreContext,
): Pick<VaultState, "saveFolder" | "deleteFolder" | "reorderFolders"> {
  const { get, set } = context;

  return {
    saveFolder: async (name, id) => {
      const activeRuntime = requireVaultRuntime();
      const current = id ? get().folders.find((folder) => folder.id === id) : undefined;
      const folderId = current?.id ?? createVaultRecordId();
      const expectedRevision = current ? get().folderRevisions[folderId] : null;

      try {
        const encryptedName = await encryptFolderName(
          name,
          activeRuntime.userId,
          folderId,
          activeRuntime.vaultKey,
        );
        const record = await activeRuntime.repository.upsertFolder({
          id: folderId,
          expectedRevision,
          encryptedName,
          cryptoVersion: 1,
        });
        if (!isActiveVaultRuntime(activeRuntime)) {
          throw new Error("Vault was locked before the folder could be saved.");
        }

        const decrypted = await decryptFolderRecord(
          record,
          activeRuntime.userId,
          activeRuntime.vaultKey,
        );
        set((state) => {
          const exists = state.folders.some((folder) => folder.id === decrypted.folder.id);
          const updatedFolders = exists
            ? state.folders.map((folder) =>
                folder.id === decrypted.folder.id ? decrypted.folder : folder,
              )
            : [...state.folders, decrypted.folder];
          if (!exists) {
            saveStoredFolderOrder(
              activeRuntime.userId,
              updatedFolders.map((folder) => folder.id),
            );
          }
          return {
            folders: updatedFolders,
            folderRevisions: { ...state.folderRevisions, [decrypted.folder.id]: decrypted.revision },
            syncedRevision: Math.max(state.syncedRevision, decrypted.revision),
          };
        });
        return decrypted.folder;
      } catch (error) {
        if (error instanceof VaultRevisionConflictError) await reloadAfterConflict(context, activeRuntime);
        throw error;
      }
    },

    deleteFolder: async (id) => {
      const activeRuntime = requireVaultRuntime();
      const revision = get().folderRevisions[id];
      if (revision === undefined) throw new Error("Vault folder is no longer available.");

      try {
        // The schema uses a soft-deleted folder, so remove active item assignments before its tombstone.
        for (const item of get().items.filter((current) => current.folderId === id && !current.deletedDate)) {
          await get().moveItemToFolder(item.id, null);
        }
        const record = await activeRuntime.repository.deleteFolder(id, revision);
        if (!isActiveVaultRuntime(activeRuntime)) return;
        set((state) => {
          const folderRevisions = { ...state.folderRevisions };
          delete folderRevisions[id];
          const remainingFolders = state.folders.filter((folder) => folder.id !== id);
          saveStoredFolderOrder(
            activeRuntime.userId,
            remainingFolders.map((folder) => folder.id),
          );
          return {
            folders: remainingFolders,
            folderRevisions,
            syncedRevision: Math.max(state.syncedRevision, record.revision),
          };
        });
      } catch (error) {
        if (error instanceof VaultRevisionConflictError) await reloadAfterConflict(context, activeRuntime);
        throw error;
      }
    },

    reorderFolders: (orderedIds) => {
      const activeRuntime = getVaultRuntime();
      const idMap = new Map(get().folders.map((folder) => [folder.id, folder]));
      const reordered: FolderView[] = [];

      for (const id of orderedIds) {
        const folder = idMap.get(id);
        if (folder) {
          reordered.push(folder);
          idMap.delete(id);
        }
      }
      for (const remaining of idMap.values()) {
        reordered.push(remaining);
      }

      saveStoredFolderOrder(
        activeRuntime?.userId,
        reordered.map((folder) => folder.id),
      );
      set({ folders: reordered });
    },
  };
}
