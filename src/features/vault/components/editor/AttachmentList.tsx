"use client";

import React, { useRef, useState } from "react";
import { Download, FileText, Paperclip, Trash2, Upload } from "lucide-react";

import { cn } from "@/shared/styles/cn";
import { Button } from "@/shared/ui/button/Button";
import { IconButton } from "@/shared/ui/button/IconButton";
import type { ItemAttachment } from "@/features/vault/model/item";

export interface AttachmentListProps {
  attachments: ItemAttachment[];
  busy?: boolean;
  /** Omit to render read-only. */
  onUpload?: (files: File[]) => void;
  onDownload: (attachmentId: string) => void;
  onDelete?: (attachmentId: string) => void;
}

/** Encrypted attachment list. Upload, download and delete stay with the vault store. */
import { useTranslation } from "@/shared/i18n";

export const AttachmentList: React.FC<AttachmentListProps> = ({
  attachments,
  busy,
  onUpload,
  onDownload,
  onDelete,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const { t, isIndonesian } = useTranslation();

  const accept = (files: FileList | null) => {
    const list = Array.from(files ?? []);
    if (list.length === 0 || !onUpload) return;
    onUpload(list);
  };

  return (
    <div className="flex flex-col gap-3">
      {attachments.length > 0 ? (
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {attachments.map((attachment) => (
            <li
              key={attachment.id}
              className="flex items-center gap-3 rounded-md border border-border bg-elevated px-3 py-2.5"
            >
              <FileText aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-[0.8125rem] font-medium">{attachment.fileName}</span>
                <span className="text-[0.75rem] tabular-nums text-muted-foreground">
                  {attachment.sizeName}
                </span>
              </span>
              <IconButton
                size="sm"
                label={isIndonesian ? `Dekripsi dan simpan ${attachment.fileName}` : `Decrypt and save ${attachment.fileName}`}
                disabled={busy}
                onClick={() => onDownload(attachment.id)}
              >
                <Download />
              </IconButton>
              {onDelete ? (
                <IconButton
                  size="sm"
                  variant="danger"
                  label={isIndonesian ? `Hapus ${attachment.fileName}` : `Delete ${attachment.fileName}`}
                  disabled={busy}
                  onClick={() => onDelete(attachment.id)}
                >
                  <Trash2 />
                </IconButton>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}

      {onUpload ? (
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            accept(event.dataTransfer.files);
          }}
          className={cn(
            "flex flex-col items-center gap-2 rounded-lg border border-dashed px-4 py-6 text-center transition-colors duration-200",
            dragging ? "border-primary bg-primary/5" : "border-border bg-surface",
          )}
        >
          <Paperclip aria-hidden="true" className="h-5 w-5 text-muted-foreground" />
          <p className="m-0 text-[0.8125rem] text-muted-foreground">
            {t.item.dragDropHint}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            loading={busy}
            startIcon={<Upload aria-hidden="true" />}
            onClick={() => inputRef.current?.click()}
          >
            {t.item.chooseFile}
          </Button>
          <input
            ref={inputRef}
            type="file"
            multiple
            className="sr-only"
            disabled={busy}
            onChange={(event) => {
              accept(event.target.files);
              event.target.value = "";
            }}
          />
        </div>
      ) : attachments.length === 0 ? (
        <p className="m-0 text-[0.8125rem] text-muted-foreground">
          {isIndonesian ? "Tidak ada lampiran terenkripsi." : "No encrypted attachments."}
        </p>
      ) : null}
    </div>
  );
};
