"use client";

import React from "react";
import { AlertTriangle, Info } from "lucide-react";

import { cn } from "@/shared/styles/cn";
import { Button } from "@/shared/ui/button/Button";
import { Dialog } from "@/shared/ui/modal/Dialog";

export interface ConfirmationDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  /** Plain explanation of what will happen. */
  body: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "neutral";
  loading?: boolean;
  /** Extra content, e.g. an affected-items list. */
  children?: React.ReactNode;
}

export const ConfirmationDialog: React.FC<ConfirmationDialogProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  body,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "danger",
  loading,
  children,
}) => {
  const Icon = tone === "danger" ? AlertTriangle : Info;

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      size="sm"
      flushHeader
      footer={
        <div className="flex w-full flex-wrap items-center justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button
            variant={tone === "danger" ? "danger" : "primary"}
            onClick={onConfirm}
            loading={loading}
            data-autofocus
          >
            {confirmLabel}
          </Button>
        </div>
      }
    >
      <div className="flex gap-3">
        <span
          aria-hidden="true"
          className={cn(
            "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md",
            tone === "danger" ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary",
          )}
        >
          <Icon className="h-4 w-4" />
        </span>
        <div className="flex min-w-0 flex-col gap-3">
          <div className="text-sm leading-6 text-muted-foreground">{body}</div>
          {children}
        </div>
      </div>
    </Dialog>
  );
};
