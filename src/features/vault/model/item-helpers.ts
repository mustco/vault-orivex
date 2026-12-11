import {
  CreditCard,
  FileText,
  IdCard,
  KeyRound,
  Server,
  type LucideIcon,
} from "lucide-react";

import { ItemType, type VaultItem } from "@/features/vault/model/item";
import { domainFromUrl } from "@/shared/format/format";

export interface ItemTypeMeta {
  label: string;
  plural: string;
  hint: string;
  placeholder: string;
  icon: LucideIcon;
}

/** Nexora's copy and glyph for each vault item type. */
export const itemTypeMeta: Record<ItemType, ItemTypeMeta> = {
  [ItemType.Login]: {
    label: "Login",
    plural: "Logins",
    hint: "Username, password, one-time codes and websites",
    placeholder: "GitHub",
    icon: KeyRound,
  },
  [ItemType.SecureNote]: {
    label: "Secure note",
    plural: "Secure notes",
    hint: "Free-form text kept in the vault",
    placeholder: "Router recovery codes",
    icon: FileText,
  },
  [ItemType.Card]: {
    label: "Card",
    plural: "Cards",
    hint: "Payment card details for faster checkout",
    placeholder: "Personal debit card",
    icon: CreditCard,
  },
  [ItemType.Identity]: {
    label: "Identity",
    plural: "Identities",
    hint: "Names, addresses and document numbers",
    placeholder: "Home identity",
    icon: IdCard,
  },
  [ItemType.Server]: {
    label: "Server & SSH",
    plural: "Servers & SSH",
    hint: "Server logins, public/private keys and ports",
    placeholder: "Production deploy key",
    icon: Server,
  },
};

/** Order used by the add-item menu and the filter rail's type list. */
export const itemTypeOrder: ItemType[] = [
  ItemType.Login,
  ItemType.Card,
  ItemType.Identity,
  ItemType.SecureNote,
  ItemType.Server,
];

/** Short line shown under an item name in lists. */
export function itemSubtitle(item: VaultItem): string {
  switch (item.type) {
    case ItemType.Login:
      return (
        item.login?.username ||
        domainFromUrl(item.login?.uris?.[0]?.uri) ||
        "No username"
      );
    case ItemType.Card: {
      const brand = item.card?.brand || "Card";
      const last4 = item.card?.number?.slice(-4);
      return `${brand} ···· ${last4 || "••••"}`;
    }
    case ItemType.Identity:
      return (
        [item.identity?.firstName, item.identity?.lastName].filter(Boolean).join(" ") ||
        item.identity?.email ||
        "Identity"
      );
    case ItemType.SecureNote: {
      const firstLine = (item.notes ?? "").split("\n").find((line) => line.trim());
      return firstLine ? firstLine.slice(0, 72) : "Empty note";
    }
    case ItemType.Server: {
      const srv = item.server || item.sshKey;
      return (
        srv?.hostname ||
        srv?.fingerprint ||
        (srv?.keyType ? `${srv.keyType.toUpperCase()} key` : "SSH key pair")
      );
    }
    default:
      return "";
  }
}

export function itemWebsite(item: VaultItem): string {
  if (item.type !== ItemType.Login) return "";
  return domainFromUrl(item.login?.uris?.[0]?.uri);
}

/** Static filter identifiers used by the vault store's `selectedFilter`. */
export const staticFilters = {
  all: "all",
  favorites: "favorites",
  trash: "trash",
  noFolder: "folder-none",
} as const;

export function typeFilterKey(type: ItemType): string {
  return `type-${type}`;
}

export function folderFilterKey(folderId: string): string {
  return `folder-${folderId}`;
}
