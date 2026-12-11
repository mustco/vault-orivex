"use client";

import React from "react";
import { AlertTriangle, FolderOpen, Star } from "lucide-react";

import { cn } from "@/shared/styles/cn";
import { formatFullDateTime, formatRelativeShort, isInsecureUrl } from "@/shared/format/format";
import { itemSubtitle, itemTypeMeta } from "@/features/vault/model/item-helpers";
import { ItemType, type VaultItem } from "@/features/vault/model/item";
import type { FolderView } from "@/features/vault/model/folder";
import { Checkbox } from "@/shared/ui/toggle/Checkbox";
import { IconButton } from "@/shared/ui/button/IconButton";
import { ItemTypeIcon } from "./ItemTypeIcon";
import { ItemActions } from "./ItemActions";
import { QuickActions } from "./QuickActions";
import { TotpCode } from "./TotpCode";

export interface ItemRowProps {
  item?: VaultItem;
  cipher?: VaultItem; // Compatibility alias
  folder?: FolderView;
  selected: boolean;
  inTrash: boolean;
  totp?: { code: string; progressPercent: number };
  onOpen: (item: VaultItem) => void;
  onToggleSelected: (itemId: string) => void;
  onToggleFavorite: (item: VaultItem) => void;
  onRequestPurge: (item: VaultItem) => void;
  /** Used by the virtual list without changing the row's interactive content. */
  itemRef?: React.Ref<HTMLLIElement>;
  style?: React.CSSProperties;
  isLast?: boolean;
}

/** Desktop table-like row. Rendered inside a <ul> as an <li>. */
export const ItemRow = React.memo(function ItemRow({
  item: propItem,
  cipher: propCipher,
  folder,
  selected,
  inTrash,
  totp,
  onOpen,
  onToggleSelected,
  onToggleFavorite,
  onRequestPurge,
  itemRef,
  style,
  isLast = false,
}: ItemRowProps) {
  const item = propItem || propCipher;
  if (!item) return null;

  const subtitle = itemSubtitle(item);
  const insecure =
    item.type === ItemType.Login &&
    Boolean(item.login?.uris?.some((uri) => isInsecureUrl(uri.uri)));

  const updatedDate = inTrash ? item.deletedDate : item.revisionDate || item.creationDate;

  return (
    <li
      ref={itemRef}
      style={style}
      className={cn(
        "group relative flex min-h-[var(--row-height)] items-center gap-3 border-b border-border pl-3 pr-9 transition-colors duration-150",
        isLast && "border-b-0",
        selected ? "bg-accent/50" : "hover:bg-accent/35",
      )}
    >
      <Checkbox
        checked={selected}
        onChange={() => onToggleSelected(item.id)}
        aria-label={`Select ${item.name}`}
        className={cn(
          "transition-opacity duration-150",
          selected
            ? "opacity-100"
            : "opacity-0 focus-within:opacity-100 group-hover:opacity-100",
        )}
      />

      <button
        type="button"
        onClick={() => onOpen(item)}
        className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 py-3 text-left outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <ItemTypeIcon type={item.type} size="sm" />

        <span className="flex min-w-0 flex-[2.2] flex-col">
          <span className="flex items-center gap-1.5">
            <span className="truncate text-[0.9375rem] font-semibold text-foreground">
              {item.name || "Untitled item"}
            </span>
            {item.favorite ? (
              <Star aria-label="Favorite" className="h-3 w-3 shrink-0 fill-primary text-primary" />
            ) : null}
            {insecure ? (
              <AlertTriangle
                aria-label="Uses an insecure http address"
                className="h-3 w-3 shrink-0 text-warning"
              />
            ) : null}
          </span>
          {subtitle ? (
            <span className="type-secret truncate text-[0.8125rem] font-medium text-muted-foreground">
              {subtitle}
            </span>
          ) : null}
        </span>

        <span className="hidden w-24 shrink-0 xl:block">
          {totp && !inTrash ? (
            <TotpCode code={totp.code} progressPercent={totp.progressPercent} compact />
          ) : (
            <span className="text-[0.75rem] text-muted-foreground/60">—</span>
          )}
        </span>

        <span className="hidden w-32 shrink-0 items-center gap-1.5 text-[0.8125rem] text-muted-foreground lg:flex">
          {folder ? (
            <>
              <FolderOpen aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{folder.name}</span>
            </>
          ) : (
            <span className="text-muted-foreground/60">No folder</span>
          )}
        </span>

        <span className="hidden w-24 shrink-0 text-[0.8125rem] text-muted-foreground md:block">
          {itemTypeMeta[item.type].label}
        </span>

        <span
          title={item.creationDate ? `Created: ${formatFullDateTime(item.creationDate)}` : undefined}
          className="hidden w-20 shrink-0 text-right text-[0.8125rem] tabular-nums text-muted-foreground transition-colors hover:text-foreground xl:block"
        >
          {formatRelativeShort(item.creationDate)}
        </span>

        <span
          title={updatedDate ? `${inTrash ? "Deleted" : "Updated"}: ${formatFullDateTime(updatedDate)}` : undefined}
          className="hidden w-20 shrink-0 text-right text-[0.8125rem] tabular-nums text-muted-foreground transition-colors hover:text-foreground sm:block"
        >
          {formatRelativeShort(updatedDate)}
        </span>
      </button>

      <span className="flex w-[6.5rem] shrink-0 items-center justify-end gap-0.5">
        {inTrash ? null : (
          <>
            <span className="hidden items-center gap-0.5 opacity-0 transition-opacity duration-150 focus-within:opacity-100 group-hover:opacity-100 md:flex">
              <QuickActions item={item} totpCode={totp?.code} />
            </span>
            <IconButton
              size="sm"
              tooltip={false}
              label={item.favorite ? "Remove favorite" : "Add to favorites"}
              onClick={() => onToggleFavorite(item)}
              className={cn(
                item.favorite
                  ? "text-primary"
                  : "opacity-0 transition-opacity duration-150 focus-visible:opacity-100 group-hover:opacity-100",
              )}
            >
              <Star className={item.favorite ? "fill-primary" : undefined} />
            </IconButton>
          </>
        )}
        <ItemActions item={item} onRequestPurge={onRequestPurge} />
      </span>
    </li>
  );
});
