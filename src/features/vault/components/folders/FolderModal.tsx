"use client";

import React, { useMemo, useState } from "react";
import { Trash2 } from "lucide-react";

import { useRetainedValue } from "@/shared/ui/overlay";
import { useVaultStore } from "@/features/vault/state/vault-store";
import type { FolderView } from "@/features/vault/model/folder";
import { Button } from "@/shared/ui/button/Button";
import { Dialog } from "@/shared/ui/modal/Dialog";
import { ConfirmationDialog } from "@/shared/ui/modal/ConfirmationDialog";
import { TextInput } from "@/shared/ui/input/TextInput";
import { toast } from "@/shared/ui/toast/Toast";
import { getUserFacingErrorMessage } from "@/shared/errors/user-facing-error";

import { useTranslation } from "@/shared/i18n";

export const FolderModal: React.FC = () => {
  const activeFolderModal = useVaultStore((state) => state.activeFolderModal);
  const closeFolderModal = useVaultStore((state) => state.closeFolderModal);
  const { isOpen, folder } = activeFolderModal;

  const current = useMemo(
    () => (isOpen ? { folder: folder ?? null } : null),
    [folder, isOpen],
  );

  const shown = useRetainedValue(current, isOpen, false);
  if (!shown) return null;

  return (
    <FolderForm
      key={shown.folder?.id ?? "new"}
      open={isOpen}
      folder={shown.folder}
      onClose={closeFolderModal}
    />
  );
};

function FolderForm({
  open,
  folder,
  onClose,
}: {
  open: boolean;
  folder: FolderView | null;
  onClose: () => void;
}) {
  const ciphers = useVaultStore((state) => state.ciphers);
  const saveFolder = useVaultStore((state) => state.saveFolder);
  const deleteFolder = useVaultStore((state) => state.deleteFolder);
  const { t, isIndonesian } = useTranslation();

  const [name, setName] = useState(folder?.name ?? "");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const itemsInFolder = folder
    ? ciphers.filter((cipher) => cipher.folderId === folder.id && !cipher.deletedDate).length
    : 0;

  const handleSave = async (event?: React.FormEvent) => {
    event?.preventDefault();
    const trimmed = name.trim();

    if (!trimmed) {
      setError(isIndonesian ? "Harap isi nama folder." : "Give the folder a name.");
      return;
    }

    setIsSaving(true);
    try {
      await saveFolder(trimmed, folder?.id);
      toast.success(
        folder
          ? (isIndonesian ? "Folder berhasil diubah namanya" : "Folder renamed")
          : (isIndonesian ? `Folder "${trimmed}" berhasil dibuat` : `Folder "${trimmed}" created`),
      );
      onClose();
    } catch (cause) {
      toast.error(
        getUserFacingErrorMessage(
          cause,
          isIndonesian ? "Gagal menyimpan folder ini. Coba lagi." : "We could not save this folder. Try again.",
        ),
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!folder?.id) return;
    setIsSaving(true);
    try {
      await deleteFolder(folder.id);
      toast.success(isIndonesian ? `Folder "${folder.name}" dihapus` : `Folder "${folder.name}" deleted`);
      setConfirmDelete(false);
      onClose();
    } catch (cause) {
      toast.error(
        getUserFacingErrorMessage(
          cause,
          isIndonesian ? "Gagal menghapus folder ini. Coba lagi." : "We could not delete this folder. Try again.",
        ),
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <Dialog
        isOpen={open}
        onClose={onClose}
        title={folder ? t.folder.editFolder : t.folder.newFolder}
        subtitle={
          folder
            ? (isIndonesian
                ? "Item di dalamnya tetap aman — hanya nama label folder yang berubah."
                : "Items stay where they are — only the label changes.")
            : (isIndonesian
                ? "Folder mengelompokkan item di dalam brankas. Setiap item dapat dimasukkan ke satu folder."
                : "Folders group items inside this vault. An item can live in one folder.")
        }
        size="sm"
        footer={
          <div className="flex w-full flex-wrap items-center justify-between gap-2">
            {folder ? (
              <Button
                variant="danger-ghost"
                size="sm"
                startIcon={<Trash2 aria-hidden="true" />}
                disabled={isSaving}
                onClick={() => setConfirmDelete(true)}
              >
                {t.common.delete}
              </Button>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-2">
              <Button variant="ghost" onClick={onClose} disabled={isSaving}>
                {t.common.cancel}
              </Button>
              <Button variant="primary" loading={isSaving} onClick={() => void handleSave()}>
                {folder ? t.common.saveChanges : t.folder.newFolder}
              </Button>
            </div>
          </div>
        }
      >
        <form onSubmit={(event) => void handleSave(event)} noValidate>
          <TextInput
            label={t.folder.folderName}
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              if (error) setError(null);
            }}
            placeholder={t.folder.folderNamePlaceholder}
            maxLength={40}
            error={error ?? undefined}
            data-autofocus
            required
          />
        </form>
      </Dialog>

      <ConfirmationDialog
        isOpen={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => void handleDelete()}
        loading={isSaving}
        tone="danger"
        title={isIndonesian ? "Hapus folder ini?" : "Delete this folder?"}
        body={
          isIndonesian ? (
            <>
              Folder <strong className="font-medium text-foreground">{folder?.name}</strong> akan dihapus.{" "}
              {itemsInFolder} item di dalamnya akan tetap aman di brankas kamu dan dipindahkan ke{" "}
              <em>Tanpa folder</em>. Tidak ada item yang dihapus.
            </>
          ) : (
            <>
              <strong className="font-medium text-foreground">{folder?.name}</strong> will be removed.
              The {itemsInFolder} item{itemsInFolder === 1 ? "" : "s"} inside it stay in your vault and
              move to <em>No folder</em>. Nothing is deleted.
            </>
          )
        }
        confirmLabel={isIndonesian ? "Hapus folder" : "Delete folder"}
        cancelLabel={t.common.cancel}
      />
    </>
  );
}
