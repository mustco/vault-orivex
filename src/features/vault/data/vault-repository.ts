import type { SupabaseClient } from "@supabase/supabase-js";

import { createSupabaseBrowserClient } from "@/infrastructure/supabase/client";
import type { Database, Json } from "@/infrastructure/supabase/database.types";

export type VaultProfileInitialization = {
  displayName: string | null;
  avatarColor: string | null;
  locale: string;
  cryptoVersion: number;
  kdfAlgorithm: "argon2id";
  kdfParams: Json;
  kdfSalt: string;
  wrappedVaultKey: string;
};

export type EncryptedFolderWrite = {
  id?: string;
  expectedRevision: number | null;
  encryptedName: string;
  cryptoVersion: number;
};

export type EncryptedItemWrite = {
  id?: string;
  expectedRevision: number | null;
  folderId: string | null;
  encryptedPayload: string;
  cryptoVersion: number;
};

export type EncryptedAttachmentCreate = {
  id: string;
  itemId: string;
  storagePath: string;
  encryptedMetadata: string;
  cryptoVersion: number;
};

export type PreferenceWrite = {
  expectedRevision: number;
  theme: "system" | "light" | "dark" | "nord" | "solarized_dark";
  locale: string;
  vaultTimeoutMinutes: number;
  vaultTimeoutAction: "lock" | "logOut";
  enableGravatar: boolean;
  showPasswordStrength: boolean;
  autoCopyTotp: boolean;
};

export type VaultBootstrap = {
  profile: Database["public"]["Tables"]["vault_profiles"]["Row"] | null;
  preferences: Database["public"]["Tables"]["user_preferences"]["Row"] | null;
  folders: Database["public"]["Tables"]["vault_folders"]["Row"][];
  items: Database["public"]["Tables"]["vault_items"]["Row"][];
  attachments: Database["public"]["Tables"]["vault_item_attachments"]["Row"][];
};

export class VaultRevisionConflictError extends Error {
  constructor() {
    super("This vault record changed in another session. Refresh and try again.");
    this.name = "VaultRevisionConflictError";
  }
}

function throwRepositoryError(error: { code?: string; message?: string }): never {
  if (error.code === "40001") {
    throw new VaultRevisionConflictError();
  }

  throw new Error("The vault record could not be saved.");
}

/**
 * Persistence boundary for ciphertext only. Crypto and UI models intentionally do not belong here.
 */
export class SupabaseVaultRepository {
  constructor(private readonly supabase: SupabaseClient<Database>) {}

  /** Storage holds encrypted attachment bytes; their metadata remains in the vault tables. */
  async uploadAttachment(storagePath: string, encryptedBlob: Blob): Promise<void> {
    const { error } = await this.supabase.storage
      .from("vault-attachments")
      .upload(storagePath, encryptedBlob, {
        cacheControl: "31536000",
        contentType: "application/octet-stream",
        upsert: false,
      });
    if (error) throw new Error("Unable to upload encrypted attachment ciphertext.");
  }

  async downloadAttachment(storagePath: string): Promise<Blob> {
    const { data, error } = await this.supabase.storage.from("vault-attachments").download(storagePath);
    if (error || !data) throw new Error("Unable to download encrypted attachment ciphertext.");
    return data;
  }

  async removeAttachments(storagePaths: string[]): Promise<void> {
    if (storagePaths.length === 0) return;

    const { error } = await this.supabase.storage.from("vault-attachments").remove(storagePaths);
    if (error) throw new Error("Unable to delete encrypted attachment ciphertext.");
  }

  async initializeProfile(input: VaultProfileInitialization) {
    const { data, error } = await this.supabase.rpc("vault_initialize_profile", {
      // Generated RPC types mark nullable PostgreSQL parameters as required strings.
      p_display_name: input.displayName ?? (null as never),
      p_avatar_color: input.avatarColor ?? (null as never),
      p_locale: input.locale,
      p_crypto_version: input.cryptoVersion,
      p_kdf_algorithm: input.kdfAlgorithm,
      p_kdf_params: input.kdfParams,
      p_kdf_salt: input.kdfSalt,
      p_wrapped_vault_key: input.wrappedVaultKey,
    });

    if (error) throwRepositoryError(error);
    return data;
  }

  async getProfile() {
    const { data, error } = await this.supabase.from("vault_profiles").select("*").maybeSingle();
    if (error) throwRepositoryError(error);
    return data;
  }

