"use client";

import React from "react";
import { Copy, ExternalLink, KeyRound, Timer, User } from "lucide-react";

import { safeHref } from "@/shared/format/format";
import { useCopy } from "@/shared/hooks/use-copy";
import { ItemType, type VaultItem } from "@/features/vault/model/item";
import { IconButton } from "@/shared/ui/button/IconButton";
import { DropdownMenu } from "@/shared/ui/dropdown/DropdownMenu";

/**
 * A compact copy menu keeps row hover actions limited to one control while
 * retaining each contextually available credential action.
 */
export const QuickActions: React.FC<{ item?: VaultItem; cipher?: VaultItem; totpCode?: string }> = ({
  item: propItem,
  cipher: propCipher,
  totpCode,
}) => {
  const item = propItem || propCipher;
  const { copy } = useCopy();

  if (!item) return null;
  const actions: { key: string; label: string; icon: React.ReactNode; run: () => void }[] = [];

  if (item.type === ItemType.Login) {
    const login = item.login;
    if (login?.username) {
      actions.push({
        key: `${item.id}-username`,
        label: "Copy username",
        icon: <User />,
        run: () => void copy(login.username, { label: "Username", key: `${item.id}-username` }),
      });
    }
    if (login?.password) {
      actions.push({
        key: `${item.id}-password`,
        label: "Copy password",
        icon: <KeyRound />,
        run: () => void copy(login.password, { label: "Password", key: `${item.id}-password` }),
      });
    }
    if (login?.totp && totpCode && totpCode !== "------") {
      actions.push({
        key: `${item.id}-totp`,
        label: "Copy one-time code",
        icon: <Timer />,
        run: () => void copy(totpCode, { label: "One-time code", key: `${item.id}-totp` }),
      });
    }
    if (login?.totp?.trim()) {
      actions.push({
        key: `${item.id}-authenticator-key`,
        label: "Copy authenticator key",
        icon: <KeyRound />,
        run: () =>
          void copy(login.totp, {
            label: "Authenticator key",
            key: `${item.id}-authenticator-key`,
          }),
      });
    }
    const href = safeHref(login?.uris?.find((uri) => uri.uri.trim())?.uri);
    if (href) {
      actions.push({
        key: `${item.id}-open`,
        label: "Open website",
        icon: <ExternalLink />,
        run: () => window.open(href, "_blank", "noopener,noreferrer"),
      });
    }
  }

  if (item.type === ItemType.Card && item.card?.number) {
    actions.push({
      key: `${item.id}-number`,
      label: "Copy card number",
      icon: <KeyRound />,
      run: () => void copy(item.card?.number, { label: "Card number", key: `${item.id}-number` }),
    });
  }

  if (item.type === ItemType.Card && item.card?.code) {
    actions.push({
      key: `${item.id}-security-code`,
      label: "Copy security code",
      icon: <KeyRound />,
      run: () =>
        void copy(item.card?.code, { label: "Security code", key: `${item.id}-security-code` }),
    });
  }

  const pubKey = item.server?.publicKey || item.sshKey?.publicKey;
  if (item.type === ItemType.Server && pubKey) {
    actions.push({
      key: `${item.id}-pub`,
      label: "Copy public key",
      icon: <KeyRound />,
      run: () => void copy(pubKey, { label: "Public key", key: `${item.id}-pub` }),
    });
  }

  if (actions.length === 0) return null;

  return (
    <DropdownMenu
      align="right"
      menuClassName="min-w-52"
      items={actions.map((action) => ({
        label: action.label,
        icon: action.icon,
        onClick: action.run,
      }))}
      trigger={
        <IconButton size="sm" label="Copy or open item details" tooltip={false}>
          <Copy />
        </IconButton>
      }
    />
  );
};
