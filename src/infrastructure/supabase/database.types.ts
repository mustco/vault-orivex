export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.15"
  }
  public: {
    Tables: {
      user_preferences: {
        Row: {
          auto_copy_totp: boolean
          created_at: string
          enable_gravatar: boolean
          locale: string
          revision: number
          show_password_strength: boolean
          theme: string
          updated_at: string
          user_id: string
          vault_timeout_action: string
          vault_timeout_minutes: number
        }
        Insert: {
          auto_copy_totp?: boolean
          created_at?: string
          enable_gravatar?: boolean
          locale?: string
          revision?: number
          show_password_strength?: boolean
          theme?: string
          updated_at?: string
          user_id: string
          vault_timeout_action?: string
          vault_timeout_minutes?: number
        }
        Update: {
          auto_copy_totp?: boolean
          created_at?: string
          enable_gravatar?: boolean
          locale?: string
          revision?: number
          show_password_strength?: boolean
          theme?: string
          updated_at?: string
          user_id?: string
          vault_timeout_action?: string
          vault_timeout_minutes?: number
        }
        Relationships: [
          {
            foreignKeyName: "user_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "vault_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      vault_changes: {
        Row: {
          created_at: string
          entity_id: string
          entity_type: string
          operation: string
          revision: number
          user_id: string
        }
        Insert: {
          created_at?: string
          entity_id: string
          entity_type: string
          operation: string
          revision: number
          user_id: string
        }
        Update: {
          created_at?: string
          entity_id?: string
          entity_type?: string
          operation?: string
          revision?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vault_changes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "vault_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      vault_folders: {
        Row: {
          created_at: string
          crypto_version: number
          deleted_at: string | null
          encrypted_name: string
          id: string
          revision: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          crypto_version: number
          deleted_at?: string | null
          encrypted_name: string
          id?: string
          revision: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          crypto_version?: number
          deleted_at?: string | null
          encrypted_name?: string
          id?: string
          revision?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vault_folders_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "vault_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      vault_item_attachments: {
        Row: {
          created_at: string
          crypto_version: number
          deleted_at: string | null
          encrypted_metadata: string
          id: string
          item_id: string
          revision: number
          storage_path: string
          user_id: string
        }
        Insert: {
          created_at?: string
          crypto_version: number
          deleted_at?: string | null
          encrypted_metadata: string
          id?: string
          item_id: string
          revision: number
          storage_path: string
          user_id: string
        }
        Update: {
          created_at?: string
          crypto_version?: number
          deleted_at?: string | null
          encrypted_metadata?: string
          id?: string
          item_id?: string
          revision?: number
          storage_path?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vault_item_attachments_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vault_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vault_item_attachments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "vault_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      vault_items: {
        Row: {
          created_at: string
          crypto_version: number
          deleted_at: string | null
          encrypted_payload: string
          folder_id: string | null
          id: string
          revision: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          crypto_version: number
          deleted_at?: string | null
          encrypted_payload: string
          folder_id?: string | null
          id?: string
          revision: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          crypto_version?: number
          deleted_at?: string | null
          encrypted_payload?: string
          folder_id?: string | null
          id?: string
          revision?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vault_items_folder_id_fkey"
            columns: ["folder_id"]
            isOneToOne: false
            referencedRelation: "vault_folders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vault_items_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "vault_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      vault_profiles: {
        Row: {
          account_revision: number
          avatar_color: string | null
          created_at: string
          crypto_version: number
          display_name: string | null
          kdf_algorithm: string
          kdf_params: Json
          kdf_salt: string
          locale: string
          updated_at: string
          user_id: string
          wrapped_vault_key: string
        }
        Insert: {
          account_revision?: number
          avatar_color?: string | null
          created_at?: string
          crypto_version: number
          display_name?: string | null
          kdf_algorithm: string
          kdf_params: Json
          kdf_salt: string
          locale?: string
          updated_at?: string
          user_id: string
          wrapped_vault_key: string
        }
        Update: {
          account_revision?: number
          avatar_color?: string | null
          created_at?: string
          crypto_version?: number
          display_name?: string | null
          kdf_algorithm?: string
          kdf_params?: Json
          kdf_salt?: string
          locale?: string
          updated_at?: string
          user_id?: string
          wrapped_vault_key?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      vault_create_attachment: {
        Args: {
          p_attachment_id: string
          p_crypto_version: number
          p_encrypted_metadata: string
          p_item_id: string
          p_storage_path: string
        }
        Returns: {
          created_at: string
          crypto_version: number
          deleted_at: string | null
          encrypted_metadata: string
          id: string
          item_id: string
          revision: number
          storage_path: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "vault_item_attachments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      vault_delete_folder: {
        Args: { p_expected_revision: number; p_folder_id: string }
        Returns: {
          created_at: string
          crypto_version: number
          deleted_at: string | null
          encrypted_name: string
          id: string
          revision: number
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "vault_folders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      vault_initialize_profile: {
        Args: {
          p_avatar_color: string
          p_crypto_version: number
          p_display_name: string
          p_kdf_algorithm: string
          p_kdf_params: Json
          p_kdf_salt: string
          p_locale: string
          p_wrapped_vault_key: string
        }
        Returns: {
          account_revision: number
          avatar_color: string | null
          created_at: string
          crypto_version: number
          display_name: string | null
          kdf_algorithm: string
          kdf_params: Json
          kdf_salt: string
          locale: string
          updated_at: string
          user_id: string
          wrapped_vault_key: string
        }
        SetofOptions: {
          from: "*"
          to: "vault_profiles"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      vault_next_revision: { Args: { p_user_id: string }; Returns: number }
      vault_purge_attachment: {
        Args: { p_attachment_id: string; p_expected_revision: number }
        Returns: undefined
      }
      vault_purge_item: {
        Args: { p_expected_revision: number; p_item_id: string }
        Returns: undefined
      }
      vault_set_item_deleted: {
        Args: {
          p_deleted: boolean
          p_expected_revision: number
          p_item_id: string
        }
        Returns: {
          created_at: string
          crypto_version: number
          deleted_at: string | null
          encrypted_payload: string
          folder_id: string | null
          id: string
          revision: number
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "vault_items"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      vault_sync: {
        Args: { p_after_revision?: number }
        Returns: {
          created_at: string
          entity_id: string
          entity_type: string
          operation: string
          revision: number
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "vault_changes"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      vault_update_crypto: {
        Args: {
          p_crypto_version: number
          p_expected_revision: number
          p_kdf_algorithm: string
          p_kdf_params: Json
          p_kdf_salt: string
          p_wrapped_vault_key: string
        }
        Returns: {
          account_revision: number
          avatar_color: string | null
          created_at: string
          crypto_version: number
          display_name: string | null
          kdf_algorithm: string
          kdf_params: Json
          kdf_salt: string
          locale: string
          updated_at: string
          user_id: string
          wrapped_vault_key: string
        }
        SetofOptions: {
          from: "*"
          to: "vault_profiles"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      vault_update_preferences: {
        Args: {
          p_auto_copy_totp: boolean
          p_enable_gravatar: boolean
          p_expected_revision: number
          p_locale: string
          p_show_password_strength: boolean
          p_theme: string
          p_vault_timeout_action: string
          p_vault_timeout_minutes: number
        }
        Returns: {
          auto_copy_totp: boolean
          created_at: string
          enable_gravatar: boolean
          locale: string
          revision: number
          show_password_strength: boolean
          theme: string
          updated_at: string
          user_id: string
          vault_timeout_action: string
          vault_timeout_minutes: number
        }
        SetofOptions: {
          from: "*"
          to: "user_preferences"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      vault_upsert_folder: {
        Args: {
          p_crypto_version: number
          p_encrypted_name: string
          p_expected_revision: number
          p_folder_id: string
        }
        Returns: {
          created_at: string
          crypto_version: number
          deleted_at: string | null
          encrypted_name: string
          id: string
          revision: number
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "vault_folders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      vault_upsert_item: {
        Args: {
          p_crypto_version: number
          p_encrypted_payload: string
          p_expected_revision: number
          p_folder_id: string
          p_item_id: string
        }
        Returns: {
          created_at: string
          crypto_version: number
          deleted_at: string | null
          encrypted_payload: string
          folder_id: string | null
          id: string
          revision: number
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "vault_items"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
