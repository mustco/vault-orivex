"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { cn } from "@/shared/styles/cn";
import { generateTotp } from "@/features/vault/crypto/totp";
import { useRetainedValue, useViewportMediaQuery } from "@/shared/ui/overlay";
import { getUserFacingErrorMessage } from "@/shared/errors/user-facing-error";
import { staticFilters } from "@/features/vault/model/item-helpers";
import { useVaultStore } from "@/features/vault/state/vault-store";
import { ItemType, type VaultItem } from "@/features/vault/model/item";
import { Checkbox } from "@/shared/ui/toggle/Checkbox";
import { ConfirmationDialog } from "@/shared/ui/modal/ConfirmationDialog";
import { SkeletonList } from "@/shared/ui/skeleton/Skeleton";
import { toast } from "@/shared/ui/toast/Toast";
import { ItemCard } from "./ItemCard";
import { ItemRow } from "./ItemRow";
import { VaultEmptyState } from "./VaultEmptyState";
import type { VaultItemView } from "./view-options";
import { useVaultListVirtualizer } from "./use-vault-list-virtualizer";
import { useSensitiveMemoryClearer } from "@/shared/security/use-sensitive-memory-clearer";

export type { VaultItemView } from "./view-options";

export interface VaultItemsTableProps {
  view?: VaultItemView;
  visibleItems: VaultItem[];
  searchText: string;
  scrollContainer: HTMLDivElement | null;
  stickyHeader: HTMLDivElement | null;
}

type TotpState = Record<string, string>;
const VIRTUALIZE_AFTER = 50;
const MOBILE_CARD_ESTIMATE = 120;
const MOBILE_CARD_GAP = 12;
const MOBILE_LIST_PADDING = 16;
const CARD_GRID_ROW_ESTIMATE = 210;
const CARD_GRID_GAP = 12;
const CARD_GRID_PADDING = 16;

/**
 * Browsing layout for vault items.
 */
import { useTranslation } from "@/shared/i18n";

