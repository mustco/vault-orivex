import { ItemType } from "@/features/vault/model/item";

import type { VaultState, VaultStoreContext } from "./vault-store-types";

export function createVaultUiActions(
  { get, set }: VaultStoreContext,
): Pick<
  VaultState,
  | "setSearchText"
  | "setSelectedFilter"
  | "toggleItemSelection"
  | "toggleCipherSelection"
  | "selectAllItems"
  | "selectAllCiphers"
  | "clearSelection"
  | "openItemModal"
  | "openCipherModal"
  | "closeItemModal"
  | "closeCipherModal"
  | "openFolderModal"
  | "closeFolderModal"
> {
  return {
    setSearchText: (searchText) => set({ searchText }),
    setSelectedFilter: (selectedFilter) =>
      set({ selectedFilter, selectedItemIds: [], selectedCipherIds: [] }),
    toggleItemSelection: (id) =>
      set((state) => {
        const updated = state.selectedItemIds.includes(id)
          ? state.selectedItemIds.filter((item) => item !== id)
          : [...state.selectedItemIds, id];
        return { selectedItemIds: updated, selectedCipherIds: updated };
      }),
    toggleCipherSelection: (id) => get().toggleItemSelection(id),
    selectAllItems: (ids) => set({ selectedItemIds: ids, selectedCipherIds: ids }),
    selectAllCiphers: (ids) => get().selectAllItems(ids),
    clearSelection: () => set({ selectedItemIds: [], selectedCipherIds: [] }),

    openItemModal: (mode, itemType = ItemType.Login, itemId = null) =>
      set((state) => ({
        activeItemModal: {
          isOpen: true,
          mode,
          itemType,
          itemId,
          openId: (state.activeItemModal.openId || 0) + 1,
        },
        activeCipherModal: {
          isOpen: true,
          mode,
          cipherType: itemType,
          cipherId: itemId,
          openId: (state.activeCipherModal.openId || 0) + 1,
        },
      })),
    openCipherModal: (mode, cipherType = ItemType.Login, cipherId = null) =>
      get().openItemModal(mode, cipherType, cipherId),
    closeItemModal: () =>
      set((state) => ({
        activeItemModal: {
          isOpen: false,
          mode: "view",
          itemType: ItemType.Login,
          itemId: null,
          openId: state.activeItemModal.openId || 0,
        },
        activeCipherModal: {
          isOpen: false,
          mode: "view",
          cipherType: ItemType.Login,
          cipherId: null,
          openId: state.activeCipherModal.openId || 0,
        },
      })),
    closeCipherModal: () => get().closeItemModal(),

    openFolderModal: (folder = null) => set({ activeFolderModal: { isOpen: true, folder } }),
    closeFolderModal: () => set({ activeFolderModal: { isOpen: false, folder: null } }),
  };
}
