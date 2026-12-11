import "client-only";

import type { Sodium } from "./sodium-runtime";

const VAULT_CRYPTO_VERSION = 1;
const KDF_ALGORITHM = "argon2id";
const AEAD_ALGORITHM = "xchacha20poly1305-ietf";
const KEY_BYTES = 32;
const KDF_SALT_BYTES = 16;
const NONCE_BYTES = 24;
const MIN_MASTER_PASSWORD_LENGTH = 12;
const MIN_MEMORY_KIB = 64 * 1024;
const MAX_MEMORY_KIB = 256 * 1024;
const MIN_ITERATIONS = 3;
const MAX_ITERATIONS = 10;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

let sodiumPromise: Promise<Sodium> | null = null;

declare const vaultKeyBrand: unique symbol;
declare const keyEncryptionKeyBrand: unique symbol;

export type VaultKey = Uint8Array & { readonly [vaultKeyBrand]: "VaultKey" };
export type KeyEncryptionKey = Uint8Array & { readonly [keyEncryptionKeyBrand]: "KeyEncryptionKey" };

export type Argon2idKdfParams = {
  memoryKiB: number;
  iterations: number;
  parallelism: 1;
};

export type EncryptedEnvelope = {
  version: typeof VAULT_CRYPTO_VERSION;
  algorithm: typeof AEAD_ALGORITHM;
  nonce: string;
  ciphertext: string;
};

export type VaultRecordType =
  | "item"
  | "folder"
  | "attachment"
  | "attachment-metadata"
  | "backup"
  | "backup-key";

export type VaultRecordContext = {
  userId: string;
  recordId: string;
  recordType: VaultRecordType;
};

export type VaultProfileCrypto = {
  cryptoVersion: typeof VAULT_CRYPTO_VERSION;
  kdfAlgorithm: typeof KDF_ALGORITHM;
  kdfParams: Argon2idKdfParams;
  kdfSalt: string;
  wrappedVaultKey: string;
};

export type NewVaultCrypto = {
  profile: VaultProfileCrypto;
  vaultKey: VaultKey;
};

export class VaultCryptoError extends Error {
  constructor(message = "Vault cryptographic operation failed.") {
    super(message);
    this.name = "VaultCryptoError";
  }
}

export const DEFAULT_ARGON2ID_KDF_PARAMS: Readonly<Argon2idKdfParams> = Object.freeze({
  memoryKiB: MIN_MEMORY_KIB,
  iterations: MIN_ITERATIONS,
  // libsodium's crypto_pwhash API deliberately does not expose lane selection.
  parallelism: 1,
});

async function getSodium(): Promise<Sodium> {
  sodiumPromise ??= import("./sodium-runtime").then(({ getSodiumRuntime }) => getSodiumRuntime());
  return sodiumPromise;
}

function assertUuid(value: string, field: string): void {
  if (!UUID_PATTERN.test(value)) {
    throw new VaultCryptoError(`${field} must be a UUID.`);
  }
}

function assertMasterPassword(masterPassword: string): void {
  if (masterPassword.length < MIN_MASTER_PASSWORD_LENGTH) {
    throw new VaultCryptoError(
      `Master Password must contain at least ${MIN_MASTER_PASSWORD_LENGTH} characters.`,
    );
  }
}

function assertKeyLength(key: Uint8Array, keyName: string): void {
  if (!(key instanceof Uint8Array) || key.length !== KEY_BYTES) {
    throw new VaultCryptoError(`${keyName} must be exactly ${KEY_BYTES} bytes.`);
  }
}

function encodeBase64Url(value: Uint8Array, sodiumInstance: Sodium): string {
  return sodiumInstance.to_base64(value, sodiumInstance.base64_variants.URLSAFE_NO_PADDING);
}

function decodeBase64Url(value: string, field: string, sodiumInstance: Sodium): Uint8Array {
  if (typeof value !== "string" || value.length === 0 || !/^[A-Za-z0-9_-]+$/.test(value)) {
    throw new VaultCryptoError(`${field} must be unpadded base64url.`);
  }

  try {
    return sodiumInstance.from_base64(value, sodiumInstance.base64_variants.URLSAFE_NO_PADDING);
  } catch {
    throw new VaultCryptoError(`${field} is not valid base64url.`);
  }
}

function assertExactLength(value: Uint8Array, expectedLength: number, field: string): void {
  if (value.length !== expectedLength) {
    throw new VaultCryptoError(`${field} has an invalid length.`);
  }
}

function createAad(context: VaultRecordContext): string {
  assertUuid(context.userId, "userId");
  assertUuid(context.recordId, "recordId");
  return `web-vault:v${VAULT_CRYPTO_VERSION}:${context.recordType}:${context.userId}:${context.recordId}`;
}

function createWrappedVaultKeyAad(userId: string): string {
  assertUuid(userId, "userId");
  return `web-vault:v${VAULT_CRYPTO_VERSION}:profile:${userId}:wrapped-vault-key`;
}

