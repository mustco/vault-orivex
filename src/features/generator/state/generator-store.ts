import { create } from "zustand";
import {
  PasswordGeneratorOptions,
  PassphraseGeneratorOptions,
  UsernameGeneratorOptions,
  generatePassword,
  generatePassphrase,
  generateUsername,
} from "@/features/generator/services/password-generator";
import { registerSensitiveMemoryClearer } from "@/shared/security/sensitive-memory";

const GENERATOR_STORAGE_KEY = "bw_web_vault_generator_v1";

export interface GeneratedHistoryItem {
  id: string;
  value: string;
  type: "password" | "passphrase" | "username";
  date: string;
}

interface GeneratorState {
  generatorType: "password" | "passphrase" | "username";
  passwordOptions: PasswordGeneratorOptions;
  passphraseOptions: PassphraseGeneratorOptions;
  usernameOptions: UsernameGeneratorOptions;
  generatedValue: string;
  history: GeneratedHistoryItem[];
  historyModalOpen: boolean;

  setGeneratorType: (type: "password" | "passphrase" | "username") => void;
  updatePasswordOptions: (updates: Partial<PasswordGeneratorOptions>) => void;
  updatePassphraseOptions: (updates: Partial<PassphraseGeneratorOptions>) => void;
  updateUsernameOptions: (updates: Partial<UsernameGeneratorOptions>) => void;
  regenerate: () => void;
  setHistoryModalOpen: (open: boolean) => void;
  clearHistory: () => void;
}

const DEFAULT_PASSWORD_OPTIONS: PasswordGeneratorOptions = {
  length: 16,
  uppercase: true,
  lowercase: true,
  numbers: true,
  special: true,
  minNumbers: 1,
  minSpecial: 1,
  avoidAmbiguous: false,
};

const DEFAULT_PASSPHRASE_OPTIONS: PassphraseGeneratorOptions = {
  wordCount: 4,
  separator: "-",
  capitalize: true,
  includeNumber: true,
};

const DEFAULT_USERNAME_OPTIONS: UsernameGeneratorOptions = {
  type: "word",
  baseEmail: "user@example.com",
  domain: "example.com",
  forwarderService: "simplelogin",
  includeDigits: true,
};

function purgeLegacyStoredHistory(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(GENERATOR_STORAGE_KEY + "_history");
  } catch {
    // Ignore localStorage access failures
  }
}

function createHistoryId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).substring(2);
}

export const useGeneratorStore = create<GeneratorState>((set, get) => {
  purgeLegacyStoredHistory();
  const initialPass = generatePassword(DEFAULT_PASSWORD_OPTIONS);

  return {
    generatorType: "password",
    passwordOptions: DEFAULT_PASSWORD_OPTIONS,
    passphraseOptions: DEFAULT_PASSPHRASE_OPTIONS,
    usernameOptions: DEFAULT_USERNAME_OPTIONS,
    generatedValue: initialPass,
    history: [],
    historyModalOpen: false,

    setGeneratorType: (generatorType) => {
      set({ generatorType });
      get().regenerate();
    },

    updatePasswordOptions: (updates) => {
      set((state) => {
        const passwordOptions = { ...state.passwordOptions, ...updates };
        const generatedValue = generatePassword(passwordOptions);
        return { passwordOptions, generatedValue };
      });
      // Add to in-memory session history
      const { generatedValue, history } = get();
      const newHistory: GeneratedHistoryItem[] = [
        { id: createHistoryId(), value: generatedValue, type: "password", date: new Date().toISOString() },
        ...history.slice(0, 49),
      ];
      set({ history: newHistory });
    },

    updatePassphraseOptions: (updates) => {
      set((state) => {
        const passphraseOptions = { ...state.passphraseOptions, ...updates };
        const generatedValue = generatePassphrase(passphraseOptions);
        return { passphraseOptions, generatedValue };
      });
    },

    updateUsernameOptions: (updates) => {
      set((state) => {
        const usernameOptions = { ...state.usernameOptions, ...updates };
        const generatedValue = generateUsername(usernameOptions);
        return { usernameOptions, generatedValue };
      });
    },

    regenerate: () => {
      const { generatorType, passwordOptions, passphraseOptions, usernameOptions, history } = get();
      let generatedValue = "";
      if (generatorType === "password") {
        generatedValue = generatePassword(passwordOptions);
      } else if (generatorType === "passphrase") {
        generatedValue = generatePassphrase(passphraseOptions);
      } else {
        generatedValue = generateUsername(usernameOptions);
      }

      const newHistory: GeneratedHistoryItem[] = [
        { id: createHistoryId(), value: generatedValue, type: generatorType, date: new Date().toISOString() },
        ...history.slice(0, 49),
      ];

      set({ generatedValue, history: newHistory });
    },

    setHistoryModalOpen: (historyModalOpen) => set({ historyModalOpen }),

    clearHistory: () => {
      set({ history: [] });
      purgeLegacyStoredHistory();
    },
  };
});

/** Clears generated credentials, their session-only history, and related UI state. */
export function clearGeneratorMemory(): void {
  useGeneratorStore.setState({
    generatorType: "password",
    passwordOptions: { ...DEFAULT_PASSWORD_OPTIONS },
    passphraseOptions: { ...DEFAULT_PASSPHRASE_OPTIONS },
    usernameOptions: { ...DEFAULT_USERNAME_OPTIONS },
    generatedValue: "",
    history: [],
    historyModalOpen: false,
  });
  purgeLegacyStoredHistory();
}

registerSensitiveMemoryClearer(clearGeneratorMemory);