  async getBootstrap(): Promise<VaultBootstrap> {
    const [profile, preferences, folders, items, attachments] = await Promise.all([
      this.supabase.from("vault_profiles").select("*").maybeSingle(),
      this.supabase.from("user_preferences").select("*").maybeSingle(),
      this.supabase.from("vault_folders").select("*").order("revision"),
      this.supabase.from("vault_items").select("*").order("revision"),
      this.supabase.from("vault_item_attachments").select("*").is("deleted_at", null).order("revision"),
    ]);

    for (const result of [profile, preferences, folders, items, attachments]) {
      if (result.error) throwRepositoryError(result.error);
    }

    return {
      profile: profile.data,
      preferences: preferences.data,
      folders: folders.data ?? [],
      items: items.data ?? [],
      attachments: attachments.data ?? [],
    };
  }

  async getChanges(afterRevision: number) {
    const { data, error } = await this.supabase.rpc("vault_sync", {
      p_after_revision: afterRevision,
    });
    if (error) throwRepositoryError(error);
    return data;
  }

  async upsertFolder(input: EncryptedFolderWrite) {
    const { data, error } = await this.supabase.rpc("vault_upsert_folder", {
      p_folder_id: input.id ?? (null as never),
      p_expected_revision: input.expectedRevision ?? (null as never),
      p_encrypted_name: input.encryptedName,
      p_crypto_version: input.cryptoVersion,
    });
    if (error) throwRepositoryError(error);
    return data;
  }

  async deleteFolder(id: string, expectedRevision: number) {
    const { data, error } = await this.supabase.rpc("vault_delete_folder", {
      p_folder_id: id,
      p_expected_revision: expectedRevision,
    });
    if (error) throwRepositoryError(error);
    return data;
  }

  async upsertItem(input: EncryptedItemWrite) {
    const { data, error } = await this.supabase.rpc("vault_upsert_item", {
      p_item_id: input.id ?? (null as never),
      p_expected_revision: input.expectedRevision ?? (null as never),
      p_folder_id: input.folderId ?? (null as never),
      p_encrypted_payload: input.encryptedPayload,
      p_crypto_version: input.cryptoVersion,
    });
    if (error) throwRepositoryError(error);
    return data;
  }

  async setItemDeleted(id: string, expectedRevision: number, deleted: boolean) {
    const { data, error } = await this.supabase.rpc("vault_set_item_deleted", {
      p_item_id: id,
      p_expected_revision: expectedRevision,
      p_deleted: deleted,
    });
    if (error) throwRepositoryError(error);
    return data;
  }

  async purgeItem(id: string, expectedRevision: number) {
    const { error } = await this.supabase.rpc("vault_purge_item", {
      p_item_id: id,
      p_expected_revision: expectedRevision,
    });
    if (error) throwRepositoryError(error);
  }

  async createAttachment(input: EncryptedAttachmentCreate) {
    const { data, error } = await this.supabase.rpc("vault_create_attachment", {
      p_attachment_id: input.id,
      p_item_id: input.itemId,
      p_storage_path: input.storagePath,
      p_encrypted_metadata: input.encryptedMetadata,
      p_crypto_version: input.cryptoVersion,
    });
    if (error) throwRepositoryError(error);
    return data;
  }

  async purgeAttachment(id: string, expectedRevision: number) {
    const { error } = await this.supabase.rpc("vault_purge_attachment", {
      p_attachment_id: id,
      p_expected_revision: expectedRevision,
    });
    if (error) throwRepositoryError(error);
  }

  async updatePreferences(input: PreferenceWrite) {
    const { data, error } = await this.supabase.rpc("vault_update_preferences", {
      p_expected_revision: input.expectedRevision,
      p_theme: input.theme,
      p_locale: input.locale,
      p_vault_timeout_minutes: input.vaultTimeoutMinutes,
      p_vault_timeout_action: input.vaultTimeoutAction,
      p_enable_gravatar: input.enableGravatar,
      p_show_password_strength: input.showPasswordStrength,
      p_auto_copy_totp: input.autoCopyTotp,
    });
    if (error) throwRepositoryError(error);
    return data;
  }
}

/** Creates the browser adapter at the data boundary, not in Vault state or UI. */
export function createBrowserVaultRepository(): SupabaseVaultRepository {
  return new SupabaseVaultRepository(createSupabaseBrowserClient());
}
