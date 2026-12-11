"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronsUpDown, Lock, LogOut, Monitor, Moon, Sun, UserRound } from "lucide-react";

import { cn } from "@/shared/styles/cn";
import { DynamicAvatar } from "@/shared/ui/avatar/DynamicAvatar";
import {
  DropdownItem,
  DropdownLabel,
  DropdownMenu,
  DropdownSeparator,
} from "@/shared/ui/dropdown/DropdownMenu";
import { ConfirmationDialog } from "@/shared/ui/modal/ConfirmationDialog";
import { toast } from "@/shared/ui/toast/Toast";
import { useAuthStore } from "@/features/auth/api/auth";
import { useSettingsStore } from "@/shared/preferences/user-preferences-store";
import { useTranslation } from "@/shared/i18n";
import type { ThemeOption } from "@/shared/contracts/user";

const themeOptions: { value: ThemeOption; label: string; icon: typeof Sun }[] = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

export interface AccountMenuProps {
  /** Closes the mobile navigation drawer after a route-changing action. */
  onNavigate?: () => void;
  className?: string;
}

/** Account control anchoring the bottom of Nexora's navigation rail. */
export const AccountMenu: React.FC<AccountMenuProps> = ({ onNavigate, className }) => {
  const router = useRouter();
  const { user, lock, logout } = useAuthStore();
  const { preferences, setTheme } = useSettingsStore();
  const { t, isIndonesian } = useTranslation();
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const userName = user?.name || (isIndonesian ? "Brankas kamu" : "Your vault");

  const go = (href: string) => {
    onNavigate?.();
    router.push(href);
  };

  const handleLock = async () => {
    try {
      await lock();
    } catch {
      toast.error(isIndonesian ? "Gagal mengunci brankas di browser ini." : "Unable to lock the vault in this browser.");
      return;
    }
    onNavigate?.();
    router.replace("/lock");
  };

  const handleLogout = async () => {
    setIsSigningOut(true);
    try {
      await logout();
    } catch {
      toast.error(isIndonesian ? "Gagal keluar dengan bersih. Sesi lokal telah dihapus." : "Unable to sign out cleanly. The local session was cleared.");
    } finally {
      setIsSigningOut(false);
      setConfirmSignOut(false);
      onNavigate?.();
      router.replace("/login");
    }
  };

  const themeLabels = {
    light: t.settings.light,
    dark: t.settings.dark,
    system: t.settings.system,
  };

  return (
    <>
      <DropdownMenu
        side="top"
        align="left"
        className="min-w-0"
        triggerClassName="w-full"
        triggerContentClassName="w-full"
        matchTriggerWidth
        trigger={
          <button
            type="button"
            aria-label={isIndonesian ? "Buka menu akun" : "Open account menu"}
            className={cn(
              "flex w-full cursor-pointer items-center gap-2.5 rounded-lg border border-transparent px-2.5 py-2 text-left transition-colors duration-200",
              "outline-none hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              className,
            )}
          >
            <DynamicAvatar name={userName} size="sm" />
            <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
              {userName}
            </span>
            <ChevronsUpDown aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground" />
          </button>
        }
      >
        <DropdownItem icon={<UserRound />} onClick={() => go("/settings/account")}>
          {t.nav.account} ({t.nav.settings})
        </DropdownItem>

        <DropdownSeparator />
        <DropdownLabel>{t.settings.theme}</DropdownLabel>
        {themeOptions.map((option) => {
          const Icon = option.icon;
          const active = preferences.theme === option.value;
          return (
            <DropdownItem
              key={option.value}
              icon={<Icon />}
              keepOpen
              aria-pressed={active}
              hint={active ? (isIndonesian ? "Aktif" : "Active") : undefined}
              onClick={() => setTheme(option.value)}
            >
              {themeLabels[option.value] ?? option.label}
            </DropdownItem>
          );
        })}

        <DropdownSeparator />
        <DropdownItem icon={<Lock />} onClick={() => void handleLock()}>
          {t.nav.lockVault}
        </DropdownItem>
        <DropdownItem icon={<LogOut />} tone="danger" onClick={() => setConfirmSignOut(true)}>
          {t.nav.logOut}
        </DropdownItem>
      </DropdownMenu>

      <ConfirmationDialog
        isOpen={confirmSignOut}
        onClose={() => setConfirmSignOut(false)}
        onConfirm={() => void handleLogout()}
        loading={isSigningOut}
        tone="neutral"
        title={isIndonesian ? "Keluar dari Orivex Vault?" : "Log out of Orivex?"}
        body={
          isIndonesian
            ? "Brankas kamu akan segera dikunci. Kamu memerlukan kata sandi akun dan Master Password untuk masuk kembali. Tidak ada data yang dihapus."
            : "Your vault locks immediately and you will need your account password and Master Password to get back in. Nothing is deleted."
        }
        confirmLabel={t.nav.logOut}
        cancelLabel={t.common.cancel}
      />
    </>
  );
};
