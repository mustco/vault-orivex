"use client";

import React from "react";
import {
  ArchiveRestore,
  Copy,
  FolderInput,
  FolderOpen,
  MoreVertical,
  PencilLine,
  Star,
  StarOff,
  Trash2,
  XCircle,
} from "lucide-react";

import { useVaultStore } from "@/features/vault/state/vault-store";
import type { VaultItem } from "@/features/vault/model/item";
import { IconButton } from "@/shared/ui/button/IconButton";
import {
  DropdownItem,
  DropdownLabel,
  DropdownMenu,
  DropdownScroll,
  DropdownSeparator,
} from "@/shared/ui/dropdown/DropdownMenu";
import { toast } from "@/shared/ui/toast/Toast";
import { getUserFacingErrorMessage } from "@/shared/errors/user-facing-error";

export interface ItemActionsProps {
  item?: VaultItem;
  cipher?: VaultItem; // Compatibility alias
  onRequestPurge: (item: VaultItem) => void;
  triggerSize?: "sm" | "md";
}

/** Per-item action menu. Every mutation still goes through the encrypted vault store. */
export const ItemActions: React.FC<ItemActionsProps> = ({
  item: propItem,
  cipher: propCipher,
  onRequestPurge,
  triggerSize = "sm",
}) => {
  const item = propItem || propCipher;
  const folders = useVaultStore((state) => state.folders);
  const openItemModal = useVaultStore((state) => state.openItemModal);
  const toggleFavorite = useVaultStore((state) => state.toggleFavorite);
  const moveItemToFolder = useVaultStore((state) => state.moveItemToFolder);
  const trashItem = useVaultStore((state) => state.trashItem);
  const restoreItem = useVaultStore((state) => state.restoreItem);
  const saveItem = useVaultStore((state) => state.saveItem);

  if (!item) return null;
  const trashed = Boolean(item.deletedDate);

  const run = async (action: () => Promise<unknown>, message: string, fallback: string) => {
    try {
      await action();
      toast.success(message);
    } catch (error) {
      toast.error(getUserFacingErrorMessage(error, fallback));
    }
  };

  const duplicate = () =>
    run(
      () => saveItem({ ...item, id: undefined, name: `${item.name} (Copy)` }),
      `Copied ${item.name}`,
      "Unable to copy the encrypted vault item.",
    );

  return (
    <DropdownMenu
      align="right"
      menuClassName="min-w-56"
      trigger={
        <IconButton
          size={triggerSize}
          label={`More actions for ${item.name}`}
          tooltip={false}
        >
          <MoreVertical />
        </IconButton>
      }
    >
      {trashed ? (
        <>
          <DropdownItem
            icon={<ArchiveRestore />}
            onClick={() =>
              void run(
                () => restoreItem(item.id),
                `"${item.name}" restored`,
                "Unable to restore the encrypted vault item.",
              )
            }
          >
            Restore item
          </DropdownItem>
          <DropdownSeparator />
          <DropdownItem icon={<XCircle />} tone="danger" onClick={() => onRequestPurge(item)}>
            Delete permanently
          </DropdownItem>
        </>
      ) : (
        <>
          <DropdownItem
            icon={<PencilLine />}
            onClick={() => openItemModal("edit", item.type, item.id)}
          >
            Edit item
          </DropdownItem>
          <DropdownItem
            icon={item.favorite ? <StarOff /> : <Star />}
            onClick={() =>
              void run(
                () => toggleFavorite(item.id),
                item.favorite ? "Removed from favorites" : "Added to favorites",
                "Unable to update the encrypted vault item.",
              )
            }
          >
            {item.favorite ? "Remove favorite" : "Add to favorites"}
          </DropdownItem>
          <DropdownItem icon={<Copy />} onClick={() => void duplicate()}>
            Duplicate item
          </DropdownItem>

          <DropdownSeparator />
          <DropdownLabel>Move to folder</DropdownLabel>
          <DropdownScroll>
            <DropdownItem
              icon={<FolderInput />}
              disabled={!item.folderId}
              hint={!item.folderId ? "Current" : undefined}
              onClick={() =>
                void run(
                  () => moveItemToFolder(item.id, null),
                  "Moved to No folder",
                  "Unable to move the encrypted vault item.",
                )
              }
            >
              No folder
            </DropdownItem>
            {folders.map((folder) => (
              <DropdownItem
                key={folder.id}
                icon={<FolderOpen />}
                disabled={item.folderId === folder.id}
                hint={item.folderId === folder.id ? "Current" : undefined}
                onClick={() =>
                  void run(
                    () => moveItemToFolder(item.id, folder.id),
                    `Moved to ${folder.name}`,
                    "Unable to move the encrypted vault item.",
                  )
                }
              >
                {folder.name}
              </DropdownItem>
            ))}
          </DropdownScroll>

          <DropdownSeparator />
          <DropdownItem
            icon={<Trash2 />}
            tone="danger"
            onClick={() =>
              void run(
                () => trashItem(item.id),
                `"${item.name}" moved to trash`,
                "Unable to move the encrypted vault item to Trash.",
              )
            }
          >
            Move to trash
          </DropdownItem>
        </>
      )}
    </DropdownMenu>
  );
};
