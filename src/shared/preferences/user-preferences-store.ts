import { create } from "zustand";
import { ThemeOption, UserPreferences } from "@/shared/contracts/user";

const SETTINGS_STORAGE_KEY = "bw_web_vault_settings_v1";
const THEME_CLASSES = ["theme_light", "theme_dark", "dark"];

interface SettingsState {
  preferences: UserPreferences;
  setTheme: (theme: ThemeOption) => void;
  setLanguage: (lang: string) => void;
  setVaultTimeout: (minutes: number) => void;
  setVaultTimeoutAction: (action: "lock" | "logOut") => void;
  updatePreferences: (updates: Partial<UserPreferences>) => void;
}

const DEFAULT_PREFERENCES: UserPreferences = {
  theme: "system",
  language: "en-US",
  vaultTimeout: 15,
  vaultTimeoutAction: "lock",
  enableGravatar: false,
  showPasswordStrength: true,
  autoCopyTotp: true,
};

function getStoredPreferences(): UserPreferences {
  if (typeof window === "undefined") return DEFAULT_PREFERENCES;
  try {
    const item = localStorage.getItem(SETTINGS_STORAGE_KEY);
    return item ? { ...DEFAULT_PREFERENCES, ...JSON.parse(item) } : DEFAULT_PREFERENCES;
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function applyThemeToDOM(theme: ThemeOption) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;

  let effective = theme;
  if (theme === "system") {
    effective = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  const nextClasses = effective === "dark" ? ["theme_dark", "dark"] : ["theme_light"];

  // Prevent intermediate default tokens and component color transitions during the swap.
  root.dataset.themeSwitching = "true";
  root.classList.add(...nextClasses);
  root.classList.remove(...THEME_CLASSES.filter((className) => !nextClasses.includes(className)));

  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(() => delete root.dataset.themeSwitching);
  });
}

export const useSettingsStore = create<SettingsState>((set) => ({
  preferences: getStoredPreferences(),

  setTheme: (theme) => {
    applyThemeToDOM(theme);
    set((state) => {
      const updated = { ...state.preferences, theme };
      if (typeof window !== "undefined") {
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(updated));
        localStorage.setItem("global_theming_selection", theme);
      }
      return { preferences: updated };
    });
  },

  setLanguage: (language) => {
    set((state) => {
      const updated = { ...state.preferences, language };
      if (typeof window !== "undefined") {
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(updated));
      }
      return { preferences: updated };
    });
  },

  setVaultTimeout: (vaultTimeout) => {
    set((state) => {
      const updated = { ...state.preferences, vaultTimeout };
      if (typeof window !== "undefined") {
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(updated));
      }
      return { preferences: updated };
    });
  },

  setVaultTimeoutAction: (vaultTimeoutAction) => {
    set((state) => {
      const updated = { ...state.preferences, vaultTimeoutAction };
      if (typeof window !== "undefined") {
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(updated));
      }
      return { preferences: updated };
    });
  },

  updatePreferences: (updates) => {
    set((state) => {
      const updated = { ...state.preferences, ...updates };
      if (typeof window !== "undefined") {
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(updated));
      }
      return { preferences: updated };
    });
  },
}));
