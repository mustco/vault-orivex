"use client";

import { useSettingsStore } from "@/shared/preferences/user-preferences-store";
import { en, type TranslationDictionary } from "./locales/en";
import { id } from "./locales/id";

export const dictionaries: Record<string, TranslationDictionary> = {
  "en-US": en,
  "id-ID": id,
};

export type SupportedLanguage = "en-US" | "id-ID";

export function useTranslation() {
  const language = useSettingsStore((state) => state.preferences.language) as SupportedLanguage;
  const t = dictionaries[language] ?? en;

  return {
    t,
    language: language === "id-ID" ? "id-ID" : "en-US",
    isIndonesian: language === "id-ID",
  };
}

/** Non-hook helper for utility functions */
export function getTranslation(customLang?: string): TranslationDictionary {
  if (customLang && dictionaries[customLang]) {
    return dictionaries[customLang];
  }
  if (typeof window !== "undefined") {
    try {
      const stored = useSettingsStore.getState().preferences.language;
      return dictionaries[stored] ?? en;
    } catch {
      return en;
    }
  }
  return en;
}
