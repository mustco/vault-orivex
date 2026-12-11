import { createVaultRecordId } from "@/features/vault/services/encrypted-vault";
import { ItemType, type VaultItem } from "@/features/vault/model/item";

import type { VaultStoreSet } from "./vault-store-types";

export function sortVaultItems(items: VaultItem[]): VaultItem[] {
  return [...items].sort(
    (left, right) => right.revisionDate?.localeCompare(left.revisionDate ?? "") ?? 0,
  );
}

export function completeItemSave(input: Partial<VaultItem>, current?: VaultItem): VaultItem {
  const id = current?.id ?? createVaultRecordId();
  const now = new Date().toISOString();
  const hasFolderAssignment = Object.prototype.hasOwnProperty.call(input, "folderId");

  return {
    ...current,
    ...input,
    id,
    type: input.type ?? current?.type ?? ItemType.Login,
    name: input.name ?? current?.name ?? "Untitled Item",
    favorite: input.favorite ?? current?.favorite ?? false,
    folderId: hasFolderAssignment ? input.folderId ?? null : current?.folderId ?? null,
    deletedDate: null,
    creationDate: current?.creationDate ?? now,
    revisionDate: now,
  };
}

export function replaceVaultItem(set: VaultStoreSet, item: VaultItem, revision: number): void {
  set((state) => {
    const existing = state.items.find((current) => current.id === item.id);
    const replacement = { ...item, attachments: existing?.attachments ?? [] };
    const updatedItems = sortVaultItems(
      existing
        ? state.items.map((current) => (current.id === item.id ? replacement : current))
        : [replacement, ...state.items],
    );
    return {
      items: updatedItems,
      ciphers: updatedItems,
      itemRevisions: { ...state.itemRevisions, [item.id]: revision },
      syncedRevision: Math.max(state.syncedRevision, revision),
      selectedItemIds: state.selectedItemIds.filter((id) => id !== item.id),
      selectedCipherIds: state.selectedCipherIds.filter((id) => id !== item.id),
    };
  });
}
