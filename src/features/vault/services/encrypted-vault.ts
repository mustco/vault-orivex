import "client-only";

import type { Database } from "@/infrastructure/supabase/database.types";
import {
  VaultCryptoError,
  decryptVaultRecord,
  deserializeEncryptedEnvelope,
  encryptVaultRecord,
  serializeEncryptedEnvelope,
  type VaultKey,
} from "@/features/vault/crypto";
import type { ItemAttachment, VaultItem } from "@/features/vault/model/item";
import { ItemType } from "@/features/vault/model/item";
import type { FolderView } from "@/features/vault/model/folder";

export type VaultFolderRecord = Database["public"]["Tables"]["vault_folders"]["Row"];
export type VaultItemRecord = Database["public"]["Tables"]["vault_items"]["Row"];
export type VaultAttachmentRecord = Database["public"]["Tables"]["vault_item_attachments"]["Row"];

export type DecryptedVaultFolder = {
  folder: FolderView;
  revision: number;
};

export type DecryptedVaultItem = {
  item: VaultItem;
  // Kept as alias to avoid breaking callers during refactor
  cipher: VaultItem;
  revision: number;
};

export type AttachmentMetadata = {
  version: 1;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
};

export type DecryptedVaultAttachment = {
  attachment: ItemAttachment;
  itemId: string;
  revision: number;
  storagePath: string;
  metadata: AttachmentMetadata;
};

export type EncryptedAttachmentUpload = {
  encryptedBlob: Blob;
  encryptedMetadata: string;
  metadata: AttachmentMetadata;
};

