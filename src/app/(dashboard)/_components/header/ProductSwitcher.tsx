"use client";

import React, { useState } from "react";
import { LayoutGrid } from "lucide-react";

import { cn } from "@/shared/styles/cn";
import { DropdownItem, DropdownLabel, DropdownMenu } from "@/shared/ui/dropdown/DropdownMenu";
import { IconButton } from "@/shared/ui/button/IconButton";
import { deferredNav, primaryNav } from "@/shared/config/navigation";
import { useRouter } from "next/navigation";

/**
 * Compact product switcher. Not mounted in the current shell — the sidebar rail
 * already exposes every destination — but kept for hosts that need a header menu.
 */
export const ProductSwitcher: React.FC<{ className?: string }> = ({ className }) => {
  const router = useRouter();
  const [, setOpen] = useState(false);

  return (
    <DropdownMenu
      align="right"
      menuClassName="min-w-64"
      className={cn(className)}
      trigger={
        <IconButton label="Switch area" variant="ghost" tooltip={false}>
          <LayoutGrid />
        </IconButton>
      }
    >
      <DropdownLabel>Vault areas</DropdownLabel>
      {primaryNav.map((link) => {
        const Icon = link.icon;
        return (
          <DropdownItem
            key={link.href}
            icon={<Icon />}
            onClick={() => {
              setOpen(false);
              router.push(link.href);
            }}
          >
            {link.label}
          </DropdownItem>
        );
      })}

      <DropdownLabel>Unavailable in personal vault</DropdownLabel>
      {deferredNav.map((link) => {
        const Icon = link.icon;
        return (
          <DropdownItem
            key={link.href}
            icon={<Icon />}
            hint="Deferred"
            onClick={() => router.push(link.href)}
          >
            {link.label}
          </DropdownItem>
        );
      })}
    </DropdownMenu>
  );
};
