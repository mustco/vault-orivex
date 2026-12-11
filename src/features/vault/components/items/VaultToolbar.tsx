"use client";

import React from "react";
import { LayoutGrid, ListFilter, Rows3, SlidersHorizontal } from "lucide-react";

import { cn } from "@/shared/styles/cn";
import { pluralize } from "@/shared/format/format";
import { Button } from "@/shared/ui/button/Button";
import { IconButton } from "@/shared/ui/button/IconButton";
import { SearchInput } from "@/shared/ui/input/SearchInput";
import { Select } from "@/shared/ui/select/Select";
import { AddItemMenu } from "./AddItemMenu";
import { SyncIndicator } from "./SyncIndicator";
import type { VaultItemSort, VaultItemView } from "./view-options";

export interface VaultToolbarProps {
  title: string;
  count: number;
  query: string;
  onQueryChange: (value: string) => void;
  sort: VaultItemSort;
  onSortChange: (sort: VaultItemSort) => void;
  view: VaultItemView;
  onViewChange: (view: VaultItemView) => void;
  inTrash: boolean;
  trashCount: number;
  onEmptyTrash: () => void;
  onOpenFilters: () => void;
  searchRef?: React.Ref<HTMLInputElement>;
}

import { useTranslation } from "@/shared/i18n";

export const VaultToolbar: React.FC<VaultToolbarProps> = ({
  title,
  count,
  query,
  onQueryChange,
  sort,
  onSortChange,
  view,
  onViewChange,
  inTrash,
  trashCount,
  onEmptyTrash,
  onOpenFilters,
  searchRef,
}) => {
  const { t, isIndonesian } = useTranslation();

  const localizedSortOptions = [
    { value: "updated", label: t.vault.sortUpdated },
    { value: "name", label: t.vault.sortName },
    { value: "created", label: t.vault.sortCreated },
    { value: "type", label: t.vault.sortType },
  ];

  return (
    <div className="flex flex-col gap-5 border-b border-border bg-background/95 px-4 pb-3 pt-6 backdrop-blur sm:px-6">
      <div className="flex h-9 items-center gap-3">
        <IconButton
          label={isIndonesian ? "Tampilkan filter" : "Show filters"}
          variant="outline"
          onClick={onOpenFilters}
          className="xl:hidden"
          tooltip={false}
        >
          <ListFilter />
        </IconButton>

        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <h1 className="type-title m-0 truncate text-[0.9375rem]">{title}</h1>
          <span className="hidden shrink-0 text-[0.75rem] tabular-nums text-muted-foreground sm:inline">
            {count} {isIndonesian ? "item" : pluralize(count, "item")}
          </span>
        </div>

        {inTrash ? (
          <Button
            variant="danger-outline"
            size="sm"
            disabled={trashCount === 0}
            onClick={onEmptyTrash}
          >
            <span className="hidden sm:inline">{t.common.emptyTrash}</span>
            <span className="sm:hidden">{t.common.trash}</span>
          </Button>
        ) : (
          <AddItemMenu size="sm" className="-mr-2 sm:mr-0" />
        )}

        <SyncIndicator className="hidden md:inline-flex" />
      </div>

      <div className="flex items-center gap-2">
        <SearchInput
          ref={searchRef}
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          onClear={() => onQueryChange("")}
          onKeyDown={(event) => {
            if (event.key === "Escape" && query) onQueryChange("");
          }}
          showShortcutHint
          placeholder={isIndonesian ? "Cari nama, username, tautan, catatan..." : "Search names, usernames, sites, notes"}
          aria-label={t.vault.searchPlaceholder}
          className="flex-1"
        />

        <div className="hidden w-44 shrink-0 sm:block">
          <Select
            selectSize="sm"
            options={localizedSortOptions}
            value={sort}
            onChange={(event) => onSortChange(event.target.value as VaultItemSort)}
            aria-label="Sort items"
          />
        </div>

        <ViewToggle view={view} onChange={onViewChange} />

        <IconButton
          label={isIndonesian ? "Ubah urutan" : "Change sort order"}
          variant="outline"
          className="sm:hidden"
          onClick={() =>
            onSortChange(
              sort === "updated"
                ? "created"
                : sort === "created"
                  ? "name"
                  : sort === "name"
                    ? "type"
                    : "updated",
            )
          }
        >
          <SlidersHorizontal />
        </IconButton>
      </div>
    </div>
  );
};

function ViewToggle({
  view,
  onChange,
}: {
  view: VaultItemView;
  onChange: (view: VaultItemView) => void;
}) {
  const options: { value: VaultItemView; label: string; icon: typeof Rows3 }[] = [
    { value: "rows", label: "Row view", icon: Rows3 },
    { value: "cards", label: "Card view", icon: LayoutGrid },
  ];

  return (
    <div
      role="group"
      aria-label="Item layout"
      className="hidden items-center gap-0.5 rounded-md border border-border bg-surface p-0.5 md:flex"
    >
      {options.map((option) => {
        const Icon = option.icon;
        const active = view === option.value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            title={option.label}
            onClick={() => onChange(option.value)}
            className={cn(
              "flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm outline-none transition-colors duration-200",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              active
                ? "bg-card text-foreground shadow-quiet"
                : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
            )}
          >
            <Icon aria-hidden="true" className="h-4 w-4" />
            <span className="sr-only">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
