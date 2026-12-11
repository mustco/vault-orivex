import "client-only";

import {
  DEFAULT_ARGON2ID_KDF_PARAMS,
  VaultCryptoError,
  createKdfSalt,
  createVaultKey,
  decryptVaultRecord,
  deriveKeyEncryptionKey,
  deserializeEncryptedEnvelope,
  destroySecret,
  encryptVaultRecord,
  serializeEncryptedEnvelope,
  unwrapBackupKey,
  wrapBackupKey,
  type Argon2idKdfParams,
  type EncryptedEnvelope,
  type VaultKey,
} from "@/features/vault/crypto";
import type { VaultItem } from "@/features/vault/model/item";
import type { FolderView } from "@/features/vault/model/folder";

const BACKUP_FORMAT = "web-vault-encrypted-backup";
const BACKUP_VERSION = 1;
export const MAX_ENCRYPTED_BACKUP_FILE_BYTES = 96 * 1024 * 1024;
const MAX_BACKUP_PLAINTEXT_BYTES = 64 * 1024 * 1024;
const MAX_BACKUP_FOLDERS = 2_000;
const MAX_BACKUP_ITEMS = 10_000;
const MAX_BACKUP_ATTACHMENTS = 100;
const MAX_ATTACHMENT_PLAINTEXT_BYTES = 16 * 1024 * 1024;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const encoder = new TextEncoder();
const decoder = new TextDecoder();

export type VaultBackupAttachment = {
  id: string;
  itemId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  bytes: Uint8Array;
};

export type ImportedVaultBackupAttachment = Omit<VaultBackupAttachment, "bytes"> & {
  data: Uint8Array;
};

export type ImportedVaultBackup = {
  folders: FolderView[];
  items: VaultItem[];
  attachments: ImportedVaultBackupAttachment[];
};

type BackupPayload = {
  version: typeof BACKUP_VERSION;
  exportedAt: string;
  folders: FolderView[];
  items: VaultItem[];
  attachments: Array<{
    id: string;
    itemId: string;
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    data: string;
  }>;
};

export type EncryptedVaultBackup = {
  format: typeof BACKUP_FORMAT;
  version: typeof BACKUP_VERSION;
  backupId: string;
  sourceUserId: string;
  createdAt: string;
  kdf: {
    algorithm: "argon2id";
    params: Argon2idKdfParams;
    salt: string;
  };
  wrappedBackupKey: EncryptedEnvelope;
  payload: EncryptedEnvelope;
};

function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function assertUuid(value: unknown): asserts value is string {
  if (typeof value !== "string" || !UUID_PATTERN.test(value)) {
    throw new VaultCryptoError("Encrypted backup has an invalid record identifier.");
  }
}

function assertBackupPassword(password: string): void {
  if (password.length < 12) {
    throw new VaultCryptoError("Backup password must contain at least 12 characters.");
  }
}

