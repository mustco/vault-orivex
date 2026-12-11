import { ItemType, type VaultItem } from "@/features/vault/model/item";
import type { FolderView } from "@/features/vault/model/folder";
import { itemTypeMeta, staticFilters } from "@/features/vault/model/item-helpers";
import type { VaultItemSort } from "@/features/vault/components/items/view-options";

export type VaultFilterCounts = {
  active: number;
  trash: number;
  favorites: number;
  noFolder: number;
  byType: Record<ItemType, number>;
  byFolderId: Record<string, number>;
};

/** True when the item belongs in the currently selected rail filter. */
export function matchesFilter(item: VaultItem, filter: string): boolean {
  const inTrash = Boolean(item.deletedDate);
  if (filter === staticFilters.trash) return inTrash;
  if (inTrash) return false;

  if (filter === staticFilters.favorites) return Boolean(item.favorite);

  if (filter.startsWith("type-")) {
    const type = Number.parseInt(filter.replace("type-", ""), 10);
    return item.type === type;
  }

  if (filter.startsWith("folder-")) {
    const folderId = filter.replace("folder-", "");
    return folderId === "none" ? !item.folderId : item.folderId === folderId;
  }

  return true;
}

export function matchesQuery(item: VaultItem, query: string): boolean {
  return matchesNormalizedQuery(item, query.trim().toLocaleLowerCase());
}

function matchesNormalizedQuery(item: VaultItem, needle: string): boolean {
  if (!needle) return true;

  return Boolean(
    item.name.toLocaleLowerCase().includes(needle) ||
      item.login?.username?.toLocaleLowerCase().includes(needle) ||
      item.login?.uris?.some((uri) => uri.uri.toLocaleLowerCase().includes(needle)) ||
      item.notes?.toLocaleLowerCase().includes(needle) ||
      item.identity?.email?.toLocaleLowerCase().includes(needle) ||
      item.card?.cardholderName?.toLocaleLowerCase().includes(needle) ||
      item.server?.hostname?.toLocaleLowerCase().includes(needle),
  );
}

function typeLabel(type: ItemType): string {
  return itemTypeMeta[type]?.label ?? "";
}

export function sortVaultItems(items: VaultItem[], sort: VaultItemSort): VaultItem[] {
  return [...items].sort((left, right) => {
    if (sort === "created") {
      return (right.creationDate || "").localeCompare(left.creationDate || "");
    }
    if (sort === "name") return left.name.localeCompare(right.name);
    if (sort === "type") {
      return typeLabel(left.type).localeCompare(typeLabel(right.type)) || left.name.localeCompare(right.name);
    }
    return (right.revisionDate || right.creationDate || "").localeCompare(
      left.revisionDate || left.creationDate || "",
    );
  });
}

/** Single source of truth for the visible item list, shared by the page and the list. */
export function selectVisibleItems(
  items: VaultItem[],
  filter: string,
  query: string,
  sort: VaultItemSort = "updated",
): VaultItem[] {
  const normalizedQuery = query.trim().toLocaleLowerCase();
  return sortVaultItems(
    items.filter((item) => matchesFilter(item, filter) && matchesNormalizedQuery(item, normalizedQuery)),
    sort,
  );
}

/** Builds every navigation count in one pass instead of filtering the vault per rail entry. */
export function countVaultFilters(items: VaultItem[]): VaultFilterCounts {
  const byType: Record<ItemType, number> = {
    [ItemType.Login]: 0,
    [ItemType.SecureNote]: 0,
    [ItemType.Card]: 0,
    [ItemType.Identity]: 0,
    [ItemType.Server]: 0,
  };
  const byFolderId: Record<string, number> = {};
  let active = 0;
  let trash = 0;
  let favorites = 0;
  let noFolder = 0;

  for (const item of items) {
    if (item.deletedDate) {
      trash += 1;
      continue;
    }

    active += 1;
    byType[item.type] += 1;
    if (item.favorite) favorites += 1;
    if (item.folderId) byFolderId[item.folderId] = (byFolderId[item.folderId] ?? 0) + 1;
    else noFolder += 1;
  }

  return { active, trash, favorites, noFolder, byType, byFolderId };
}

/** Heading text for the current filter, matching Nexora's toolbar copy. */
export function filterTitle(filter: string, folders: FolderView[], isId?: boolean): string {
  if (filter === staticFilters.all) return isId ? "Semua item" : "All items";
  if (filter === staticFilters.favorites) return isId ? "Favorit" : "Favorites";
  if (filter === staticFilters.trash) return isId ? "Sampah" : "Trash";
  if (filter === staticFilters.noFolder) return isId ? "Tanpa folder" : "No folder";

  if (filter.startsWith("type-")) {
    const type = Number.parseInt(filter.replace("type-", ""), 10) as ItemType;
    if (isId) {
      switch (type) {
        case ItemType.Login: return "Login Akun";
        case ItemType.Card: return "Kartu Pembayaran";
        case ItemType.Identity: return "Identitas";
        case ItemType.SecureNote: return "Catatan Aman";
        case ItemType.Server: return "Server & SSH";
      }
    }
    return itemTypeMeta[type]?.plural ?? "Vault";
  }

  if (filter.startsWith("folder-")) {
    const folderId = filter.replace("folder-", "");
    return folders.find((folder) => folder.id === folderId)?.name ?? (isId ? "Folder" : "Folder");
  }

  return isId ? "Semua item" : "All items";
}
