"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";

import {
  MOBILE_MODAL_EXIT_MS,
  useMobileViewport,
  useRetainedValue,
} from "@/shared/ui/overlay";
import { useVaultStore } from "@/features/vault/state/vault-store";
import { ItemType, type VaultItem } from "@/features/vault/model/item";
import { ItemEditor } from "./ItemEditor";
import { ItemViewPanel } from "./ItemViewPanel";
import { useItemModalHistory } from "./use-item-modal-history";

type ItemOverlay = {
  mode: "view" | "edit" | "create";
  itemType: ItemType;
  itemId: string | null;
  item?: VaultItem;
  openId?: number;
};

/**
 * Routes the active vault-item overlay to the read-only panel or the editor.
 */
export const ItemFormDialog: React.FC = () => {
  const activeItemModal = useVaultStore((state) => state.activeItemModal);
  const items = useVaultStore((state) => state.items);
  const openItemModal = useVaultStore((state) => state.openItemModal);
  const closeItemModal = useVaultStore((state) => state.closeItemModal);
  const pathname = usePathname();
  const isMobileViewport = useMobileViewport();
  const closeTimerRef = useRef<number | null>(null);
  const previewItemIdRef = useRef<string | null>(null);
  const [isClosing, setIsClosing] = useState(false);

  const { isOpen, mode, itemType = ItemType.Login, itemId, openId } = activeItemModal;

  const existing = useMemo(
    () => (itemId ? items.find((item) => item.id === itemId) : undefined),
    [items, itemId],
  );

  /* An item deleted underneath an open editor should not strand the overlay. */
  const orphaned = isOpen && Boolean(itemId) && !existing;
  useEffect(() => {
    if (orphaned) closeItemModal();
  }, [closeItemModal, orphaned]);

  const open = isOpen && !orphaned;
  const closeAfterMobileExit = useCallback(() => {
    if (!isMobileViewport) {
      previewItemIdRef.current = null;
      closeItemModal();
      return;
    }

    if (closeTimerRef.current !== null) return;
    setIsClosing(true);
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      setIsClosing(false);
      previewItemIdRef.current = null;
      closeItemModal();
    }, MOBILE_MODAL_EXIT_MS);
  }, [closeItemModal, isMobileViewport]);

  useEffect(() => {
    if (open) return;

    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    previewItemIdRef.current = null;
  }, [open]);

  useEffect(
    () => () => {
      if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
    },
    [],
  );

  const {
    pushEditLayer,
    registerCloseInterceptor,
    requestClose,
    returnToPreview,
    restoreAfterCancelledBack,
  } = useItemModalHistory({ open, pathname, closeItemModal: closeAfterMobileExit });

  const openEditorFromPreview = useCallback((item: VaultItem) => {
    previewItemIdRef.current = item.id;
    pushEditLayer();
    openItemModal("edit", item.type, item.id);
  }, [openItemModal, pushEditLayer]);

  const returnToPreviewOrClose = useCallback(() => {
    if (mode === "edit" && itemId && previewItemIdRef.current === itemId) {
      openItemModal("view", itemType, itemId);
      returnToPreview();
      return;
    }

    requestClose();
  }, [itemId, itemType, mode, openItemModal, requestClose, returnToPreview]);

  const current = useMemo<ItemOverlay | null>(
    () => (open ? { mode, itemType, itemId: itemId ?? null, item: existing, openId } : null),
    [itemId, itemType, existing, mode, open, openId],
  );

  const shown = useRetainedValue(current, open, false);
  if (!shown) return null;

  if (shown.mode === "view" && shown.item) {
    return (
      <ItemViewPanel
        key={`${shown.item.id}:${shown.openId ?? 0}`}
        open={open && !isClosing}
        item={shown.item}
        onClose={requestClose}
        onEdit={() => openEditorFromPreview(shown.item!)}
      />
    );
  }

  return (
    <ItemEditor
      key={`${shown.mode}:${shown.itemId ?? "new"}:${shown.openId ?? 0}`}
      open={open && !isClosing}
      existing={shown.item}
      itemType={shown.itemType}
      itemId={shown.itemId}
      onClose={returnToPreviewOrClose}
      onSaveComplete={returnToPreviewOrClose}
      onTrashComplete={requestClose}
      registerCloseInterceptor={registerCloseInterceptor}
      onCloseCancelled={restoreAfterCancelledBack}
    />
  );
};

// Aliases for compatibility
export const CipherFormDialog = ItemFormDialog;
