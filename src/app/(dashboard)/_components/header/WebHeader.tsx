"use client";

import React from "react";
import { Menu } from "lucide-react";

import { BrandLockup } from "@/shared/ui/brand/BrandLockup";
import { IconButton } from "@/shared/ui/button/IconButton";

export interface WebHeaderProps {
  onMobileMenuToggle?: () => void;
  isMenuOpen?: boolean;
}

/** Mobile-only counterpart to the fixed Nexora navigation rail. */
export const WebHeader: React.FC<WebHeaderProps> = ({ onMobileMenuToggle, isMenuOpen }) => (
  <header className="sticky top-0 z-40 flex h-14 shrink-0 items-center gap-3 border-b border-border bg-background/90 px-4 backdrop-blur lg:hidden">
    {onMobileMenuToggle ? (
      <IconButton
        label="Open navigation"
        variant="outline"
        onClick={onMobileMenuToggle}
        aria-expanded={isMenuOpen}
        tooltip={false}
      >
        <Menu />
      </IconButton>
    ) : null}
    <BrandLockup size="sm" />
  </header>
);
