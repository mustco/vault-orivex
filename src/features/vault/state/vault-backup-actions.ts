import {
  createEncryptedVaultBackup,
  decryptEncryptedVaultBackup,
  MAX_ENCRYPTED_BACKUP_FILE_BYTES,
  serializeEncryptedVaultBackup,
  type ImportedVaultBackup,
  type VaultBackupAttachment,
} from "@/features/vault/services/encrypted-backup";
import {
  decryptAttachmentBytes,
  type DecryptedVaultAttachment,
} from "@/features/vault/services/encrypted-vault";

import { isActiveVaultRuntime, requireVaultRuntime } from "./vault-runtime";
import type { VaultRuntime, VaultState, VaultStoreContext } from "./vault-store-types";

async function downloadAttachmentForBackup(
  attachment: DecryptedVaultAttachment,
  activeRuntime: VaultRuntime,
): Promise<VaultBackupAttachment> {
  const encryptedBlob = await activeRuntime.repository.downloadAttachment(attachment.storagePath);
  const bytes = await decryptAttachmentBytes(
    encryptedBlob,
    activeRuntime.userId,
    attachment.attachment.id,
    activeRuntime.vaultKey,
  );
  return {
    id: attachment.attachment.id,
    itemId: attachment.itemId,
    fileName: attachment.metadata.fileName,
    mimeType: attachment.metadata.mimeType,
    sizeBytes: attachment.metadata.sizeBytes,
    bytes,
  };
}

async function importVerifiedBackup(
  backup: ImportedVaultBackup,
  context: VaultStoreContext,
): Promise<{ folders: number; items: number; attachments: number }> {
  const { get } = context;
  const folderIdMap = new Map<string, string>();
  const itemIdMap = new Map<string, string>();
  let foldersCreated = 0;
  let itemsCreated = 0;
  let attachmentsCreated = 0;

  try {
    for (const folder of backup.folders) {
      const created = await get().saveFolder(folder.name);
      folderIdMap.set(folder.id, created.id);
      foldersCreated += 1;
    }

    for (const item of backup.items) {
      const created = await get().saveItem({
        ...item,
        id: undefined,
        folderId: item.folderId ? folderIdMap.get(item.folderId) ?? null : null,
        attachments: undefined,
        deletedDate: null,
      });
      itemIdMap.set(item.id, created.id);
      itemsCreated += 1;
    }

    for (const attachment of backup.attachments) {
      const targetItemId = itemIdMap.get(attachment.itemId);
      if (!targetItemId) throw new Error("Encrypted backup attachment has no imported parent item.");
      const fileData = new Uint8Array(attachment.data.length);
      fileData.set(attachment.data);
      const file = new File([fileData.buffer], attachment.fileName, { type: attachment.mimeType });
      await get().uploadAttachments(targetItemId, [file]);
      attachmentsCreated += 1;
    }

    return { folders: foldersCreated, items: itemsCreated, attachments: attachmentsCreated };
  } finally {
    for (const attachment of backup.attachments) attachment.data.fill(0);
  }
}

export function createVaultBackupActions(
  context: VaultStoreContext,
): Pick<VaultState, "createEncryptedBackup" | "importEncryptedBackup"> {
  const { get } = context;

  return {
    createEncryptedBackup: async (backupPassword) => {
      const activeRuntime = requireVaultRuntime();
      const activeItems = get().items.filter((item) => !item.deletedDate);
      const activeItemIds = new Set(activeItems.map((item) => item.id));
      const attachmentRecords = Object.values(get().attachmentsById).filter((attachment) =>
        activeItemIds.has(attachment.itemId),
      );
      const attachments: VaultBackupAttachment[] = [];

      try {
        for (const attachment of attachmentRecords) {
          attachments.push(await downloadAttachmentForBackup(attachment, activeRuntime));
        }
        if (!isActiveVaultRuntime(activeRuntime)) {
          throw new Error("Vault was locked before encrypted backup could be created.");
        }

        const backup = await createEncryptedVaultBackup(
          backupPassword,
          activeRuntime.userId,
          get().folders,
          activeItems,
          attachments,
        );
        return new Blob([serializeEncryptedVaultBackup(backup)], { type: "application/json" });
      } finally {
        for (const attachment of attachments) attachment.bytes.fill(0);
      }
    },

    importEncryptedBackup: async (file, backupPassword) => {
      const activeRuntime = requireVaultRuntime();
      if (file.size > MAX_ENCRYPTED_BACKUP_FILE_BYTES) {
        throw new Error("Encrypted backup exceeds supported limits.");
      }
      const serializedBackup = await file.text();
      const backup = await decryptEncryptedVaultBackup(serializedBackup, backupPassword);
      if (!isActiveVaultRuntime(activeRuntime)) {
        for (const attachment of backup.attachments) attachment.data.fill(0);
        throw new Error("Vault was locked before encrypted backup could be imported.");
      }
      return importVerifiedBackup(backup, context);
    },
  };
}
