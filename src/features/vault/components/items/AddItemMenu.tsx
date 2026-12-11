"use client";

import React from "react";
import { ChevronDown, Plus } from "lucide-react";

import { useVaultStore } from "@/features/vault/state/vault-store";
import { itemTypeMeta, itemTypeOrder } from "@/features/vault/model/item-helpers";
import { Button } from "@/shared/ui/button/Button";
import { DropdownItem, DropdownLabel, DropdownMenu } from "@/shared/ui/dropdown/DropdownMenu";

import { useTranslation } from "@/shared/i18n";
import { ItemType } from "@/features/vault/model/item";

export const AddItemMenu: React.FC<{ size?: "sm" | "md"; className?: string }> = ({ size = "md", className }) => {
  const openItemModal = useVaultStore((state) => state.openItemModal);
  const { t, isIndonesian } = useTranslation();

  const getTypeMeta = (type: ItemType) => {
    const meta = itemTypeMeta[type];
    if (!isIndonesian) return meta;
    switch (type) {
      case ItemType.Login:
        return { ...meta, label: "Login Akun", hint: "Username, kata sandi, kode TOTP, dan situs web" };
      case ItemType.Card:
        return { ...meta, label: "Kartu Pembayaran", hint: "Detail kartu pembayaran untuk transaksi lebih cepat" };
      case ItemType.Identity:
        return { ...meta, label: "Identitas Pribadi", hint: "Nama lengkap, alamat, dan nomor dokumen identitas" };
      case ItemType.SecureNote:
        return { ...meta, label: "Catatan Aman", hint: "Catatan teks bebas yang tersimpan aman di brankas" };
      case ItemType.Server:
        return { ...meta, label: "Server & SSH", hint: "Login server, kunci publik/privat SSH, dan port" };
      default:
        return meta;
    }
  };

  return (
    <DropdownMenu
      align="right"
      menuClassName="min-w-60"
      triggerClassName={className}
      trigger={
        <Button variant="primary" size={size} startIcon={<Plus aria-hidden="true" />}>
          {t.item.newItem}
          <ChevronDown aria-hidden="true" className="-mr-1 h-3.5 w-3.5 opacity-70" />
        </Button>
      }
    >
      <DropdownLabel>{t.item.newItem}</DropdownLabel>
      {itemTypeOrder.map((type) => {
        const meta = getTypeMeta(type);
        const Icon = meta.icon;
        return (
          <DropdownItem
            key={type}
            icon={<Icon />}
            description={meta.hint}
            onClick={() => openItemModal("create", type)}
          >
            {meta.label}
          </DropdownItem>
        );
      })}
    </DropdownMenu>
  );
};
