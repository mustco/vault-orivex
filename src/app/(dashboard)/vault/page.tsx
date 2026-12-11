"use client";

import React, { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";

import { useVaultStore } from "@/features/vault/api/vault";
import { pluralize } from "@/shared/format/format";
import { staticFilters } from "@/features/vault/model/item-helpers";
import { countVaultFilters, filterTitle, selectVisibleItems } from "@/features/vault/model/selectors";
import { VaultFilter } from "@/features/vault/components/filters/VaultFilter";
import { VaultItemsTable } from "@/features/vault/components/items/VaultItemsTable";
import { VaultToolbar } from "@/features/vault/components/items/VaultToolbar";
import type { VaultItemSort, VaultItemView } from "@/features/vault/components/items/view-options";
import { Button } from "@/shared/ui/button/Button";
import { Drawer } from "@/shared/ui/modal/Drawer";
import { useViewportMediaQuery } from "@/shared/ui/overlay";
import { ConfirmationDialog } from "@/shared/ui/modal/ConfirmationDialog";
import { toast } from "@/shared/ui/toast/Toast";
import { getUserFacingErrorMessage } from "@/shared/errors/user-facing-error";
import { Trash2 } from "lucide-react";

export default function VaultPage() {
  const items = useVaultStore((state) => state.items);
  const folders = useVaultStore((state) => state.folders);
  const selectedFilter = useVaultStore((state) => state.selectedFilter);
  const searchText = useVaultStore((state) => state.searchText);
  const setSearchText = useVaultStore((state) => state.setSearchText);
  const emptyTrash = useVaultStore((state) => state.emptyTrash);

  const searchRef = useRef<HTMLInputElement>(null);
  const [scrollContainer, setScrollContainer] = useState<HTMLDivElement | null>(null);
  const [stickyHeader, setStickyHeader] = useState<HTMLDivElement | null>(null);
  const setScrollContainerRef = useCallback((node: HTMLDivElement | null) => {
    setScrollContainer((current) => current === node ? current : node);
  }, []);
  const setStickyHeaderRef = useCallback((node: HTMLDivElement | null) => {
    setStickyHeader((current) => current === node ? current : node);
  }, []);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [view, setView] = useState<VaultItemView>("rows");
  const [sort, setSort] = useState<VaultItemSort>("updated");
  const [confirmEmptyTrash, setConfirmEmptyTrash] = useState(false);
  const [isEmptying, setIsEmptying] = useState(false);
  const isDesktopFilterViewport = useViewportMediaQuery("(min-width: 1280px)");

  const inTrash = selectedFilter === staticFilters.trash;
  // Keep typing responsive while the list catches up with an expensive decrypted-vault search.
  const deferredSearchText = useDeferredValue(searchText);
  const filterCounts = useMemo(() => countVaultFilters(items), [items]);
  const trashCount = filterCounts.trash;

  const title = useMemo(() => filterTitle(selectedFilter, folders), [folders, selectedFilter]);
  const visibleItems = useMemo(
    () => selectVisibleItems(items, selectedFilter, deferredSearchText, sort),
    [deferredSearchText, items, selectedFilter, sort],
  );
  const visibleCount = visibleItems.length;

  useEffect(() => {
    document.title = "Vault | Orivex Vault";
  }, []);

  /* "/" focuses search, matching the convention in most vault clients. */
  useEffect(() => {
    const focusSearch = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)
      ) {
        return;
      }
      event.preventDefault();
      searchRef.current?.focus();
    };
    window.addEventListener("keydown", focusSearch);
    return () => window.removeEventListener("keydown", focusSearch);
  }, []);

  const removeTrash = async () => {
    setIsEmptying(true);
    try {
      await emptyTrash();
      setConfirmEmptyTrash(false);
      toast.success("Trash emptied permanently");
    } catch (error) {
      toast.error(getUserFacingErrorMessage(error, "We could not empty the trash. Try again."));
    } finally {
      setIsEmptying(false);
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-1 overflow-hidden">
      {isDesktopFilterViewport !== false ? (
        <aside className="hidden h-full w-80 shrink-0 overflow-hidden px-3 pb-5 pt-20 xl:block">
          <VaultFilter className="h-full rounded-lg border border-border bg-card py-3 shadow-quiet" />
        </aside>
      ) : null}

      {/* Mobile / tablet filter sheet */}
      <Drawer
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        side="left"
        title="Filters"
        ariaLabel="Vault filters"
        closeButtonSize="lg"
        closeButtonClassName="-mr-2"
        closeIconClassName="h-8 w-8"
        headerClassName="!items-center !py-2.5"
      >
        <VaultFilter onSelect={() => setFiltersOpen(false)} className="px-1 pb-6 pt-4" />
      </Drawer>

      <div
        ref={setScrollContainerRef}
        className="flex h-full min-w-0 flex-1 flex-col overflow-y-auto"
        style={{ overflowAnchor: "none" }}
      >
        <div ref={setStickyHeaderRef} className="sticky top-0 z-30">
          <VaultToolbar
            title={title}
            count={visibleCount}
            query={searchText}
            onQueryChange={setSearchText}
            sort={sort}
            onSortChange={setSort}
            view={view}
            onViewChange={setView}
            inTrash={inTrash}
            trashCount={trashCount}
            onEmptyTrash={() => setConfirmEmptyTrash(true)}
            onOpenFilters={() => setFiltersOpen(true)}
            searchRef={searchRef}
          />
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          {inTrash && trashCount > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-warning/10 px-4 py-2.5 sm:px-6">
              <p className="m-0 text-[0.8125rem] text-warning">
                Items in trash remain encrypted until you remove them permanently.
              </p>
              <Button
                size="sm"
                variant="danger-outline"
                startIcon={<Trash2 aria-hidden="true" />}
                onClick={() => setConfirmEmptyTrash(true)}
              >
                Empty trash
              </Button>
            </div>
          ) : null}

          <VaultItemsTable
            view={view}
            visibleItems={visibleItems}
            searchText={deferredSearchText}
            scrollContainer={scrollContainer}
            stickyHeader={stickyHeader}
          />
        </div>
      </div>

      <ConfirmationDialog
        isOpen={confirmEmptyTrash}
        onClose={() => setConfirmEmptyTrash(false)}
        onConfirm={() => void removeTrash()}
        loading={isEmptying}
        tone="danger"
        title="Empty the trash?"
        body={`This permanently removes ${trashCount} ${pluralize(trashCount, "item")} from your vault. This cannot be undone.`}
        confirmLabel="Empty trash"
      />
    </div>
  );
}