export const VaultItemsTable: React.FC<VaultItemsTableProps> = ({
  view = "rows",
  visibleItems,
  searchText,
  scrollContainer,
  stickyHeader,
}) => {
  const hasVaultItems = useVaultStore((state) => state.items.length > 0);
  const folders = useVaultStore((state) => state.folders);
  const selectedFilter = useVaultStore((state) => state.selectedFilter);
  const selectedItemIds = useVaultStore((state) => state.selectedItemIds);
  const syncStatus = useVaultStore((state) => state.syncStatus);
  const toggleItemSelection = useVaultStore((state) => state.toggleItemSelection);
  const selectAllItems = useVaultStore((state) => state.selectAllItems);
  const clearSelection = useVaultStore((state) => state.clearSelection);
  const toggleFavorite = useVaultStore((state) => state.toggleFavorite);
  const openItemModal = useVaultStore((state) => state.openItemModal);
  const purgeItem = useVaultStore((state) => state.purgeItem);
  const { t, isIndonesian } = useTranslation();

  const [totpData, setTotpData] = useState<TotpState>({});
  const [purgeTarget, setPurgeTarget] = useState<VaultItem | null>(null);
  const [isPurging, setIsPurging] = useState(false);
  const [totpNow, setTotpNow] = useState(0);
  const [documentVisible, setDocumentVisible] = useState(true);
  const totpEpoch = useRef(0);
  const isDesktopListViewport = useViewportMediaQuery("(min-width: 768px)");
  const hasTwoCardColumns = useViewportMediaQuery("(min-width: 640px)");
  const hasThreeCardColumns = useViewportMediaQuery("(min-width: 1536px)");

  useSensitiveMemoryClearer(
    useCallback(() => {
      totpEpoch.current += 1;
      setTotpData({});
      setPurgeTarget(null);
      setIsPurging(false);
    }, []),
  );

  const purgeName = useRetainedValue(purgeTarget?.name ?? null, purgeTarget !== null, false);
  const inTrash = selectedFilter === staticFilters.trash;

  const foldersById = useMemo(
    () => new Map(folders.map((folder) => [folder.id, folder])),
    [folders],
  );
  const selectedItemIdSet = useMemo(() => new Set(selectedItemIds), [selectedItemIds]);
  const shouldVirtualizeRows = view === "rows" && visibleItems.length > VIRTUALIZE_AFTER;
  const shouldVirtualizeCards = view === "cards" && visibleItems.length > VIRTUALIZE_AFTER;
  const cardGridColumns = hasThreeCardColumns === true ? 3 : hasTwoCardColumns === true ? 2 : 1;
  const cardGridRows = useMemo(() => {
    const rows: number[][] = [];
    for (let index = 0; index < visibleItems.length; index += cardGridColumns) {
      rows.push(
        Array.from(
          { length: Math.min(cardGridColumns, visibleItems.length - index) },
          (_, offset) => index + offset,
        ),
      );
    }
    return rows;
  }, [cardGridColumns, visibleItems]);
  const desktopVirtualizer = useVaultListVirtualizer({
    count: visibleItems.length,
    enabled: shouldVirtualizeRows && isDesktopListViewport === true,
    estimateSize: 60,
    resetKey: visibleItems,
    scrollContainer,
    stickyHeader,
  });
  const mobileVirtualizer = useVaultListVirtualizer({
    count: visibleItems.length,
    enabled: shouldVirtualizeRows && isDesktopListViewport === false,
    estimateSize: MOBILE_CARD_ESTIMATE,
    gap: MOBILE_CARD_GAP,
    resetKey: visibleItems,
    scrollContainer,
    stickyHeader,
  });
  const cardGridVirtualizer = useVaultListVirtualizer({
    count: cardGridRows.length,
    enabled: shouldVirtualizeCards,
    estimateSize: CARD_GRID_ROW_ESTIMATE,
    gap: CARD_GRID_GAP,
    resetKey: cardGridRows,
    scrollContainer,
    stickyHeader,
  });
  const desktopVirtualizationEnabled = shouldVirtualizeRows && isDesktopListViewport === true;
  const mobileVirtualizationEnabled = shouldVirtualizeRows && isDesktopListViewport === false;
  const cardGridVirtualizationEnabled = shouldVirtualizeCards;
  // Keep every result visible until the scroller has a real measured viewport.
  // This prevents a transient responsive-layout measurement failure from hiding items.
  const desktopVirtualized = desktopVirtualizationEnabled && desktopVirtualizer.isReady;
  const mobileVirtualized = mobileVirtualizationEnabled && mobileVirtualizer.isReady;
  const cardGridVirtualized = cardGridVirtualizationEnabled && cardGridVirtualizer.isReady;
  const virtualizationPending =
    (desktopVirtualizationEnabled && !desktopVirtualizer.isReady)
    || (mobileVirtualizationEnabled && !mobileVirtualizer.isReady)
    || (cardGridVirtualizationEnabled && !cardGridVirtualizer.isReady);
  const mountedIndexKey = useMemo(() => {
    if (virtualizationPending) return "";
    if (cardGridVirtualized) {
      return cardGridVirtualizer.virtualItems
        .flatMap(({ index }) => cardGridRows[index])
        .join(",");
    }
    if (desktopVirtualized) return desktopVirtualizer.virtualItems.map(({ index }) => index).join(",");
    if (mobileVirtualized) return mobileVirtualizer.virtualItems.map(({ index }) => index).join(",");
    return null;
  }, [
    desktopVirtualized,
    desktopVirtualizer.virtualItems,
    cardGridRows,
    cardGridVirtualized,
    cardGridVirtualizer.virtualItems,
    mobileVirtualized,
    mobileVirtualizer.virtualItems,
    virtualizationPending,
  ]);
  /* TOTP only runs for mounted rows/cards, never for the full off-screen collection. */
  const totpSources = useMemo(() => {
    const sources = new Map<string, string[]>();
    const sourceItems = mountedIndexKey === null
      ? visibleItems
      : mountedIndexKey
        ? mountedIndexKey.split(",").map((index) => visibleItems[Number(index)]).filter(Boolean)
        : [];

    for (const item of sourceItems) {
      const secret = item.login?.totp;
      if (!inTrash && secret) {
        const itemIds = sources.get(secret) ?? [];
        itemIds.push(item.id);
        sources.set(secret, itemIds);
      }
    }
    return sources;
  }, [inTrash, mountedIndexKey, visibleItems]);

  useEffect(() => {
    const updateVisibility = () => setDocumentVisible(document.visibilityState === "visible");
    updateVisibility();
    document.addEventListener("visibilitychange", updateVisibility);
    return () => document.removeEventListener("visibilitychange", updateVisibility);
  }, []);

  useEffect(() => {
    if (!documentVisible || totpSources.size === 0) return;

    let timer: number | undefined;
    const tick = () => {
      setTotpNow(Date.now());
      timer = window.setTimeout(tick, Math.max(1, 1_000 - (Date.now() % 1_000)));
    };
    tick();
    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [documentVisible, totpSources.size]);

  const totpWindow = Math.floor(totpNow / 30_000);

  useEffect(() => {
    if (!documentVisible || totpSources.size === 0) {
      if (totpSources.size === 0) {
        // Clear codes that no longer belong to a rendered item without extending their lifetime in UI state.
        const clearTimer = window.setTimeout(() => setTotpData({}), 0);
        return () => window.clearTimeout(clearTimer);
      }
      return;
    }

    let active = true;
    const epoch = totpEpoch.current;
    const refresh = async () => {
      const next: TotpState = {};
      for (const [secret, itemIds] of totpSources) {
        try {
          const result = await generateTotp(secret);
          for (const itemId of itemIds) next[itemId] = result.code;
        } catch {
          // A malformed user-provided TOTP seed must not stop the item list.
        }
      }
      if (active && epoch === totpEpoch.current) setTotpData(next);
    };

    void refresh();
    return () => {
      active = false;
    };
  }, [documentVisible, totpSources, totpWindow]);

  const visibleIds = useMemo(() => visibleItems.map((item) => item.id), [visibleItems]);
  const { allSelected, someSelected } = useMemo(() => ({
    allSelected: visibleIds.length > 0 && visibleIds.every((id) => selectedItemIdSet.has(id)),
    someSelected: visibleIds.some((id) => selectedItemIdSet.has(id)),
  }), [selectedItemIdSet, visibleIds]);

  const toggleAll = () => {
    if (allSelected) clearSelection();
    else selectAllItems(visibleIds);
  };

  const handleToggleFavorite = useCallback(async (item: VaultItem) => {
    try {
      await toggleFavorite(item.id);
      toast.discreet(
        item.favorite
          ? (isIndonesian ? "Dihapus dari favorit" : "Removed from favorites")
          : (isIndonesian ? "Ditambahkan ke favorit" : "Added to favorites"),
      );
    } catch (error) {
      toast.error(
        getUserFacingErrorMessage(
          error,
          isIndonesian ? "Gagal memperbarui item ini. Coba lagi." : "We could not update this item. Try again.",
        ),
      );
    }
  }, [isIndonesian, toggleFavorite]);

  const handleOpen = useCallback(
    (item: VaultItem) => openItemModal("view", item.type, item.id),
    [openItemModal],
  );
  const handleToggleSelected = useCallback(
    (itemId: string) => toggleItemSelection(itemId),
    [toggleItemSelection],
  );
  const handleRequestPurge = useCallback((item: VaultItem) => setPurgeTarget(item), []);

  const confirmPurge = async () => {
    if (!purgeTarget) return;
    setIsPurging(true);
    try {
      await purgeItem(purgeTarget.id);
      toast.success(
        isIndonesian
          ? `"${purgeTarget.name}" dihapus permanen`
          : `"${purgeTarget.name}" deleted permanently`,
      );
      setPurgeTarget(null);
    } catch (error) {
      toast.error(
        getUserFacingErrorMessage(
          error,
          isIndonesian ? "Gagal menghapus permanen item ini. Coba lagi." : "We could not permanently delete this item. Try again.",
        ),
      );
    } finally {
      setIsPurging(false);
    }
  };

  const totpProgressPercent = ((30 - Math.floor((totpNow % 30_000) / 1_000)) / 30) * 100;
  const totpFor = (item: VaultItem) => {
    if (item.type !== ItemType.Login) return undefined;
    const code = totpData[item.id];
    return code ? { code, progressPercent: totpProgressPercent } : undefined;
  };

  const cardProps = (item: VaultItem) => ({
    item,
    folder: item.folderId ? foldersById.get(item.folderId) : undefined,
    selected: selectedItemIdSet.has(item.id),
    inTrash,
    totp: totpFor(item),
    onOpen: handleOpen,
    onToggleSelected: handleToggleSelected,
    onRequestPurge: handleRequestPurge,
  });

  const isInitialLoad = syncStatus === "loading" && !hasVaultItems;
  const isEmpty = visibleItems.length === 0;
  const folderName = selectedFilter.startsWith("folder-")
    ? foldersById.get(selectedFilter.replace("folder-", ""))?.name
    : undefined;

  const purgeDialog = (
    <ConfirmationDialog
      isOpen={purgeTarget !== null}
      onClose={() => setPurgeTarget(null)}
      onConfirm={() => void confirmPurge()}
      loading={isPurging}
      tone="danger"
      title={
        isIndonesian
          ? `Hapus permanen "${purgeName ?? "item ini"}"?`
          : `Permanently delete "${purgeName ?? "this item"}"?`
      }
      body={
        isIndonesian
          ? "Tindakan ini tidak dapat dibatalkan. Catatan terenkripsi akan dihapus seluruhnya dari brankas."
          : "This cannot be undone. The encrypted record is removed from the vault entirely."
      }
      confirmLabel={t.vault.permanentlyDelete}
      cancelLabel={t.common.cancel}
    />
  );

  if (!isInitialLoad && !isEmpty && view === "cards") {
    return (
      <>
        <div className="flex min-h-0 flex-1 flex-col">
          <ul
            ref={cardGridVirtualizationEnabled ? cardGridVirtualizer.listRef : undefined}
            data-vault-item-list="cards"
            data-virtualized={cardGridVirtualized ? "true" : "false"}
            className={
              cardGridVirtualized
                ? "relative py-4"
                : "grid grid-cols-1 gap-3 px-4 py-4 sm:grid-cols-2 sm:px-6 2xl:grid-cols-3"
            }
            style={
              cardGridVirtualized
                ? { height: cardGridVirtualizer.totalSize + CARD_GRID_PADDING * 2 }
                : undefined
            }
          >
            {cardGridVirtualized
              ? cardGridVirtualizer.virtualItems.map(({ index, start }) => (
                <li
                  key={cardGridRows[index][0]}
                  ref={cardGridVirtualizer.measureElement(index)}
                  className="absolute left-0 right-0 list-none px-4 sm:px-6"
                  style={{ top: CARD_GRID_PADDING + start }}
                >
                  <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-3">
                    {cardGridRows[index].map((itemIndex) => {
                      const item = visibleItems[itemIndex];
                      return <ItemCard key={item.id} {...cardProps(item)} />;
                    })}
                  </ul>
                </li>
              ))
              : visibleItems.map((item) => (
                <ItemCard key={item.id} {...cardProps(item)} />
              ))}
          </ul>
        </div>
        {purgeDialog}
      </>
    );
  }

  return (
    <>
      <div className="relative flex min-h-0 flex-1 flex-col">
        {isInitialLoad ? (
          <div className="px-1 sm:px-3">
            <SkeletonList rows={8} />
          </div>
        ) : isEmpty ? (
          <div className="absolute inset-0 flex items-center justify-center px-4 py-12">
            <VaultEmptyState filter={selectedFilter} query={searchText} folderName={folderName} />
          </div>
        ) : (
          <>
            {isDesktopListViewport !== false ? (
              <div className="hidden md:block">
                <ListHeader
                  allSelected={allSelected}
                  someSelected={someSelected}
                  onToggleAll={toggleAll}
                  inTrash={inTrash}
                />
                <ul
                  ref={desktopVirtualizationEnabled ? desktopVirtualizer.listRef : undefined}
                  data-vault-item-list="desktop"
                  data-virtualized={desktopVirtualized ? "true" : "false"}
                  className={desktopVirtualized ? "relative" : undefined}
                  style={desktopVirtualized ? { height: desktopVirtualizer.totalSize } : undefined}
                >
                  {desktopVirtualized
                    ? desktopVirtualizer.virtualItems.map(({ index, start }) => {
                      const item = visibleItems[index];
                      return (
                        <ItemRow
                          key={item.id}
                          {...cardProps(item)}
                          onToggleFavorite={handleToggleFavorite}
                          isLast={index === visibleItems.length - 1}
                          itemRef={desktopVirtualizer.measureElement(index)}
                          style={{ position: "absolute", top: 0, left: 0, right: 0, transform: `translateY(${start}px)` }}
                        />
                      );
                    })
                    : visibleItems.map((item, index) => (
                      <ItemRow
                        key={item.id}
                        {...cardProps(item)}
                        onToggleFavorite={handleToggleFavorite}
                        isLast={index === visibleItems.length - 1}
                      />
                    ))}
                </ul>
              </div>
            ) : null}
            {isDesktopListViewport !== true ? (
              <ul
                ref={mobileVirtualizationEnabled ? mobileVirtualizer.listRef : undefined}
                data-vault-item-list="mobile"
                data-virtualized={mobileVirtualized ? "true" : "false"}
                className={
                  mobileVirtualized
                    ? "relative px-4 py-4 md:hidden"
                    : "flex flex-col gap-3 px-4 py-4 md:hidden"
                }
                style={
                  mobileVirtualized
                    ? { height: mobileVirtualizer.totalSize + MOBILE_LIST_PADDING * 2 }
                    : undefined
                }
              >
                {mobileVirtualized
                  ? mobileVirtualizer.virtualItems.map(({ index, start }) => {
                    const item = visibleItems[index];
                    return (
                      <ItemCard
                        key={item.id}
                        {...cardProps(item)}
                        itemRef={mobileVirtualizer.measureElement(index)}
                        style={{
                          position: "absolute",
                          top: MOBILE_LIST_PADDING + start,
                          left: MOBILE_LIST_PADDING,
                          right: MOBILE_LIST_PADDING,
                        }}
                      />
                    );
                  })
                  : visibleItems.map((item) => (
                    <ItemCard key={item.id} {...cardProps(item)} />
                  ))}
              </ul>
            ) : null}
          </>
        )}
      </div>
      {purgeDialog}
    </>
  );
};

function ListHeader({
  allSelected,
  someSelected,
  onToggleAll,
  inTrash,
}: {
  allSelected: boolean;
  someSelected: boolean;
  onToggleAll: () => void;
  inTrash: boolean;
}) {
  const { t, isIndonesian } = useTranslation();
  const cell = "type-label text-muted-foreground";

  return (
    <div className="flex items-center gap-3 border-b border-border bg-surface pl-3 pr-9 py-2">
      <Checkbox
        checked={allSelected}
        indeterminate={!allSelected && someSelected}
        onChange={onToggleAll}
        aria-label={
          allSelected
            ? (isIndonesian ? "Batalkan pilihan" : "Clear selection")
            : (isIndonesian ? "Pilih semua item" : "Select all visible items")
        }
      />
      <div className="flex min-w-0 flex-1 items-center gap-3 pl-11">
        <span className={cn(cell, "min-w-0 flex-[2.2]")}>{t.vault.tableColName}</span>
        <span className={cn(cell, "hidden w-24 shrink-0 xl:block")}>{isIndonesian ? "Kode" : "Code"}</span>
        <span className={cn(cell, "hidden w-32 shrink-0 lg:block")}>{isIndonesian ? "Folder" : "Folder"}</span>
        <span className={cn(cell, "hidden w-24 shrink-0 md:block")}>{isIndonesian ? "Tipe" : "Type"}</span>
        <span className={cn(cell, "hidden w-20 shrink-0 text-right xl:block")}>{isIndonesian ? "Dibuat" : "Created"}</span>
        <span className={cn(cell, "hidden w-20 shrink-0 text-right sm:block")}>
          {inTrash ? (isIndonesian ? "Dihapus" : "Deleted") : (isIndonesian ? "Diperbarui" : "Updated")}
        </span>
      </div>
      <span className="w-[6.5rem] shrink-0" aria-hidden="true" />
    </div>
  );
}
