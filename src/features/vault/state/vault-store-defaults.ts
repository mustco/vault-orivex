import { ItemType } from "@/features/vault/model/item";

import type { VaultState } from "./vault-store-types";

/** Resets decrypted vault records plus UI state that may retain plaintext searches or labels. */
export function createVaultMemoryReset(): Pick<
  VaultState,
  | "items"
  | "ciphers"
  | "folders"
  | "itemRevisions"
  | "folderRevisions"
  | "attachmentsById"
  | "syncedRevision"
  | "syncStatus"
  | "syncError"
  | "selectedFilter"
  | "searchText"
  | "selectedItemIds"
  | "selectedCipherIds"
  | "activeItemModal"
  | "activeCipherModal"
  | "activeFolderModal"
> {
  return {
    items: [],
    ciphers: [],
    folders: [],
    itemRevisions: {},
    folderRevisions: {},
    attachmentsById: {},
    syncedRevision: 0,
    syncStatus: "idle",
    syncError: null,
    selectedFilter: "all",
    searchText: "",
    selectedItemIds: [],
    selectedCipherIds: [],
    activeItemModal: { isOpen: false, mode: "view", itemType: ItemType.Login, itemId: null, openId: 0 },
    activeCipherModal: { isOpen: false, mode: "view", cipherType: ItemType.Login, cipherId: null, openId: 0 },
    activeFolderModal: { isOpen: false, folder: null },
  };
}
