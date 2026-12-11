import {
  BadgeCheck,
  Download,
  KeyRound,
  Palette,
  ShieldCheck,
  Sparkles,
  Upload,
  UserRound,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export interface NavLink {
  href: string;
  label: string;
  icon: LucideIcon;
  description?: string;
}

/** Primary sidebar destinations. */
export const primaryNav: NavLink[] = [
  { href: "/vault", label: "Vault", icon: Wallet },
  { href: "/tools/generator", label: "Tools", icon: Sparkles },
  { href: "/reports", label: "Reports", icon: ShieldCheck },
  { href: "/settings/account", label: "Settings", icon: BadgeCheck },
];

export const toolsNav: NavLink[] = [
  {
    href: "/tools/generator",
    label: "Password generator",
    icon: KeyRound,
    description: "Passwords, passphrases and usernames",
  },
  {
    href: "/tools/import",
    label: "Import backup",
    icon: Upload,
    description: "Add items from an encrypted backup file",
  },
  {
    href: "/tools/export",
    label: "Export backup",
    icon: Download,
    description: "Download an encrypted copy of the vault",
  },
];

export const settingsNav: NavLink[] = [
  {
    href: "/settings/account",
    label: "Account",
    icon: UserRound,
    description: "Profile mark, display name and email",
  },
  {
    href: "/settings/security",
    label: "Security",
    icon: ShieldCheck,
    description: "Authenticator app and vault timeout",
  },
  {
    href: "/settings/appearance",
    label: "Appearance",
    icon: Palette,
    description: "Theme and language preferences",
  },
];

/** Cleaned up: No placeholder clutter */
export const deferredNav: NavLink[] = [];

/** Sidebar highlighting: section entries stay active across their subroutes. */
export function isNavActive(pathname: string, href: string): boolean {
  if (href === "/tools/generator") return pathname.startsWith("/tools");
  if (href === "/settings/account") return pathname.startsWith("/settings");
  return pathname === href || pathname.startsWith(`${href}/`);
}
