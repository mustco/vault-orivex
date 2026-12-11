"use client";

import React, { useState } from "react";
import {
  ArchiveRestore,
  FolderInput,
  FolderOpen,
  Star,
  Trash2,
  X,
  XCircle,
} from "lucide-react";

import { pluralize } from "@/shared/format/format";
import { getUserFacingErrorMessage } from "@/shared/errors/user-facing-error";
import { staticFilters } from "@/features/vault/model/item-helpers";
import { useVaultStore } from "@/features/vault/api/vault";
import { Button } from "@/shared/ui/button/Button";
import { IconButton } from "@/shared/ui/button/IconButton";
import {
  DropdownItem,
  DropdownLabel,
  DropdownMenu,
  DropdownScroll,
} from "@/shared/ui/dropdown/DropdownMenu";
import { ConfirmationDialog } from "@/shared/ui/modal/ConfirmationDialog";
import { toast } from "@/shared/ui/toast/Toast";

/**
 * Floating batch-action bar.
 */
import { useTranslation } from "@/shared/i18n";

/**
 * Floating batch-action bar.
 */
export const BatchActionBar: React.FC = () => {
  const items = useVaultStore((state) => state.items);
  const selectedItemIds = useVaultStore((state) => state.selectedItemIds);
  const clearSelection = useVaultStore((state) => state.clearSelection);
  const selectedFilter = useVaultStore((state) => state.selectedFilter);
  const folders = useVaultStore((state) => state.folders);
  const batchTrash = useVaultStore((state) => state.batchTrash);
  const batchRestore = useVaultStore((state) => state.batchRestore);
  const batchPurge = useVaultStore((state) => state.batchPurge);
  const batchMoveToFolder = useVaultStore((state) => state.batchMoveToFolder);
  const { t, isIndonesian } = useTranslation();

  const [purgeOpen, setPurgeOpen] = useState(false);
  const [isWorking, setIsWorking] = useState(false);

  const count = selectedItemIds.length;
  const inTrash = selectedFilter === staticFilters.trash;
  const noun = isIndonesian ? "item" : pluralize(count, "item");

  const run = async (action: () => Promise<void>, message: string, fallback: string) => {
    setIsWorking(true);
    try {
      await action();
      toast.success(message);
    } catch (error) {
      toast.error(getUserFacingErrorMessage(error, fallback));
    } finally {
      setIsWorking(false);
    }
  };

  const favoriteSelection = async () => {
    const ids = [...selectedItemIds];
    const targets = items.filter((item) => ids.includes(item.id) && !item.favorite);
    if (targets.length === 0) {
      toast.info(isIndonesian ? "Semua item yang dipilih sudah menjadi favorit." : "Every selected item is already a favorite.");
      return;
    }

    setIsWorking(true);
    try {
      const { toggleFavorite } = useVaultStore.getState();
      for (const item of targets) {
        await toggleFavorite(item.id);
      }
      toast.success(
        isIndonesian
          ? `${targets.length} item ditandai sebagai favorit`
          : `${targets.length} ${pluralize(targets.length, "item")} favorited`,
      );
    } catch (error) {
      toast.error(
        getUserFacingErrorMessage(
          error,
          isIndonesian ? "Gagal memperbarui item ini. Coba lagi." : "We could not update these items. Try again.",
        ),
      );
    } finally {
      setIsWorking(false);
    }
  };

  if (count === 0) return null;

  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-3 lg:left-64">
        <div
          role="region"
          aria-label={isIndonesian ? "Aksi pilihan massal" : "Selection actions"}
          className="animate-rise pointer-events-auto flex w-fit max-w-[calc(100vw-1.5rem)] flex-wrap items-center gap-2 rounded-xl border border-border bg-popover px-3 py-2.5 shadow-float"
        >
          <span className="flex items-center gap-2 text-[0.8125rem] font-medium">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-primary text-[0.75rem] tabular-nums text-primary-foreground">
              {count}
            </span>
            <span className="hidden sm:inline">
              {isIndonesian ? `${noun} dipilih` : `${noun} selected`}
            </span>
          </span>

          <span className="hidden h-4 w-px bg-border sm:block" />

          {inTrash ? (
            <>
              <Button
                variant="outline"
                size="sm"
                loading={isWorking}
                startIcon={<ArchiveRestore aria-hidden="true" />}
                onClick={() =>
                  void run(
                    async () => {
                      await batchRestore(selectedItemIds);
                      clearSelection();
                    },
                    isIndonesian ? `Memulihkan ${count} ${noun}` : `Restored ${count} ${noun}`,
                    isIndonesian ? "Gagal memulihkan item brankas." : "Unable to restore the encrypted vault items.",
                  )
                }
              >
                {t.common.restore}
              </Button>
              <Button
                variant="danger-outline"
                size="sm"
                loading={isWorking}
                startIcon={<XCircle aria-hidden="true" />}
                onClick={() => setPurgeOpen(true)}
              >
                {t.vault.permanentlyDelete}
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="outline"
                size="sm"
                loading={isWorking}
                startIcon={<Star aria-hidden="true" />}
                onClick={() => void favoriteSelection()}
              >
                {t.nav.favorites}
              </Button>

              <DropdownMenu
                align="right"
                trigger={
                  <Button
                    variant="outline"
                    size="sm"
                    loading={isWorking}
                    startIcon={<FolderInput aria-hidden="true" />}
                  >
                    {t.vault.moveToFolder}
                  </Button>
                }
              >
                <DropdownLabel>
                  {isIndonesian ? `Pindahkan ${count} ${noun}` : `Move ${count} ${noun}`}
                </DropdownLabel>
                <DropdownScroll>
                  <DropdownItem
                    icon={<FolderInput />}
                    onClick={() =>
                      void run(
                        async () => {
                          await batchMoveToFolder(selectedItemIds, null);
                          clearSelection();
                        },
                        isIndonesian
                          ? `Memindahkan ${count} ${noun} ke Tanpa folder`
                          : `Moved ${count} ${noun} to No folder`,
                        isIndonesian
                          ? "Gagal memindahkan item brankas."
                          : "Unable to move the encrypted vault items.",
                      )
                    }
                  >
                    {t.item.noFolder}
                  </DropdownItem>
                  {folders.map((folder) => (
                    <DropdownItem
                      key={folder.id}
                      icon={<FolderOpen />}
                      onClick={() =>
                        void run(
                          async () => {
                            await batchMoveToFolder(selectedItemIds, folder.id);
                            clearSelection();
                          },
                          isIndonesian
                            ? `Memindahkan ${count} ${noun} ke ${folder.name}`
                            : `Moved ${count} ${noun} to ${folder.name}`,
                          isIndonesian
                            ? "Gagal memindahkan item brankas."
                            : "Unable to move the encrypted vault items.",
                        )
                      }
                    >
                      {folder.name}
                    </DropdownItem>
                  ))}
                </DropdownScroll>
              </DropdownMenu>

              <Button
                variant="danger-outline"
                size="sm"
                loading={isWorking}
                startIcon={<Trash2 aria-hidden="true" />}
                onClick={() =>
                  void run(
                    async () => {
                      await batchTrash(selectedItemIds);
                      clearSelection();
                    },
                    isIndonesian
                      ? `Memindahkan ${count} ${noun} ke sampah`
                      : `Moved ${count} ${noun} to trash`,
                    isIndonesian
                      ? "Gagal memindahkan item brankas ke sampah."
                      : "Unable to move the encrypted vault items to Trash.",
                  )
                }
              >
                {t.common.trash}
              </Button>
            </>
          )}

          <IconButton
            size="sm"
            label={isIndonesian ? "Batalkan pilihan" : "Clear selection"}
            onClick={clearSelection}
            className="text-muted-foreground"
          >
            <X />
          </IconButton>
        </div>
      </div>

      <ConfirmationDialog
        isOpen={purgeOpen}
        title={
          isIndonesian
            ? `Hapus permanen ${count} ${noun}?`
            : `Delete ${count} ${noun} permanently?`
        }
        body={
          isIndonesian
            ? "Item terenkripsi dan lampiran berkas akan dihapus selamanya. Tindakan ini tidak dapat dibatalkan."
            : "Encrypted items and attachments will be deleted forever. This cannot be undone."
        }
        confirmLabel={t.vault.permanentlyDelete}
        cancelLabel={t.common.cancel}
        tone="danger"
        loading={isWorking}
        onConfirm={() => {
          void run(
            async () => {
              await batchPurge(selectedItemIds);
              clearSelection();
            },
            isIndonesian
              ? `Berhasil menghapus permanen ${count} ${noun}`
              : `Permanently deleted ${count} ${noun}`,
            isIndonesian
              ? "Gagal menghapus item brankas."
              : "Unable to delete the encrypted vault items.",
          );
          setPurgeOpen(false);
        }}
        onClose={() => setPurgeOpen(false)}
      />
    </>
  );
};
