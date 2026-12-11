"use client";

import React from "react";
import { FolderOpen, Plus, SearchX, Star, Trash2, Vault } from "lucide-react";

import { useVaultStore } from "@/features/vault/state/vault-store";
import { ItemType } from "@/features/vault/model/item";
import { itemTypeMeta, staticFilters } from "@/features/vault/model/item-helpers";
import { Button } from "@/shared/ui/button/Button";
import { EmptyState } from "@/shared/ui/empty-state/EmptyState";

export interface VaultEmptyStateProps {
  filter: string;
  query: string;
  folderName?: string;
}

import { useTranslation } from "@/shared/i18n";

export const VaultEmptyState: React.FC<VaultEmptyStateProps> = ({ filter, query, folderName }) => {
  const setSearchText = useVaultStore((state) => state.setSearchText);
  const setSelectedFilter = useVaultStore((state) => state.setSelectedFilter);
  const openItemModal = useVaultStore((state) => state.openItemModal);
  const { t, isIndonesian } = useTranslation();

  const getStaticMeta = () => ({
    [staticFilters.all]: {
      icon: Vault,
      title: t.vault.emptyVaultTitle,
      description: isIndonesian
        ? "Tambahkan item pertama kamu untuk memulai. Seluruh data dienkripsi di browser ini menggunakan Master Password milikmu."
        : "Add your first item to get started. Everything you store is encrypted in this browser with your Master Password.",
    },
    [staticFilters.favorites]: {
      icon: Star,
      title: t.vault.emptyFavoritesTitle,
      description: t.vault.emptyFavoritesBody,
    },
    [staticFilters.trash]: {
      icon: Trash2,
      title: t.vault.emptyTrashTitle,
      description: t.vault.emptyTrashBody,
    },
    [staticFilters.noFolder]: {
      icon: FolderOpen,
      title: isIndonesian ? "Semua item telah tersimpan dalam folder" : "Everything is filed",
      description: isIndonesian
        ? "Tidak ada item di luar folder saat ini. Item yang baru dibuat akan muncul di sini sampai kamu memasukkannya ke dalam folder."
        : "No items are sitting outside a folder right now. Newly created items appear here until you file them.",
    },
  });

  if (query.trim()) {
    return (
      <EmptyState
        icon={SearchX}
        title={t.vault.noItemsTitle}
        description={
          <>
            {isIndonesian ? "Tidak ada item yang cocok dengan " : "Nothing in this view matches "}
            <span className="type-secret text-foreground">{query.trim()}</span>.{" "}
            {isIndonesian
              ? "Pencarian mencakup nama item, username, tautan situs web, dan catatan."
              : "Search covers item names, usernames, websites and notes."}
          </>
        }
        actions={
          <>
            <Button variant="primary" onClick={() => setSearchText("")}>
              {isIndonesian ? "Bersihkan pencarian" : "Clear search"}
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setSearchText("");
                setSelectedFilter(staticFilters.all);
              }}
            >
              {isIndonesian ? "Cari di semua item" : "Search all items"}
            </Button>
          </>
        }
      />
    );
  }

  if (filter.startsWith("folder-") && filter !== staticFilters.noFolder) {
    return (
      <EmptyState
        icon={FolderOpen}
        title={isIndonesian ? `Folder ${folderName ?? "ini"} masih kosong` : `${folderName ?? "This folder"} is empty`}
        description={
          isIndonesian
            ? "Pindahkan item ke dalam folder ini melalui menu aksi item, atau buat item baru langsung di sini."
            : "Move existing items into this folder from any item's action menu, or create something new here."
        }
        actions={
          <>
            <Button
              variant="primary"
              startIcon={<Plus aria-hidden="true" />}
              onClick={() => openItemModal("create", ItemType.Login)}
            >
              {isIndonesian ? "Login baru" : "New login"}
            </Button>
            <Button variant="ghost" onClick={() => setSelectedFilter(staticFilters.all)}>
              {isIndonesian ? "Lihat semua item" : "Browse all items"}
            </Button>
          </>
        }
      />
    );
  }

  if (filter.startsWith("type-")) {
    const type = Number.parseInt(filter.replace("type-", ""), 10) as ItemType;
    const meta = itemTypeMeta[type];
    if (meta) {
      return (
        <EmptyState
          icon={meta.icon}
          title={isIndonesian ? `Belum ada data ${meta.plural.toLocaleLowerCase()}` : `No ${meta.plural.toLocaleLowerCase()} stored`}
          description={meta.hint}
          actions={
            <Button
              variant="primary"
              startIcon={<Plus aria-hidden="true" />}
              onClick={() => openItemModal("create", type)}
            >
              {isIndonesian ? `Buat ${meta.label.toLocaleLowerCase()}` : `New ${meta.label.toLocaleLowerCase()}`}
            </Button>
          }
        />
      );
    }
  }

  const staticDict = getStaticMeta();
  const meta = (staticDict as Record<string, typeof staticDict.all>)[filter] ?? staticDict[staticFilters.all];
  const isPassiveView = filter === staticFilters.trash || filter === staticFilters.noFolder;

  return (
    <EmptyState
      icon={meta.icon}
      title={meta.title}
      description={meta.description}
      actions={
        isPassiveView ? (
          <Button variant="ghost" onClick={() => setSelectedFilter(staticFilters.all)}>
            {isIndonesian ? "Kembali ke semua item" : "Back to all items"}
          </Button>
        ) : (
          <Button
            variant="primary"
            startIcon={<Plus aria-hidden="true" />}
            onClick={() => openItemModal("create", ItemType.Login)}
          >
            {isIndonesian ? "Tambah item pertama" : "Add first item"}
          </Button>
        )
      }
    />
  );
};
