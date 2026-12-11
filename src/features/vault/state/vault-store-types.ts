import type { StoreApi } from "zustand";

import type { VaultKey } from "@/features/vault/crypto";
import type { SupabaseVaultRepository } from "@/features/vault/data/vault-repository";
import type { DecryptedVaultAttachment } from "@/features/vault/services/encrypted-vault";
import type { FolderView } from "@/features/vault/model/folder";
import type { ItemType, VaultItem } from "@/features/vault/model/item";

export type VaultSyncStatus = "idle" | "loading" | "ready" | "error";

export type VaultRuntime = {
  userId: string;
  vaultKey: VaultKey;
  repository: SupabaseVaultRepository;
};

export type VaultState = {
  items: VaultItem[];
  ciphers: VaultItem[]; // Compatibility alias
  folders: FolderView[];
  itemRevisions: Record<string, number>;
  folderRevisions: Record<string, number>;
  attachmentsById: Record<string, DecryptedVaultAttachment>;
  syncedRevision: number;
  syncStatus: VaultSyncStatus;
  syncError: string | null;
  selectedFilter: string;
  searchText: string;
  selectedItemIds: string[];
  selectedCipherIds: string[]; // Compatibility alias
  activeItemModal: {
    isOpen: boolean;
    mode: "view" | "edit" | "create";
    itemType?: ItemType;
    itemId?: string | null;
    openId?: number;
  };
  activeCipherModal: {
    isOpen: boolean;
    mode: "view" | "edit" | "create";
    cipherType?: ItemType;
    cipherId?: string | null;
    openId?: number;
  };
  activeFolderModal: {
    isOpen: boolean;
    folder?: FolderView | null;
  };
  bootstrapVault: (userId: string, vaultKey: VaultKey) => Promise<void>;
  syncVault: () => Promise<void>;
  retrySync: () => Promise<void>;
  setSearchText: (text: string) => void;
  setSelectedFilter: (filter: string) => void;
  toggleItemSelection: (id: string) => void;
  toggleCipherSelection: (id: string) => void;
  selectAllItems: (ids: string[]) => void;
  selectAllCiphers: (ids: string[]) => void;
  clearSelection: () => void;
  openItemModal: (mode: "view" | "edit" | "create", itemType?: ItemType, itemId?: string | null) => void;
  openCipherModal: (mode: "view" | "edit" | "create", cipherType?: ItemType, cipherId?: string | null) => void;
  closeItemModal: () => void;
  closeCipherModal: () => void;
  openFolderModal: (folder?: FolderView | null) => void;
  closeFolderModal: () => void;
  saveItem: (itemData: Partial<VaultItem>) => Promise<VaultItem>;
  saveCipher: (cipherData: Partial<VaultItem>) => Promise<VaultItem>;
  trashItem: (id: string) => Promise<void>;
  trashCipher: (id: string) => Promise<void>;
  restoreItem: (id: string) => Promise<void>;
  restoreCipher: (id: string) => Promise<void>;
  purgeItem: (id: string) => Promise<void>;
  purgeCipher: (id: string) => Promise<void>;
  emptyTrash: () => Promise<void>;
  toggleFavorite: (id: string) => Promise<void>;
  moveItemToFolder: (id: string, folderId: string | null) => Promise<void>;
  moveCipherToFolder: (id: string, folderId: string | null) => Promise<void>;
  batchTrash: (ids: string[]) => Promise<void>;
  batchRestore: (ids: string[]) => Promise<void>;
  batchPurge: (ids: string[]) => Promise<void>;
  batchMoveToFolder: (ids: string[], folderId: string | null) => Promise<void>;
  saveFolder: (name: string, id?: string) => Promise<FolderView>;
  deleteFolder: (id: string) => Promise<void>;
  reorderFolders: (orderedIds: string[]) => void;
  uploadAttachments: (itemId: string, files: File[]) => Promise<void>;
  downloadAttachment: (attachmentId: string) => Promise<void>;
  deleteAttachment: (attachmentId: string) => Promise<void>;
  createEncryptedBackup: (backupPassword: string) => Promise<Blob>;
  importEncryptedBackup: (file: File, backupPassword: string) => Promise<{ folders: number; items: number; attachments: number }>;
};

export type VaultStoreSet = StoreApi<VaultState>["setState"];
export type VaultStoreGet = () => VaultState;

export type VaultStoreContext = {
  set: VaultStoreSet;
  get: VaultStoreGet;
};
