import "client-only";

import type { Session, User } from "@supabase/supabase-js";
import { create } from "zustand";

import { createSupabaseBrowserClient } from "@/infrastructure/supabase/client";
import { getUserFacingErrorMessage } from "@/shared/errors/user-facing-error";
import { clearSensitiveMemory } from "@/shared/security/sensitive-memory";
import { destroySecret, type VaultKey } from "@/features/vault/api/vault";
import {
  getMfaAssurance,
  type MfaAssurance,
  verifyTotpFactor,
} from "../services/mfa";
import type { UserProfile } from "@/shared/contracts/user";

export type AuthStatus = "initializing" | "unauthenticated" | "mfa_required" | "locked" | "unlocked";

export type SignUpInput = {
  email: string;
  authPassword: string;
  displayName?: string;
  captchaToken?: string | null;
};

export type SignUpResult = {
  user: User;
  requiresEmailConfirmation: boolean;
};

type AuthState = {
  status: AuthStatus;
  isInitialized: boolean;
  isAuthenticated: boolean;
  isLocked: boolean;
  user: UserProfile | null;
  vaultKey: VaultKey | null;
  lastActive: number | null;
  configurationError: string | null;
  mfaAssurance: MfaAssurance | null;
  initialize: () => Promise<void>;
  signIn: (email: string, authPassword: string, captchaToken?: string | null) => Promise<void>;
  signUp: (input: SignUpInput) => Promise<SignUpResult>;
  logout: () => Promise<void>;
  logoutOtherSessions: () => Promise<void>;
  lock: () => Promise<void>;
  completeUnlock: (vaultKey: VaultKey) => Promise<void>;
  verifyMfaCode: (factorId: string, code: string) => Promise<void>;
  refreshMfaAssurance: () => Promise<void>;
  updateProfile: (updates: Pick<UserProfile, "name" | "email">) => Promise<void>;
  requestPasswordReset: (email: string, captchaToken?: string | null) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  touchActivity: () => void;
};

let authSubscription: { unsubscribe: () => void } | undefined;
let initializationPromise: Promise<void> | undefined;
let sessionEpoch = 0;

function profileFromUser(user: User, twoFactorEnabled: boolean): UserProfile {
  const metadata = user.user_metadata ?? {};
  const displayName =
    typeof metadata.display_name === "string" && metadata.display_name.trim().length > 0
      ? metadata.display_name.trim()
      : user.email?.split("@")[0] || "User";

  return {
    id: user.id,
    name: displayName,
    email: user.email ?? "",
    emailVerified: Boolean(user.email_confirmed_at),
    premium: false,
    avatarColor: typeof metadata.avatar_color === "string" ? metadata.avatar_color : undefined,
    culture: typeof metadata.locale === "string" ? metadata.locale : "en-US",
    twoFactorEnabled,
  };
}

function stateForStatus(status: AuthStatus) {
  return {
    status,
    isAuthenticated: status === "mfa_required" || status === "locked" || status === "unlocked",
    isLocked: status === "locked",
  };
}

