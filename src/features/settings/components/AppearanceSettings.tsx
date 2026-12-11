"use client";

import React from "react";
import { Check, Laptop, Moon, Sun } from "lucide-react";

import { cn } from "@/shared/styles/cn";
import { PageBody, PageHeader, Panel } from "@/shared/ui/page/PageFrame";
import { Badge } from "@/shared/ui/badge/Badge";
import { Select } from "@/shared/ui/select/Select";
import { toast } from "@/shared/ui/toast/Toast";
import { useSettingsStore } from "@/shared/preferences/user-preferences-store";
import type { ThemeOption } from "@/shared/contracts/user";

import { useTranslation } from "@/shared/i18n";

export const AppearanceSettings: React.FC = () => {
  const { preferences, setTheme, setLanguage } = useSettingsStore();
  const { t, isIndonesian } = useTranslation();

  const themes: {
    id: ThemeOption;
    name: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: "light",
      name: isIndonesian ? "Terang" : "Light",
      description: isIndonesian ? "Bersih dan cerah" : "Clean and bright",
      icon: Sun,
    },
    {
      id: "dark",
      name: isIndonesian ? "Gelap" : "Dark",
      description: isIndonesian ? "Nyaman untuk mata" : "Easy on the eyes",
      icon: Moon,
    },
    {
      id: "system",
      name: isIndonesian ? "Sistem" : "System",
      description: isIndonesian ? "Mengikuti perangkat Anda" : "Follow your device",
      icon: Laptop,
    },
  ];

  const languages = [
    { value: "en-US", label: "English (United States)" },
    { value: "id-ID", label: "Bahasa Indonesia" },
  ];

  return (
    <PageBody width="narrow">
      <PageHeader
        eyebrow={isIndonesian ? "Pengaturan / Tampilan" : "Settings / appearance"}
        title={t.settings.appearance}
        description={isIndonesian ? "Perubahan langsung diterapkan dan disimpan di browser ini." : "Changes apply immediately and are kept in this browser only."}
      />

      <Panel title={t.settings.theme} description={isIndonesian ? "Pilih gaya tampilan visual untuk browser ini." : "Pick the surface treatment for this browser."}>
        <div className="grid gap-3 sm:grid-cols-3">
          {themes.map((theme) => {
            const Icon = theme.icon;
            const active = preferences.theme === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => {
                  setTheme(theme.id);
                  toast.success(
                    isIndonesian
                      ? `Tema diatur ke ${theme.name}`
                      : `Theme set to ${theme.name}`,
                  );
                }}
                aria-pressed={active}
                className={cn(
                  "flex cursor-pointer flex-col gap-3 rounded-lg border p-3 text-left outline-none transition-colors duration-200",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  active
                    ? "border-primary bg-primary/8"
                    : "border-border bg-surface hover:border-input",
                )}
              >
                <span className="flex items-center justify-between gap-2">
                  <Icon className="h-4 w-4 text-primary" />
                  {active ? <Check aria-hidden="true" className="h-4 w-4 text-primary" /> : null}
                </span>
                <span className="flex flex-col gap-1">
                  <span className="text-sm font-medium">{theme.name}</span>
                  <span className="text-xs leading-5 text-muted-foreground">
                    {theme.description}
                  </span>
                </span>
                {active ? (
                  <Badge tone="primary" className="w-fit">
                    {isIndonesian ? "Aktif" : "Active"}
                  </Badge>
                ) : null}
              </button>
            );
          })}
        </div>
      </Panel>

      <Panel title={t.settings.language} description={isIndonesian ? "Preferensi bahasa antarmuka untuk browser ini." : "Interface language preference for this browser."}>
        <div className="max-w-xs sm:max-w-sm">
          <Select
            value={preferences.language}
            options={languages}
            aria-label={t.settings.language}
            onChange={(event) => {
              setLanguage(event.target.value);
              toast.success(
                event.target.value === "id-ID"
                  ? "Bahasa berhasil diubah ke Bahasa Indonesia"
                  : "Language preference updated",
              );
            }}
          />
        </div>
      </Panel>
    </PageBody>
  );
};