function encodeBase64Url(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

function decodeBase64Url(value: unknown): Uint8Array {
  if (typeof value !== "string" || value.length === 0 || !/^[A-Za-z0-9_-]+$/.test(value)) {
    throw new VaultCryptoError("Encrypted backup has invalid binary data.");
  }

  try {
    const padded = `${value.replaceAll("-", "+").replaceAll("_", "/")}${"=".repeat((4 - (value.length % 4)) % 4)}`;
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    return bytes;
  } catch {
    throw new VaultCryptoError("Encrypted backup has invalid binary data.");
  }
}

function sanitizeExportItem(item: VaultItem): VaultItem {
  const sanitized = { ...item };
  delete sanitized.attachments;
  return sanitized;
}

function parseFolder(value: unknown): FolderView {
  if (!isObject(value) || typeof value.id !== "string" || typeof value.name !== "string" || value.name.length === 0 || value.name.length > 255) {
    throw new VaultCryptoError("Encrypted backup has invalid folder data.");
  }
  assertUuid(value.id);
  return { id: value.id, name: value.name, revisionDate: typeof value.revisionDate === "string" ? value.revisionDate : undefined };
}

function parseItem(value: unknown): VaultItem {
  if (
    !isObject(value) ||
    typeof value.id !== "string" ||
    typeof value.name !== "string" ||
    value.name.length === 0 ||
    value.name.length > 1_024 ||
    typeof value.type !== "number" ||
    !Number.isInteger(value.type) ||
    value.type < 1 ||
    value.type > 5 ||
    typeof value.favorite !== "boolean" ||
    (value.folderId !== undefined && value.folderId !== null && typeof value.folderId !== "string")
  ) {
    throw new VaultCryptoError("Encrypted backup has invalid vault item data.");
  }
  assertUuid(value.id);
  if (typeof value.folderId === "string") assertUuid(value.folderId);

  const item = { ...(value as unknown as VaultItem) };
  delete item.attachments;
  return item;
}

function parseAttachment(value: unknown): ImportedVaultBackupAttachment {
  if (
    !isObject(value) ||
    typeof value.id !== "string" ||
    typeof value.itemId !== "string" ||
    typeof value.fileName !== "string" ||
    value.fileName.length === 0 ||
    value.fileName.length > 255 ||
    /[\x00-\x1f\\/:*?"<>|]/.test(value.fileName) ||
    typeof value.mimeType !== "string" ||
    !/^[A-Za-z0-9][A-Za-z0-9!#$&^_.+-]*\/[A-Za-z0-9][A-Za-z0-9!#$&^_.+-]*$/.test(value.mimeType) ||
    typeof value.sizeBytes !== "number" ||
    !Number.isSafeInteger(value.sizeBytes) ||
    value.sizeBytes < 0 ||
    value.sizeBytes > MAX_ATTACHMENT_PLAINTEXT_BYTES
  ) {
    throw new VaultCryptoError("Encrypted backup has invalid attachment data.");
  }
  assertUuid(value.id);
  assertUuid(value.itemId);
  const data = decodeBase64Url(value.data);
  if (data.length !== value.sizeBytes) throw new VaultCryptoError("Encrypted backup attachment size does not match.");
  return { id: value.id, itemId: value.itemId, fileName: value.fileName, mimeType: value.mimeType, sizeBytes: value.sizeBytes, data };
}

function parseBackupPayload(value: unknown): ImportedVaultBackup {
  if (
    !isObject(value) ||
    value.version !== BACKUP_VERSION ||
    typeof value.exportedAt !== "string" ||
    !Array.isArray(value.folders) ||
    !Array.isArray(value.items) ||
    !Array.isArray(value.attachments)
  ) {
    throw new VaultCryptoError("Unsupported encrypted backup payload.");
  }
  if (value.folders.length > MAX_BACKUP_FOLDERS || value.items.length > MAX_BACKUP_ITEMS || value.attachments.length > MAX_BACKUP_ATTACHMENTS) {
    throw new VaultCryptoError("Encrypted backup exceeds supported limits.");
  }

  const folders = value.folders.map(parseFolder);
  const items = value.items.map(parseItem);
  const attachments = value.attachments.map(parseAttachment);
  const itemIds = new Set(items.map((item) => item.id));
  const folderIds = new Set(folders.map((folder) => folder.id));
  if (
    folders.length !== folderIds.size ||
    items.length !== itemIds.size ||
    attachments.length !== new Set(attachments.map((attachment) => attachment.id)).size ||
    attachments.some((attachment) => !itemIds.has(attachment.itemId)) ||
    items.some((item) => item.folderId && !folderIds.has(item.folderId))
  ) {
    throw new VaultCryptoError("Encrypted backup contains invalid references.");
  }
  return { folders, items, attachments };
}

function parseEncryptedBackup(value: unknown): EncryptedVaultBackup {
  if (
    !isObject(value) ||
    value.format !== BACKUP_FORMAT ||
    value.version !== BACKUP_VERSION ||
    typeof value.backupId !== "string" ||
    typeof value.sourceUserId !== "string" ||
    typeof value.createdAt !== "string" ||
    !isObject(value.kdf) ||
    value.kdf.algorithm !== "argon2id" ||
    typeof value.kdf.salt !== "string"
  ) {
    throw new VaultCryptoError("Unsupported encrypted backup format.");
  }
  assertUuid(value.backupId);
  assertUuid(value.sourceUserId);

  try {
    return {
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      backupId: value.backupId,
      sourceUserId: value.sourceUserId,
      createdAt: value.createdAt,
      kdf: {
        algorithm: "argon2id",
        params: value.kdf.params as Argon2idKdfParams,
        salt: value.kdf.salt,
      },
      wrappedBackupKey: value.wrappedBackupKey as EncryptedEnvelope,
      payload: value.payload as EncryptedEnvelope,
    };
  } catch {
    throw new VaultCryptoError("Unsupported encrypted backup format.");
  }
}

export async function createEncryptedVaultBackup(
  backupPassword: string,
  userId: string,
  folders: FolderView[],
  items: VaultItem[],
  attachments: VaultBackupAttachment[],
): Promise<EncryptedVaultBackup> {
  assertBackupPassword(backupPassword);
  assertUuid(userId);
  if (folders.length > MAX_BACKUP_FOLDERS || items.length > MAX_BACKUP_ITEMS || attachments.length > MAX_BACKUP_ATTACHMENTS) {
    throw new VaultCryptoError("Encrypted backup exceeds supported limits.");
  }
  for (const attachment of attachments) {
    if (attachment.sizeBytes !== attachment.bytes.length || attachment.sizeBytes > MAX_ATTACHMENT_PLAINTEXT_BYTES) {
      throw new VaultCryptoError("Encrypted backup attachment size does not match.");
    }
  }

  const backupId = crypto.randomUUID();
  const salt = await createKdfSalt();
  const params = { ...DEFAULT_ARGON2ID_KDF_PARAMS };
  const keyEncryptionKey = await deriveKeyEncryptionKey(backupPassword, salt, params);
  const backupKey = await createVaultKey();

  try {
    const payload: BackupPayload = {
      version: BACKUP_VERSION,
      exportedAt: new Date().toISOString(),
      folders: folders.map((folder) => ({ ...folder })),
      items: items.map(sanitizeExportItem),
      attachments: attachments.map((attachment) => ({
        id: attachment.id,
        itemId: attachment.itemId,
        fileName: attachment.fileName,
        mimeType: attachment.mimeType,
        sizeBytes: attachment.sizeBytes,
        data: encodeBase64Url(attachment.bytes),
      })),
    };
    const plaintext = encoder.encode(JSON.stringify(payload));
    if (plaintext.length > MAX_BACKUP_PLAINTEXT_BYTES) {
      plaintext.fill(0);
      throw new VaultCryptoError("Encrypted backup exceeds supported limits.");
    }

    try {
      const [wrappedBackupKey, encryptedPayload] = await Promise.all([
        wrapBackupKey(backupKey, keyEncryptionKey, userId, backupId),
        encryptVaultRecord(plaintext, backupKey, { userId, recordId: backupId, recordType: "backup" }),
      ]);
      return {
        format: BACKUP_FORMAT,
        version: BACKUP_VERSION,
        backupId,
        sourceUserId: userId,
        createdAt: new Date().toISOString(),
        kdf: { algorithm: "argon2id", params, salt },
        wrappedBackupKey,
        payload: encryptedPayload,
      };
    } finally {
      plaintext.fill(0);
    }
  } finally {
    await destroySecret(backupKey);
    await destroySecret(keyEncryptionKey);
  }
}

export async function decryptEncryptedVaultBackup(
  serializedBackup: string,
  backupPassword: string,
): Promise<ImportedVaultBackup> {
  assertBackupPassword(backupPassword);
  if (serializedBackup.length > MAX_ENCRYPTED_BACKUP_FILE_BYTES) {
    throw new VaultCryptoError("Encrypted backup exceeds supported limits.");
  }

  let backup: EncryptedVaultBackup;
  try {
    backup = parseEncryptedBackup(JSON.parse(serializedBackup));
  } catch (error) {
    if (error instanceof VaultCryptoError) throw error;
    throw new VaultCryptoError("Encrypted backup is not valid JSON.");
  }

  const keyEncryptionKey = await deriveKeyEncryptionKey(backupPassword, backup.kdf.salt, backup.kdf.params);
  let backupKey: VaultKey | undefined;
  try {
    backupKey = await unwrapBackupKey(
      deserializeEncryptedEnvelope(serializeEncryptedEnvelope(backup.wrappedBackupKey)),
      keyEncryptionKey,
      backup.sourceUserId,
      backup.backupId,
    );
    const plaintext = await decryptVaultRecord(
      deserializeEncryptedEnvelope(serializeEncryptedEnvelope(backup.payload)),
      backupKey,
      { userId: backup.sourceUserId, recordId: backup.backupId, recordType: "backup" },
    );
    try {
      if (plaintext.length > MAX_BACKUP_PLAINTEXT_BYTES) {
        throw new VaultCryptoError("Encrypted backup exceeds supported limits.");
      }
      return parseBackupPayload(JSON.parse(decoder.decode(plaintext)));
    } finally {
      plaintext.fill(0);
    }
  } catch (error) {
    if (error instanceof VaultCryptoError) throw error;
    throw new VaultCryptoError("Unable to decrypt encrypted backup.");
  } finally {
    if (backupKey) await destroySecret(backupKey);
    await destroySecret(keyEncryptionKey);
  }
}

export function serializeEncryptedVaultBackup(backup: EncryptedVaultBackup): string {
  return JSON.stringify(backup);
}