export const useAuthStore = create<AuthState>((set, get) => {
  const clearVaultKey = async () => {
    const vaultKey = get().vaultKey;
    if (vaultKey) {
      set({ vaultKey: null });
      vaultKey.fill(0);
      try {
        await destroySecret(vaultKey);
      } catch {
        // Uint8Array.fill already removed the key from immediately usable memory.
      }
    }
  };

  const applySession = async (session: Session | null) => {
    const requestEpoch = ++sessionEpoch;
    const currentState = get();
    const nextUser = session?.user;
    const sameUser = Boolean(nextUser && currentState.user?.id === nextUser.id);

    if (!nextUser) {
      clearSensitiveMemory();
      const keyCleanup = clearVaultKey();
      set({
        ...stateForStatus("unauthenticated"),
        isInitialized: true,
        user: null,
        vaultKey: null,
        lastActive: null,
        configurationError: null,
        mfaAssurance: null,
      });
      await keyCleanup;
      return;
    }

    let mfaAssurance: MfaAssurance | null = null;
    let mfaConfigurationError: string | null = null;
    let mfaVerificationFailed = false;
    try {
      mfaAssurance = await getMfaAssurance(createSupabaseBrowserClient(), session?.access_token);
    } catch (error) {
      if (requestEpoch !== sessionEpoch) return;
      // Fail closed: keeping a decrypted vault open without a fresh assurance check
      // would let a transient Auth failure bypass the browser-side lock policy.
      // A transport failure is not evidence that the account has MFA enabled.
      // Keep the vault locked, but reserve the MFA route for a verified challenge.
      mfaVerificationFailed = true;
      mfaConfigurationError = getUserFacingErrorMessage(
        error,
        "We could not verify your account security status. Try again.",
      );
    }
    if (requestEpoch !== sessionEpoch) return;

    const mustCompleteMfa = mfaAssurance?.requiresChallenge ?? false;
    const mustLockVault = !sameUser || mfaVerificationFailed || mustCompleteMfa;
    const vaultKey = sameUser && !mustLockVault ? currentState.vaultKey : null;
    if (mustLockVault) {
      clearSensitiveMemory();
      if (currentState.vaultKey) {
        currentState.vaultKey.fill(0);
        void destroySecret(currentState.vaultKey).catch(() => undefined);
      }
    }
    set({
      ...stateForStatus(mustCompleteMfa ? "mfa_required" : vaultKey ? "unlocked" : "locked"),
      isInitialized: true,
      user: profileFromUser(nextUser, mfaAssurance?.nextLevel === "aal2"),
      vaultKey,
      lastActive: Date.now(),
      configurationError: mustCompleteMfa ? null : mfaConfigurationError,
      mfaAssurance,
    });

  };

  return {
    ...stateForStatus("initializing"),
    isInitialized: false,
    user: null,
    vaultKey: null,
    lastActive: null,
    configurationError: null,
    mfaAssurance: null,

    initialize: async () => {
      if (authSubscription) {
        set({ isInitialized: true });
        return;
      }

      if (initializationPromise) return initializationPromise;

      initializationPromise = (async () => {
        try {
          const supabase = createSupabaseBrowserClient();
          const {
            data: { subscription },
          } = supabase.auth.onAuthStateChange((_event, session) => {
            void applySession(session);
          });
          authSubscription = subscription;

          const {
            data: { session },
            error,
          } = await supabase.auth.getSession();
          if (error) throw error;

          await applySession(session);
        } catch (error) {
          authSubscription?.unsubscribe();
          authSubscription = undefined;
          clearSensitiveMemory();
          const keyCleanup = clearVaultKey();
          set({
            ...stateForStatus("unauthenticated"),
            isInitialized: true,
            user: null,
            vaultKey: null,
            lastActive: null,
            configurationError: getUserFacingErrorMessage(
              error,
              "We could not connect to the account service. Check your connection and try again.",
            ),
          });
          await keyCleanup;
        } finally {
          initializationPromise = undefined;
        }
      })();

      return initializationPromise;
    },

    signIn: async (email, authPassword, captchaToken) => {
      const supabase = createSupabaseBrowserClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: authPassword,
        options: captchaToken ? { captchaToken } : undefined,
      });
      if (error) throw error;

      await applySession(data.session);
    },

    signUp: async ({ email, authPassword, displayName, captchaToken }) => {
      const supabase = createSupabaseBrowserClient();
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password: authPassword,
        options: {
          data: displayName?.trim() ? { display_name: displayName.trim() } : undefined,
          captchaToken: captchaToken || undefined,
        },
      });
      if (error) throw error;
      if (!data.user) throw new Error("Supabase did not return a new user.");

      await applySession(data.session);
      return {
        user: data.user,
        requiresEmailConfirmation: !data.session,
      };
    },

    logout: async () => {
      await get().lock();

      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.signOut({ scope: "local" });
      if (error) throw error;

      await applySession(null);
    },

    logoutOtherSessions: async () => {
      const supabase = createSupabaseBrowserClient();
      const assurance = await getMfaAssurance(supabase);
      if (assurance.requiresChallenge) {
        throw new Error("Complete multi-factor authentication before revoking other sessions.");
      }

      const { error } = await supabase.auth.signOut({ scope: "others" });
      if (error) throw error;
    },

    lock: async () => {
      clearSensitiveMemory();
      const keyCleanup = clearVaultKey();
      if (get().user) {
        set({
          ...stateForStatus("locked"),
          lastActive: Date.now(),
        });
      }
      await keyCleanup;
    },

    completeUnlock: async (vaultKey) => {
      if (!get().user || get().status === "mfa_required") {
        clearSensitiveMemory();
        vaultKey.fill(0);
        await destroySecret(vaultKey).catch(() => undefined);
        throw new Error("Complete account authentication before unlocking the vault.");
      }

      const previousVaultKey = get().vaultKey;
      set({
        ...stateForStatus("unlocked"),
        vaultKey,
        lastActive: Date.now(),
      });

      if (previousVaultKey && previousVaultKey !== vaultKey) {
        await destroySecret(previousVaultKey);
      }
    },

    verifyMfaCode: async (factorId, code) => {
      const supabase = createSupabaseBrowserClient();
      await verifyTotpFactor(supabase, factorId, code);
      const {
        data: { session },
        error,
      } = await supabase.auth.getSession();
      if (error || !session) {
        throw error ?? new Error("Supabase did not return the verified session.");
      }
      await applySession(session);
      if (get().status === "mfa_required") {
        throw new Error("Multi-factor authentication is still required for this session.");
      }
    },

    refreshMfaAssurance: async () => {
      const supabase = createSupabaseBrowserClient();
      const {
        data: { session },
        error,
      } = await supabase.auth.getSession();
      if (error) throw error;
      await applySession(session);
    },

    updateProfile: async ({ name, email }) => {
      const supabase = createSupabaseBrowserClient();
      const assurance = await getMfaAssurance(supabase);
      if (assurance.requiresChallenge) {
        throw new Error("Complete multi-factor authentication before changing account details.");
      }
      const { data, error } = await supabase.auth.updateUser({
        email: email.trim(),
        data: { display_name: name.trim() },
      });
      if (error) throw error;

      set({
        user: profileFromUser(data.user, assurance.nextLevel === "aal2"),
        lastActive: Date.now(),
        mfaAssurance: assurance,
      });
    },

    requestPasswordReset: async (email, captchaToken) => {
      const supabase = createSupabaseBrowserClient();
      const redirectTo =
        typeof window !== "undefined" ? `${window.location.origin}/reset-password` : undefined;
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo,
        captchaToken: captchaToken || undefined,
      });
      if (error) throw error;
    },

    updatePassword: async (password) => {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      clearSensitiveMemory();
      const keyCleanup = clearVaultKey();
      set({
        ...stateForStatus("unauthenticated"),
        user: null,
        vaultKey: null,
        lastActive: null,
        mfaAssurance: null,
      });
      await keyCleanup;
      await supabase.auth.signOut();
    },

    touchActivity: () => {
      if (get().status === "unlocked") {
        set({ lastActive: Date.now() });
      }
    },
  };
});
