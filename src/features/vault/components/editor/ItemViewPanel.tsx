"use client";

import React, { useState } from "react";
import { PencilLine, Star, Trash2, X } from "lucide-react";

import { itemTypeMeta } from "@/features/vault/model/item-helpers";
import { getUserFacingErrorMessage } from "@/shared/errors/user-facing-error";
import { useVaultStore } from "@/features/vault/state/vault-store";
import type { VaultItem } from "@/features/vault/model/item";
import { Button } from "@/shared/ui/button/Button";
import { IconButton } from "@/shared/ui/button/IconButton";
import { Drawer } from "@/shared/ui/modal/Drawer";
import { toast } from "@/shared/ui/toast/Toast";
import { ItemTypeIcon } from "@/features/vault/components/items/ItemTypeIcon";
import { ItemDetails } from "./ItemDetails";

export interface ItemViewPanelProps {
  /** False while the overlay animates shut; content is still needed to draw it. */
  open: boolean;
  item?: VaultItem;
  cipher?: VaultItem; // Compatibility alias
  onClose: () => void;
  onEdit: () => void;
}

/**
 * Read-only item panel. Rendered with the record already in hand, so its first
 * painted frame is the final one.
 */
import { useTranslation } from "@/shared/i18n";
import { ItemType } from "@/features/vault/model/item";

export const ItemViewPanel: React.FC<ItemViewPanelProps> = ({
  open,
  item: propItem,
  cipher: propCipher,
  onClose,
  onEdit,
}) => {
  const item = propItem || propCipher;
  const folders = useVaultStore((state) => state.folders);
  const toggleFavorite = useVaultStore((state) => state.toggleFavorite);
  const trashItem = useVaultStore((state) => state.trashItem);
  const uploadAttachments = useVaultStore((state) => state.uploadAttachments);
  const downloadAttachment = useVaultStore((state) => state.downloadAttachment);
  const deleteAttachment = useVaultStore((state) => state.deleteAttachment);
  const { t, isIndonesian } = useTranslation();

  const [isTrashing, setIsTrashing] = useState(false);
  const [isManagingAttachments, setIsManagingAttachments] = useState(false);

  if (!item) return null;
  const folder = folders.find((entry) => entry.id === item.folderId);

  const getTypeLabel = (type: ItemType): string => {
    if (!isIndonesian) return itemTypeMeta[type]?.label ?? "Item";
    switch (type) {
      case ItemType.Login: return "Login";
      case ItemType.Card: return "Kartu";
      case ItemType.Identity: return "Identitas";
      case ItemType.SecureNote: return "Catatan aman";
      case ItemType.Server: return "Server & SSH";
      default: return "Item";
    }
  };

  const handleTrash = async () => {
    setIsTrashing(true);
    try {
      await trashItem(item.id);
      toast.success(isIndonesian ? "Item dipindahkan ke sampah" : "Moved item to trash");
      onClose();
    } catch (error) {
      toast.error(
        getUserFacingErrorMessage(
          error,
          isIndonesian ? "Gagal memindahkan item ke sampah. Coba lagi." : "We could not move this item to trash. Try again.",
        ),
      );
    } finally {
      setIsTrashing(false);
    }
  };

  const withAttachmentBusy = async (
    action: () => Promise<void>,
    message: string,
    fallback: string,
  ) => {
    setIsManagingAttachments(true);
    try {
      await action();
      toast.success(message);
    } catch (error) {
      toast.error(getUserFacingErrorMessage(error, fallback));
    } finally {
      setIsManagingAttachments(false);
    }
  };

  return (
    <Drawer open={open} onClose={onClose} side="center" bare ariaLabel={item.name || "Item"}>
      <div className="flex min-h-0 flex-1 flex-col">
        <header className="relative flex shrink-0 items-start gap-3 border-b border-border px-4 py-2.5 pr-14 sm:px-5 sm:py-4 sm:pr-5">
          <ItemTypeIcon type={item.type} size="lg" />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <h2 className="type-title m-0 truncate text-base">{item.name || (isIndonesian ? "Tanpa nama" : "Untitled item")}</h2>
            <p className="m-0 truncate text-[0.8125rem] text-muted-foreground">
              {getTypeLabel(item.type)}
              {folder ? ` · ${folder.name}` : ""}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <IconButton
              variant="outline"
              size="lg"
              label={item.favorite ? (isIndonesian ? "Hapus dari favorit" : "Remove favorite") : (isIndonesian ? "Tambah ke favorit" : "Add to favorites")}
              className={`sm:h-9 sm:w-9${item.favorite ? " text-primary" : ""}`}
              onClick={() =>
                void toggleFavorite(item.id).catch((error: unknown) =>
                  toast.error(
                    getUserFacingErrorMessage(
                      error,
                      isIndonesian ? "Gagal memperbarui item ini. Coba lagi." : "We could not update this item. Try again.",
                    ),
                  ),
                )
              }
            >
              <Star className={item.favorite ? "fill-current" : undefined} />
            </IconButton>
            <IconButton
              size="lg"
              label={t.common.close}
              tooltip={false}
              className="absolute right-2 top-2.5 z-10 sm:static sm:h-9 sm:w-9"
              onClick={onClose}
            >
              <X className="h-8 w-8 sm:h-4 sm:w-4" />
            </IconButton>
          </div>
        </header>

        <div className="scrollbar-quiet min-h-0 flex-1 overflow-y-auto px-5 py-5">
          <ItemDetails
            item={item}
            isManagingAttachments={isManagingAttachments}
            onUploadAttachments={(files) =>
              void withAttachmentBusy(
                () => uploadAttachments(item.id, files),
                files.length === 1
                  ? (isIndonesian ? "Lampiran terenkripsi berhasil diunggah" : "Encrypted attachment uploaded")
                  : (isIndonesian ? "Lampiran terenkripsi berhasil diunggah" : "Encrypted attachments uploaded"),
                isIndonesian ? "Gagal mengunggah lampiran terenkripsi." : "Unable to upload encrypted attachment.",
              )
            }
            onDownloadAttachment={(attachmentId) =>
              void withAttachmentBusy(
                () => downloadAttachment(attachmentId),
                isIndonesian ? "Lampiran disimpan secara lokal" : "Attachment saved locally",
                isIndonesian ? "Gagal mendekripsi dan menyimpan lampiran." : "Unable to decrypt and save attachment.",
              )
            }
            onDeleteAttachment={(attachmentId) =>
              void withAttachmentBusy(
                () => deleteAttachment(attachmentId),
                isIndonesian ? "Lampiran dihapus" : "Attachment deleted",
                isIndonesian ? "Gagal menghapus lampiran terenkripsi." : "Unable to delete encrypted attachment.",
              )
            }
          />
        </div>

        <footer className="flex shrink-0 items-center gap-2 border-t border-border bg-surface px-5 py-3.5">
          <Button
            variant="danger-outline"
            loading={isTrashing}
            startIcon={<Trash2 aria-hidden="true" />}
            onClick={() => void handleTrash()}
          >
            {t.common.trash}
          </Button>
          <Button
            variant="primary"
            startIcon={<PencilLine aria-hidden="true" />}
            onClick={onEdit}
          >
            {t.common.edit}
          </Button>
          <Button
            variant="ghost"
            className="ml-auto min-w-24 justify-end px-0 sm:min-w-0 sm:justify-center sm:px-3.5"
            onClick={onClose}
          >
            {t.common.close}
          </Button>
        </footer>
      </div>
    </Drawer>
  );
};

// Aliases for compatibility
export const CipherViewPanel = ItemViewPanel;
export type CipherViewPanelProps = ItemViewPanelProps;