export class VaultDataIntegrityError extends Error {
  constructor() {
    super("Vault data could not be verified. Lock the vault and try again.");
    this.name = "VaultDataIntegrityError";
  }
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();
export const MAX_ATTACHMENT_PLAINTEXT_BYTES = 16 * 1024 * 1024;

const validItemTypes = new Set<number>([
  ItemType.Login,
  ItemType.SecureNote,
  ItemType.Card,
  ItemType.Identity,
  ItemType.Server,
]);

function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function parseVaultItemPayload(value: string, record: VaultItemRecord): VaultItem {
  try {
    const parsed: unknown = JSON.parse(value);
    if (
      !isObject(parsed) ||
      parsed.id !== record.id ||
      typeof parsed.name !== "string" ||
      parsed.name.length === 0 ||
      typeof parsed.type !== "number" ||
      !Number.isInteger(parsed.type) ||
      !validItemTypes.has(parsed.type) ||
      typeof parsed.favorite !== "boolean"
    ) {
      throw new VaultDataIntegrityError();
    }

    // Server timestamps and the opaque folder relation are authoritative metadata.
    const item = { ...(parsed as unknown as VaultItem) };
    return {
      ...item,
      id: record.id,
      folderId: record.folder_id,
      deletedDate: record.deleted_at,
      creationDate: record.created_at,
      revisionDate: record.updated_at,
    };
  } catch (error) {
    if (error instanceof VaultDataIntegrityError) throw error;
    throw new VaultDataIntegrityError();
  }
}

function createVaultItemPayload(item: VaultItem): string {
  // Preserve only encrypted domain data; server metadata is never trusted from plaintext JSON.
  const payload = { ...item };
  delete payload.deletedDate;
  delete payload.creationDate;
  delete payload.revisionDate;
  delete payload.attachments;
  return JSON.stringify(payload);
}

function assertAttachmentMetadata(value: unknown): asserts value is AttachmentMetadata {
  if (!isObject(value)) throw new VaultDataIntegrityError();

  const { version, fileName, mimeType, sizeBytes } = value;
  if (
    version !== 1 ||
    typeof fileName !== "string" ||
    fileName.length === 0 ||
    fileName.length > 255 ||
    /[\x00-\x1f\\/:*?"<>|]/.test(fileName) ||
    typeof mimeType !== "string" ||
    !/^[A-Za-z0-9][A-Za-z0-9!#$&^_.+-]*\/[A-Za-z0-9][A-Za-z0-9!#$&^_.+-]*$/.test(mimeType) ||
    typeof sizeBytes !== "number" ||
    !Number.isSafeInteger(sizeBytes) ||
    sizeBytes < 0 ||
    sizeBytes > MAX_ATTACHMENT_PLAINTEXT_BYTES
  ) {
    throw new VaultDataIntegrityError();
  }
}

function formatAttachmentSize(sizeBytes: number): string {
  if (sizeBytes < 1024) return `${sizeBytes} B`;
  if (sizeBytes < 1024 * 1024) return `${(sizeBytes / 1024).toFixed(1)} KB`;
  return `${(sizeBytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function createVaultRecordId(): string {
  if (typeof crypto === "undefined" || typeof crypto.randomUUID !== "function") {
    throw new Error("This browser cannot generate secure vault record identifiers.");
  }

  return crypto.randomUUID();
}

export async function encryptFolderName(
  name: string,
  userId: string,
  folderId: string,
  vaultKey: VaultKey,
): Promise<string> {
  const envelope = await encryptVaultRecord(encoder.encode(name), vaultKey, {
    userId,
    recordId: folderId,
    recordType: "folder",
  });
  return serializeEncryptedEnvelope(envelope);
}

export async function decryptFolderRecord(
  record: VaultFolderRecord,
  userId: string,
  vaultKey: VaultKey,
): Promise<DecryptedVaultFolder> {
  try {
    const plaintext = await decryptVaultRecord(
      deserializeEncryptedEnvelope(record.encrypted_name),
      vaultKey,
      { userId, recordId: record.id, recordType: "folder" },
    );
    const name = decoder.decode(plaintext);
    if (name.length === 0) throw new VaultDataIntegrityError();

    return {
      folder: { id: record.id, name, revisionDate: record.updated_at },
      revision: record.revision,
    };
  } catch (error) {
    if (error instanceof VaultDataIntegrityError) throw error;
    if (error instanceof VaultCryptoError) throw new VaultDataIntegrityError();
    throw error;
  }
}

export async function encryptVaultItemRecord(
  item: VaultItem,
  userId: string,
  vaultKey: VaultKey,
): Promise<string> {
  const envelope = await encryptVaultRecord(encoder.encode(createVaultItemPayload(item)), vaultKey, {
    userId,
    recordId: item.id,
    recordType: "item",
  });
  return serializeEncryptedEnvelope(envelope);
}

// Aliases for compatibility
export const encryptCipherRecord = encryptVaultItemRecord;

export async function decryptVaultItemRecord(
  record: VaultItemRecord,
  userId: string,
  vaultKey: VaultKey,
): Promise<DecryptedVaultItem> {
  try {
    const plaintext = await decryptVaultRecord(
      deserializeEncryptedEnvelope(record.encrypted_payload),
      vaultKey,
      { userId, recordId: record.id, recordType: "item" },
    );

    const item = parseVaultItemPayload(decoder.decode(plaintext), record);
    return {
      item,
      cipher: item,
      revision: record.revision,
    };
  } catch (error) {
    if (error instanceof VaultDataIntegrityError) throw error;
    if (error instanceof VaultCryptoError) throw new VaultDataIntegrityError();
    throw error;
  }
}

// Aliases for compatibility
export const decryptCipherRecord = decryptVaultItemRecord;

export async function encryptAttachmentMetadata(
  metadata: AttachmentMetadata,
  userId: string,
  attachmentId: string,
  vaultKey: VaultKey,
): Promise<string> {
  assertAttachmentMetadata(metadata);
  const envelope = await encryptVaultRecord(encoder.encode(JSON.stringify(metadata)), vaultKey, {
    userId,
    recordId: attachmentId,
    recordType: "attachment-metadata",
  });
  return serializeEncryptedEnvelope(envelope);
}

export async function decryptAttachmentMetadata(
  encryptedMetadata: string,
  userId: string,
  attachmentId: string,
  vaultKey: VaultKey,
): Promise<AttachmentMetadata> {
  try {
    const plaintext = await decryptVaultRecord(
      deserializeEncryptedEnvelope(encryptedMetadata),
      vaultKey,
      { userId, recordId: attachmentId, recordType: "attachment-metadata" },
    );
    const metadata: unknown = JSON.parse(decoder.decode(plaintext));
    assertAttachmentMetadata(metadata);
    return metadata;
  } catch (error) {
    if (error instanceof VaultDataIntegrityError) throw error;
    if (error instanceof VaultCryptoError) throw new VaultDataIntegrityError();
    throw new VaultDataIntegrityError();
  }
}

export async function encryptAttachmentForUpload(
  file: File,
  userId: string,
  attachmentId: string,
  vaultKey: VaultKey,
): Promise<EncryptedAttachmentUpload> {
  const mimeType = file.type || "application/octet-stream";
  const metadata: AttachmentMetadata = {
    version: 1,
    fileName: file.name,
    mimeType,
    sizeBytes: file.size,
  };
  assertAttachmentMetadata(metadata);

  const plaintext = new Uint8Array(await file.arrayBuffer());
  try {
    const [attachmentEnvelope, encryptedMetadata] = await Promise.all([
      encryptVaultRecord(plaintext, vaultKey, { userId, recordId: attachmentId, recordType: "attachment" }),
      encryptAttachmentMetadata(metadata, userId, attachmentId, vaultKey),
    ]);

    return {
      encryptedBlob: new Blob([serializeEncryptedEnvelope(attachmentEnvelope)], {
        type: "application/octet-stream",
      }),
      encryptedMetadata,
      metadata,
    };
  } finally {
    // The source bytes are no longer needed once authenticated ciphertext has been produced.
    plaintext.fill(0);
  }
}

export async function decryptAttachmentBytes(
  encryptedFile: Blob,
  userId: string,
  attachmentId: string,
  vaultKey: VaultKey,
): Promise<Uint8Array> {
  try {
    const serializedEnvelope = await encryptedFile.text();
    return await decryptVaultRecord(
      deserializeEncryptedEnvelope(serializedEnvelope),
      vaultKey,
      { userId, recordId: attachmentId, recordType: "attachment" },
    );
  } catch (error) {
    if (error instanceof VaultCryptoError) throw new VaultDataIntegrityError();
    throw error;
  }
}

export async function decryptAttachmentRecord(
  record: VaultAttachmentRecord,
  userId: string,
  vaultKey: VaultKey,
): Promise<DecryptedVaultAttachment> {
  const metadata = await decryptAttachmentMetadata(record.encrypted_metadata, userId, record.id, vaultKey);
  return {
    attachment: {
      id: record.id,
      fileName: metadata.fileName,
      size: String(metadata.sizeBytes),
      sizeName: formatAttachmentSize(metadata.sizeBytes),
    },
    itemId: record.item_id,
    revision: record.revision,
    storagePath: record.storage_path,
    metadata,
  };
}
