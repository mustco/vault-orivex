import {
  type EncryptedAttachmentCreate,
  type SupabaseVaultRepository,
  VaultRevisionConflictError,
} from "@/features/vault/data/vault-repository";
import {
  createVaultRecordId,
  decryptAttachmentBytes,
  decryptAttachmentRecord,
  encryptAttachmentForUpload,
  type DecryptedVaultAttachment,
} from "@/features/vault/services/encrypted-vault";
import type { VaultItem } from "@/features/vault/model/item";

import { isActiveVaultRuntime, requireVaultRuntime } from "./vault-runtime";
import { reloadAfterConflict } from "./vault-sync-actions";
import type { VaultState, VaultStoreContext } from "./vault-store-types";

type FileSystemWritable = {
  write: (data: Uint8Array) => Promise<void>;
  close: () => Promise<void>;
  abort?: () => Promise<void>;
};

type FileSystemSaveHandle = {
  createWritable: () => Promise<FileSystemWritable>;
};

type SaveFilePickerWindow = Window & {
  showSaveFilePicker?: (options: { suggestedName: string }) => Promise<FileSystemSaveHandle>;
};

type AttachmentUploadRepository = Pick<
  SupabaseVaultRepository,
  "uploadAttachment" | "createAttachment" | "removeAttachments"
>;

type AttachmentDeleteRepository = Pick<SupabaseVaultRepository, "removeAttachments" | "purgeAttachment">;

export type EncryptedAttachmentUpload = EncryptedAttachmentCreate & {
  encryptedBlob: Blob;
};

/** Upload ciphertext before committing its encrypted metadata. */
export async function uploadAttachmentCiphertextAndMetadata(
  repository: AttachmentUploadRepository,
  upload: EncryptedAttachmentUpload,
) {
  await repository.uploadAttachment(upload.storagePath, upload.encryptedBlob);

  try {
    return await repository.createAttachment(upload);
  } catch (error) {
    await repository.removeAttachments([upload.storagePath]).catch(() => undefined);
    throw error;
  }
}

/** Storage is deleted first so a metadata failure leaves a retryable record rather than a billable orphan. */
export async function deleteAttachmentCiphertextAndMetadata(
  repository: AttachmentDeleteRepository,
  attachment: { id: string; revision: number; storagePath: string },
): Promise<void> {
  await repository.removeAttachments([attachment.storagePath]);
  await repository.purgeAttachment(attachment.id, attachment.revision);
}

async function saveDecryptedAttachment(
  attachment: DecryptedVaultAttachment,
  plaintext: Uint8Array,
): Promise<void> {
  const picker = (window as SaveFilePickerWindow).showSaveFilePicker;
  if (!picker) {
    throw new Error("Encrypted attachment download requires a browser with the File System Access API.");
  }

  const handle = await picker({ suggestedName: attachment.metadata.fileName });
  const writable = await handle.createWritable();
  try {
    await writable.write(plaintext);
    await writable.close();
  } catch (error) {
    await writable.abort?.();
    throw error;
  }
}

function attachToVaultItem(item: VaultItem, attachment: DecryptedVaultAttachment): VaultItem {
  const attachments = [
    ...(item.attachments ?? []).filter((current) => current.id !== attachment.attachment.id),
    attachment.attachment,
  ];
  return { ...item, attachments };
}

export function createVaultAttachmentActions(
  context: VaultStoreContext,
): Pick<VaultState, "uploadAttachments" | "downloadAttachment" | "deleteAttachment"> {
  const { get, set } = context;

  return {
    uploadAttachments: async (itemId, files) => {
      const activeRuntime = requireVaultRuntime();
      const item = get().items.find((current) => current.id === itemId);
      if (!item || item.deletedDate) {
        throw new Error("Attachments can only be added to an active vault item.");
      }

      for (const file of files) {
        const attachmentId = createVaultRecordId();
        const storagePath = `${activeRuntime.userId}/${attachmentId}.wvault`;
        const encrypted = await encryptAttachmentForUpload(
          file,
          activeRuntime.userId,
          attachmentId,
          activeRuntime.vaultKey,
        );
        try {
          const record = await uploadAttachmentCiphertextAndMetadata(activeRuntime.repository, {
            id: attachmentId,
            itemId,
            storagePath,
            encryptedMetadata: encrypted.encryptedMetadata,
            cryptoVersion: 1,
            encryptedBlob: encrypted.encryptedBlob,
          });
          if (!isActiveVaultRuntime(activeRuntime)) return;

          const decrypted = await decryptAttachmentRecord(
            record,
            activeRuntime.userId,
            activeRuntime.vaultKey,
          );
          set((state) => {
            const updatedItems = state.items.map((current) =>
              current.id === itemId ? attachToVaultItem(current, decrypted) : current,
            );
            return {
              attachmentsById: { ...state.attachmentsById, [attachmentId]: decrypted },
              items: updatedItems,
              ciphers: updatedItems,
              syncedRevision: Math.max(state.syncedRevision, decrypted.revision),
            };
          });
        } catch (error) {
          if (error instanceof VaultRevisionConflictError) await reloadAfterConflict(context, activeRuntime);
          throw error;
        }
      }
    },

    downloadAttachment: async (attachmentId) => {
      const activeRuntime = requireVaultRuntime();
      const attachment = get().attachmentsById[attachmentId];
      if (!attachment) throw new Error("Attachment metadata is no longer available.");

      const encryptedBlob = await activeRuntime.repository.downloadAttachment(attachment.storagePath);
      const plaintext = await decryptAttachmentBytes(
        encryptedBlob,
        activeRuntime.userId,
        attachmentId,
        activeRuntime.vaultKey,
      );
      try {
        await saveDecryptedAttachment(attachment, plaintext);
      } finally {
        plaintext.fill(0);
      }
    },

    deleteAttachment: async (attachmentId) => {
      const activeRuntime = requireVaultRuntime();
      const attachment = get().attachmentsById[attachmentId];
      if (!attachment) throw new Error("Attachment metadata is no longer available.");

      try {
        await deleteAttachmentCiphertextAndMetadata(activeRuntime.repository, {
          id: attachmentId,
          revision: attachment.revision,
          storagePath: attachment.storagePath,
        });
        if (!isActiveVaultRuntime(activeRuntime)) return;
        set((state) => {
          const attachmentsById = { ...state.attachmentsById };
          delete attachmentsById[attachmentId];
          const updatedItems = state.items.map((current) =>
            current.id === attachment.itemId
              ? {
                  ...current,
                  attachments: (current.attachments ?? []).filter(
                    (item) => item.id !== attachmentId,
                  ),
                }
              : current,
          );
          return { attachmentsById, items: updatedItems, ciphers: updatedItems };
        });
      } catch (error) {
        if (error instanceof VaultRevisionConflictError) await reloadAfterConflict(context, activeRuntime);
        throw error;
      }
    },
  };
}
