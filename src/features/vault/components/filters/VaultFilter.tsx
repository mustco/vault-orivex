"use client";

import React from "react";
import {
  FolderOpen,
  FolderPlus,
  LayoutGrid,
  MoreHorizontal,
  PencilLine,
  Star,
  Trash2,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/shared/styles/cn";
import { useVaultStore } from "@/features/vault/state/vault-store";
import {
  folderFilterKey,
  itemTypeMeta,
  itemTypeOrder,
  staticFilters,
  typeFilterKey,
} from "@/features/vault/model/item-helpers";
import { countVaultFilters } from "@/features/vault/model/selectors";
import { Eyebrow } from "@/shared/ui/badge/Badge";
import { IconButton } from "@/shared/ui/button/IconButton";
import { DropdownMenu } from "@/shared/ui/dropdown/DropdownMenu";
import { ScrollArea } from "@/shared/ui/scroll-area/ScrollArea";
import type { FolderView } from "@/features/vault/model/folder";

export interface VaultFilterProps {
  /** Lets the compact filter sheet close after the visitor selects a view. */
  onSelect?: () => void;
  className?: string;
}

const GROUP_INSET = "mx-3";
const SCROLL_INSET = "mx-1";
const SCROLL_PADDING = "px-2";

function setCustomDragImage(e: React.DragEvent, name: string) {
  const dragPill = document.createElement("div");
  dragPill.style.position = "fixed";
  dragPill.style.top = "-9999px";
  dragPill.style.left = "-9999px";
  dragPill.style.display = "flex";
  dragPill.style.alignItems = "center";
  dragPill.style.gap = "8px";
  dragPill.style.padding = "6px 14px";
  dragPill.style.borderRadius = "8px";
  dragPill.style.backgroundColor = "rgba(24, 24, 27, 0.96)";
  dragPill.style.color = "#ffffff";
  dragPill.style.border = "1px solid rgba(255, 255, 255, 0.15)";
  dragPill.style.boxShadow = "0 12px 28px rgba(0, 0, 0, 0.4)";
  dragPill.style.fontSize = "13px";
  dragPill.style.fontWeight = "500";
  dragPill.style.zIndex = "99999";
  dragPill.style.pointerEvents = "none";
  dragPill.style.whiteSpace = "nowrap";

  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("width", "15");
  svg.setAttribute("height", "15");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.style.color = "#10b981";

  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute(
    "d",
    "M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 8 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z",
  );
  svg.appendChild(path);

  const span = document.createElement("span");
  span.textContent = name;

  dragPill.appendChild(svg);
  dragPill.appendChild(span);

  document.body.appendChild(dragPill);
  e.dataTransfer.setDragImage(dragPill, 20, 15);
  requestAnimationFrame(() => {
    if (document.body.contains(dragPill)) {
      document.body.removeChild(dragPill);
    }
  });
}

import { useTranslation } from "@/shared/i18n";
import { ItemType } from "@/features/vault/model/item";

export const VaultFilter: React.FC<VaultFilterProps> = ({ onSelect, className }) => {
  const items = useVaultStore((state) => state.items);
  const folders = useVaultStore((state) => state.folders);
  const selectedFilter = useVaultStore((state) => state.selectedFilter);
  const setSelectedFilter = useVaultStore((state) => state.setSelectedFilter);
  const openFolderModal = useVaultStore((state) => state.openFolderModal);
  const reorderFolders = useVaultStore((state) => state.reorderFolders);
  const { t, isIndonesian } = useTranslation();

  const [draggedFolderId, setDraggedFolderId] = React.useState<string | null>(null);
  const [previewFolders, setPreviewFolders] = React.useState<FolderView[] | null>(null);

  const displayFolders = previewFolders ?? folders;

  const counts = React.useMemo(() => countVaultFilters(items), [items]);

  const choose = (filter: string) => {
    setSelectedFilter(filter);
    onSelect?.();
  };

  const handleDragStart = (e: React.DragEvent<HTMLLIElement>, folder: FolderView) => {
    e.dataTransfer.setData("text/plain", folder.id);
    e.dataTransfer.effectAllowed = "move";
    setCustomDragImage(e, folder.name);
    setDraggedFolderId(folder.id);
    setPreviewFolders(folders);
  };

  const handleDragOver = (e: React.DragEvent<HTMLLIElement>, targetFolderId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";

    if (!draggedFolderId || draggedFolderId === targetFolderId) return;

    setPreviewFolders((current) => {
      const list = current ?? folders;
      const fromIndex = list.findIndex((f) => f.id === draggedFolderId);
      const toIndex = list.findIndex((f) => f.id === targetFolderId);
      if (fromIndex === -1 || toIndex === -1 || fromIndex === toIndex) return list;

      const next = [...list];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  };

  const handleDragOverNoFolder = (e: React.DragEvent<HTMLLIElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (!draggedFolderId) return;

    setPreviewFolders((current) => {
      const list = current ?? folders;
      const fromIndex = list.findIndex((f) => f.id === draggedFolderId);
      if (fromIndex === -1 || fromIndex === list.length - 1) return list;

      const next = [...list];
      const [moved] = next.splice(fromIndex, 1);
      next.push(moved);
      return next;
    });
  };

  const handleDropOrEnd = () => {
    if (previewFolders && draggedFolderId) {
      const changed = previewFolders.some((f, idx) => f.id !== folders[idx]?.id);
      if (changed) {
        reorderFolders(previewFolders.map((f) => f.id));
      }
    }
    setDraggedFolderId(null);
    setPreviewFolders(null);
  };

  const getTypeLabel = (type: ItemType): string => {
    switch (type) {
      case ItemType.Login: return t.nav.logins;
      case ItemType.Card: return t.nav.cards;
      case ItemType.Identity: return t.nav.identities;
      case ItemType.SecureNote: return t.nav.secureNotes;
      case ItemType.Server: return t.nav.servers;
      default: return "Items";
    }
  };

  const row = (
    key: string,
    label: string,
    Icon: LucideIcon,
    itemCount: number,
    trailing?: React.ReactNode,
    extraLiProps?: React.LiHTMLAttributes<HTMLLIElement>,
  ) => {
    const active = selectedFilter === key;
    return (
      <li key={key} className="group/row relative flex min-w-0 items-center" {...extraLiProps}>
        <button
          type="button"
          onClick={() => choose(key)}
          aria-current={active ? "true" : undefined}
          className={cn(
            "flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-md py-2 pl-2.5 pr-2 text-left text-[0.8125rem] outline-none transition-colors duration-200",
            "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
            active
              ? "bg-primary/10 font-medium text-primary"
              : "text-muted-foreground hover:bg-primary/5 hover:text-foreground",
          )}
        >
          <Icon
            aria-hidden="true"
            className={cn(
              "h-4 w-4 shrink-0",
              active && "text-primary",
              key === staticFilters.favorites && active && "fill-current",
            )}
          />
          <span className="min-w-0 flex-1 truncate">{label}</span>
          <span
            className={cn(
              "shrink-0 text-[0.75rem] tabular-nums",
              trailing && "group-hover/row:opacity-0 group-focus-within/row:opacity-0",
              active ? "text-accent-foreground/70" : "text-muted-foreground/70",
            )}
          >
            {itemCount}
          </span>
        </button>
        {trailing ? (
          <span className="absolute right-1 opacity-0 transition-opacity duration-150 focus-within:opacity-100 group-hover/row:opacity-100">
            {trailing}
          </span>
        ) : null}
      </li>
    );
  };

  return (
    <aside className={cn("flex min-h-0 flex-col", className)} aria-label="Vault filters">
      <ul className={cn("flex shrink-0 flex-col gap-0.5", GROUP_INSET)}>
        {row(staticFilters.all, t.nav.allItems, LayoutGrid, counts.active)}
        {row(
          staticFilters.favorites,
          t.nav.favorites,
          Star,
          counts.favorites,
        )}
      </ul>

      <div className={cn("mt-6 flex shrink-0 flex-col gap-1.5", GROUP_INSET)}>
        <Eyebrow className="px-2.5">{t.nav.types}</Eyebrow>
        <ul className="flex flex-col gap-0.5">
          {itemTypeOrder.map((type) =>
            row(
              typeFilterKey(type),
              getTypeLabel(type),
              itemTypeMeta[type].icon,
              counts.byType[type],
            ),
          )}
        </ul>
      </div>

      <div className="mt-6 flex min-h-0 flex-1 flex-col gap-1.5">
        <div className={cn("flex items-center justify-between gap-2 pl-2.5", GROUP_INSET)}>
          <Eyebrow>{t.nav.folders}</Eyebrow>
          <IconButton size="sm" label={t.folder.newFolder} onClick={() => openFolderModal(null)}>
            <FolderPlus />
          </IconButton>
        </div>
        <ScrollArea wrapperClassName={SCROLL_INSET} className={SCROLL_PADDING}>
          <ul aria-label="Folders" className="flex flex-col gap-0.5">
            {displayFolders.map((folder) => {
              const active = selectedFilter === folderFilterKey(folder.id);
              const isDragging = draggedFolderId === folder.id;
              const itemCount = counts.byFolderId[folder.id] ?? 0;

              return (
                <li
                  key={folder.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, folder)}
                  onDragOver={(e) => handleDragOver(e, folder.id)}
                  onDrop={handleDropOrEnd}
                  onDragEnd={handleDropOrEnd}
                  className={cn(
                    "group/row relative flex min-w-0 items-center rounded-md transition-all duration-200",
                    isDragging &&
                      "bg-primary/10 border border-dashed border-primary/40 rounded-md scale-[0.99]",
                  )}
                >
                  <button
                    type="button"
                    onClick={() => choose(folderFilterKey(folder.id))}
                    aria-current={active ? "true" : undefined}
                    className={cn(
                      "flex min-w-0 flex-1 cursor-grab active:cursor-grabbing items-center gap-2.5 rounded-md py-2 pl-2.5 pr-2 text-left text-[0.8125rem] outline-none transition-colors duration-200 select-none",
                      "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
                      active
                        ? "bg-primary/10 font-medium text-primary"
                        : isDragging
                          ? "text-primary font-medium"
                          : "text-muted-foreground hover:bg-primary/5 hover:text-foreground",
                    )}
                  >
                    <FolderOpen
                      aria-hidden="true"
                      className={cn("h-4 w-4 shrink-0", (active || isDragging) && "text-primary")}
                    />
                    <span className="min-w-0 flex-1 truncate">{folder.name}</span>
                    <span
                      className={cn(
                        "shrink-0 text-[0.75rem] tabular-nums",
                        "group-hover/row:opacity-0 group-focus-within/row:opacity-0",
                        active || isDragging
                          ? "text-accent-foreground/70"
                          : "text-muted-foreground/70",
                      )}
                    >
                      {itemCount}
                    </span>
                  </button>
                  {!isDragging && (
                    <span
                      className="absolute right-1 opacity-0 transition-opacity duration-150 focus-within:opacity-100 group-hover/row:opacity-100"
                      onMouseDown={(e) => e.stopPropagation()}
                      draggable={false}
                    >
                      <DropdownMenu
                        align="right"
                        trigger={
                          <IconButton
                            size="sm"
                            label={isIndonesian ? `Opsi untuk ${folder.name}` : `Options for ${folder.name}`}
                            tooltip={false}
                          >
                            <MoreHorizontal />
                          </IconButton>
                        }
                        items={[
                          {
                            label: t.folder.editFolder,
                            icon: <PencilLine />,
                            onClick: () => openFolderModal(folder),
                          },
                        ]}
                      />
                    </span>
                  )}
                </li>
              );
            })}
            {row(
              staticFilters.noFolder,
              t.item.noFolder,
              FolderOpen,
              counts.noFolder,
              undefined,
              {
                onDragOver: handleDragOverNoFolder,
                onDrop: handleDropOrEnd,
              },
            )}
          </ul>
        </ScrollArea>
      </div>

      <ul
        className={cn(
          "mt-4 flex shrink-0 flex-col gap-0.5 border-t border-border pt-4",
          GROUP_INSET,
        )}
      >
        {row(staticFilters.trash, t.nav.trash, Trash2, counts.trash)}
      </ul>
    </aside>
  );
};