function assertEnvelope(value: unknown): asserts value is EncryptedEnvelope {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new VaultCryptoError("Encrypted envelope must be an object.");
  }

  const envelope = value as Record<string, unknown>;
  if (
    envelope.version !== VAULT_CRYPTO_VERSION ||
    envelope.algorithm !== AEAD_ALGORITHM ||
    typeof envelope.nonce !== "string" ||
    typeof envelope.ciphertext !== "string"
  ) {
    throw new VaultCryptoError("Unsupported encrypted envelope.");
  }
}

function validateArgon2idKdfParams(input: unknown): Argon2idKdfParams {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new VaultCryptoError("Invalid Argon2id parameters.");
  }

  const params = input as Record<string, unknown>;
  const { memoryKiB, iterations, parallelism } = params;
  if (
    typeof memoryKiB !== "number" ||
    !Number.isInteger(memoryKiB) ||
    memoryKiB < MIN_MEMORY_KIB ||
    memoryKiB > MAX_MEMORY_KIB ||
    typeof iterations !== "number" ||
    !Number.isInteger(iterations) ||
    iterations < MIN_ITERATIONS ||
    iterations > MAX_ITERATIONS ||
    parallelism !== 1
  ) {
    throw new VaultCryptoError("Unsupported Argon2id parameters.");
  }

  return { memoryKiB, iterations, parallelism };
}

async function encryptWithKey(
  plaintext: Uint8Array,
  key: Uint8Array,
  aad: string,
): Promise<EncryptedEnvelope> {
  const sodiumInstance = await getSodium();
  assertKeyLength(key, "Encryption key");

  const nonce = sodiumInstance.randombytes_buf(NONCE_BYTES);
  const ciphertext = sodiumInstance.crypto_aead_xchacha20poly1305_ietf_encrypt(
    plaintext,
    aad,
    null,
    nonce,
    key,
  );

  return {
    version: VAULT_CRYPTO_VERSION,
    algorithm: AEAD_ALGORITHM,
    nonce: encodeBase64Url(nonce, sodiumInstance),
    ciphertext: encodeBase64Url(ciphertext, sodiumInstance),
  };
}

async function decryptWithKey(
  encryptedEnvelope: EncryptedEnvelope,
  key: Uint8Array,
  aad: string,
): Promise<Uint8Array> {
  const sodiumInstance = await getSodium();
  assertKeyLength(key, "Decryption key");

  try {
    assertEnvelope(encryptedEnvelope);
    const nonce = decodeBase64Url(encryptedEnvelope.nonce, "Envelope nonce", sodiumInstance);
    const ciphertext = decodeBase64Url(
      encryptedEnvelope.ciphertext,
      "Envelope ciphertext",
      sodiumInstance,
    );
    assertExactLength(nonce, NONCE_BYTES, "Envelope nonce");

    return sodiumInstance.crypto_aead_xchacha20poly1305_ietf_decrypt(
      null,
      ciphertext,
      aad,
      nonce,
      key,
    );
  } catch {
    // Do not distinguish a malformed envelope, incorrect key, or mismatched AAD.
    throw new VaultCryptoError("Unable to decrypt vault data.");
  }
}

export function serializeEncryptedEnvelope(envelope: EncryptedEnvelope): string {
  assertEnvelope(envelope);
  return JSON.stringify(envelope);
}

export function deserializeEncryptedEnvelope(serializedEnvelope: string): EncryptedEnvelope {
  if (typeof serializedEnvelope !== "string" || serializedEnvelope.length === 0) {
    throw new VaultCryptoError("Encrypted envelope must be a JSON string.");
  }

  try {
    const envelope: unknown = JSON.parse(serializedEnvelope);
    assertEnvelope(envelope);
    return envelope;
  } catch (error) {
    if (error instanceof VaultCryptoError) throw error;
    throw new VaultCryptoError("Encrypted envelope is not valid JSON.");
  }
}

export async function deriveKeyEncryptionKey(
  masterPassword: string,
  kdfSalt: string,
  kdfParams: Argon2idKdfParams,
): Promise<KeyEncryptionKey> {
  assertMasterPassword(masterPassword);
  const sodiumInstance = await getSodium();
  const params = validateArgon2idKdfParams(kdfParams);
  const salt = decodeBase64Url(kdfSalt, "KDF salt", sodiumInstance);
  assertExactLength(salt, KDF_SALT_BYTES, "KDF salt");

  const passwordBytes = sodiumInstance.from_string(masterPassword);
  try {
    return sodiumInstance.crypto_pwhash(
      KEY_BYTES,
      passwordBytes,
      salt,
      params.iterations,
      params.memoryKiB * 1024,
      sodiumInstance.crypto_pwhash_ALG_ARGON2ID13,
    ) as KeyEncryptionKey;
  } finally {
    sodiumInstance.memzero(passwordBytes);
  }
}

export async function createVaultKey(): Promise<VaultKey> {
  const sodiumInstance = await getSodium();
  return sodiumInstance.randombytes_buf(KEY_BYTES) as VaultKey;
}

/** Creates a fresh Argon2id salt for independent encrypted exports. */
export async function createKdfSalt(): Promise<string> {
  const sodiumInstance = await getSodium();
  return encodeBase64Url(sodiumInstance.randombytes_buf(KDF_SALT_BYTES), sodiumInstance);
}

