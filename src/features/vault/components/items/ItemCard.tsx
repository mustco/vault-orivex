"use client";

import React from "react";
import { AlertTriangle, FolderOpen, Star } from "lucide-react";

import { cn } from "@/shared/styles/cn";
import { formatFullDateTime, formatRelativeShort, isInsecureUrl } from "@/shared/format/format";
import { itemSubtitle, itemTypeMeta } from "@/features/vault/model/item-helpers";
import { ItemType, type VaultItem } from "@/features/vault/model/item";
import type { FolderView } from "@/features/vault/model/folder";
import { Checkbox } from "@/shared/ui/toggle/Checkbox";
import { ItemTypeIcon } from "./ItemTypeIcon";
import { ItemActions } from "./ItemActions";
import { QuickActions } from "./QuickActions";
import { TotpCode } from "./TotpCode";

export interface ItemCardProps {
  item?: VaultItem;
  cipher?: VaultItem; // Compatibility alias
  folder?: FolderView;
  selected: boolean;
  inTrash: boolean;
  totp?: { code: string; progressPercent: number };
  onOpen: (item: VaultItem) => void;
  onToggleSelected: (itemId: string) => void;
  onRequestPurge: (item: VaultItem) => void;
  /** Used by the virtual list without changing the card's interactive content. */
  itemRef?: React.Ref<HTMLLIElement>;
  style?: React.CSSProperties;
}

/** Compact card used on mobile and in the optional desktop grid view. */
export const ItemCard = React.memo(function ItemCard({
  item: propItem,
  cipher: propCipher,
  folder,
  selected,
  inTrash,
  totp,
  onOpen,
  onToggleSelected,
  onRequestPurge,
  itemRef,
  style,
}: ItemCardProps) {
  const item = propItem || propCipher;
  if (!item) return null;

  const subtitle = itemSubtitle(item);
  const insecure =
    item.type === ItemType.Login &&
    Boolean(item.login?.uris?.some((uri) => isInsecureUrl(uri.uri)));
  // Keep virtualized cards at their final height while the visible card's
  // one-time code is computed. The fallback never contains a secret.
  const hasTotp = !inTrash && item.type === ItemType.Login && Boolean(item.login?.totp);

  return (
    <li
      ref={itemRef}
      style={style}
      className={cn(
        "group relative flex flex-col gap-3 rounded-lg border p-3.5 transition-colors duration-150",
        selected ? "border-primary/40 bg-accent/50" : "border-border bg-card hover:border-input",
      )}
    >
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={() => onOpen(item)}
          className="flex min-w-0 flex-1 cursor-pointer items-start gap-3 text-left outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <ItemTypeIcon type={item.type} size="md" />
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="flex items-center gap-1.5">
              <span className="truncate text-sm font-medium text-foreground">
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
              <span className="type-secret truncate text-[0.75rem] text-muted-foreground">
                {subtitle}
              </span>
            ) : null}
          </span>
        </button>

        <span className="flex shrink-0 items-center">
          <Checkbox
            checked={selected}
            onChange={() => onToggleSelected(item.id)}
            aria-label={`Select ${item.name}`}
          />
        </span>
      </div>

      {hasTotp ? (
        <div className="flex items-center justify-between gap-2 rounded-md border border-border bg-elevated px-2.5 py-1.5">
          <span className="type-label text-muted-foreground">One-time code</span>
          {totp ? (
            <TotpCode code={totp.code} progressPercent={totp.progressPercent} compact />
          ) : (
            <span
              aria-label="One-time code unavailable"
              className="inline-flex h-4 w-[4.875rem] items-center justify-end text-[0.8125rem] text-muted-foreground/60"
            >
              —
            </span>
          )}
        </div>
      ) : null}

      <div className="flex items-center justify-between gap-2 border-t border-border pt-2.5">
        <span className="flex min-w-0 items-center gap-2 text-[0.6875rem] text-muted-foreground">
          <span className="shrink-0">{itemTypeMeta[item.type].label}</span>
          <span aria-hidden="true" className="text-border">
            /
          </span>
          {folder ? (
            <span className="flex min-w-0 items-center gap-1">
              <FolderOpen aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{folder.name}</span>
            </span>
          ) : (
            <span className="shrink-0">No folder</span>
          )}
          <span aria-hidden="true" className="text-border">
            /
          </span>
          <span
            title={
              (inTrash ? item.deletedDate : item.revisionDate || item.creationDate)
                ? `${inTrash ? "Deleted" : "Updated"}: ${formatFullDateTime(
                    inTrash ? item.deletedDate : item.revisionDate || item.creationDate,
                  )}`
                : undefined
            }
            className="shrink-0 tabular-nums transition-colors hover:text-foreground"
          >
            {formatRelativeShort(
              inTrash ? item.deletedDate : item.revisionDate || item.creationDate,
            )}
          </span>
        </span>

        <span className="flex shrink-0 items-center gap-0.5">
          {inTrash ? null : <QuickActions item={item} totpCode={totp?.code} />}
          <ItemActions item={item} onRequestPurge={onRequestPurge} />
        </span>
      </div>
    </li>
  );
});