export async function destroySecret(secret: Uint8Array): Promise<void> {
  const sodiumInstance = await getSodium();
  sodiumInstance.memzero(secret);
}

export async function wrapVaultKey(
  vaultKey: VaultKey,
  keyEncryptionKey: KeyEncryptionKey,
  userId: string,
): Promise<EncryptedEnvelope> {
  assertKeyLength(vaultKey, "Vault Key");
  assertKeyLength(keyEncryptionKey, "Key Encryption Key");
  return encryptWithKey(vaultKey, keyEncryptionKey, createWrappedVaultKeyAad(userId));
}

export async function unwrapVaultKey(
  wrappedVaultKey: EncryptedEnvelope,
  keyEncryptionKey: KeyEncryptionKey,
  userId: string,
): Promise<VaultKey> {
  assertKeyLength(keyEncryptionKey, "Key Encryption Key");
  const vaultKey = await decryptWithKey(
    wrappedVaultKey,
    keyEncryptionKey,
    createWrappedVaultKeyAad(userId),
  );
  assertExactLength(vaultKey, KEY_BYTES, "Unwrapped Vault Key");
  return vaultKey as VaultKey;
}

export async function wrapBackupKey(
  backupKey: VaultKey,
  keyEncryptionKey: KeyEncryptionKey,
  userId: string,
  backupId: string,
): Promise<EncryptedEnvelope> {
  assertKeyLength(backupKey, "Backup Key");
  assertKeyLength(keyEncryptionKey, "Key Encryption Key");
  return encryptWithKey(backupKey, keyEncryptionKey, createAad({ userId, recordId: backupId, recordType: "backup-key" }));
}

export async function unwrapBackupKey(
  wrappedBackupKey: EncryptedEnvelope,
  keyEncryptionKey: KeyEncryptionKey,
  userId: string,
  backupId: string,
): Promise<VaultKey> {
  assertKeyLength(keyEncryptionKey, "Key Encryption Key");
  const backupKey = await decryptWithKey(
    wrappedBackupKey,
    keyEncryptionKey,
    createAad({ userId, recordId: backupId, recordType: "backup-key" }),
  );
  assertExactLength(backupKey, KEY_BYTES, "Unwrapped Backup Key");
  return backupKey as VaultKey;
}

export async function encryptVaultRecord(
  plaintext: Uint8Array,
  vaultKey: VaultKey,
  context: VaultRecordContext,
): Promise<EncryptedEnvelope> {
  assertKeyLength(vaultKey, "Vault Key");
  return encryptWithKey(plaintext, vaultKey, createAad(context));
}

export async function decryptVaultRecord(
  encryptedEnvelope: EncryptedEnvelope,
  vaultKey: VaultKey,
  context: VaultRecordContext,
): Promise<Uint8Array> {
  assertKeyLength(vaultKey, "Vault Key");
  return decryptWithKey(encryptedEnvelope, vaultKey, createAad(context));
}

export async function createNewVaultCrypto(
  masterPassword: string,
  userId: string,
): Promise<NewVaultCrypto> {
  const sodiumInstance = await getSodium();
  assertUuid(userId, "userId");
  const kdfSalt = encodeBase64Url(sodiumInstance.randombytes_buf(KDF_SALT_BYTES), sodiumInstance);
  const keyEncryptionKey = await deriveKeyEncryptionKey(
    masterPassword,
    kdfSalt,
    DEFAULT_ARGON2ID_KDF_PARAMS,
  );

  try {
    const vaultKey = await createVaultKey();
    try {
      const wrappedVaultKey = await wrapVaultKey(vaultKey, keyEncryptionKey, userId);

      return {
        vaultKey,
        profile: {
          cryptoVersion: VAULT_CRYPTO_VERSION,
          kdfAlgorithm: KDF_ALGORITHM,
          kdfParams: { ...DEFAULT_ARGON2ID_KDF_PARAMS },
          kdfSalt,
          wrappedVaultKey: serializeEncryptedEnvelope(wrappedVaultKey),
        },
      };
    } catch (error) {
      sodiumInstance.memzero(vaultKey);
      throw error;
    }
  } finally {
    sodiumInstance.memzero(keyEncryptionKey);
  }
}

export async function unlockVaultKey(
  masterPassword: string,
  profile: VaultProfileCrypto,
  userId: string,
): Promise<VaultKey> {
  if (
    profile.cryptoVersion !== VAULT_CRYPTO_VERSION ||
    profile.kdfAlgorithm !== KDF_ALGORITHM
  ) {
    throw new VaultCryptoError("Unsupported vault cryptographic version.");
  }

  const keyEncryptionKey = await deriveKeyEncryptionKey(
    masterPassword,
    profile.kdfSalt,
    profile.kdfParams,
  );

  try {
    return await unwrapVaultKey(
      deserializeEncryptedEnvelope(profile.wrappedVaultKey),
      keyEncryptionKey,
      userId,
    );
  } finally {
    await destroySecret(keyEncryptionKey);
  }
}
