"use client";

import React, { useState } from "react";

import { RequireUnlockedVault } from "@/features/vault/components/session/RequireUnlockedVault";
import { SideNav } from "@/app/(dashboard)/_components/sidenav/SideNav";
import { WebHeader } from "@/app/(dashboard)/_components/header/WebHeader";
import { Drawer } from "@/shared/ui/modal/Drawer";
import { ItemFormDialog } from "@/features/vault/components/editor/ItemFormDialog";
import { FolderModal } from "@/features/vault/components/folders/FolderModal";
import { BatchActionBar } from "@/features/vault/components/items/BatchActionBar";
import { VaultSessionProvider } from "@/features/vault/components/session/VaultSessionProvider";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  return (
    <VaultSessionProvider>
      <RequireUnlockedVault>
        <div className="flex h-dvh w-full overflow-hidden bg-background">
          <a
            href="#main"
            className="sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[90] focus:not-sr-only focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:text-primary-foreground"
          >
            Skip to content
          </a>

          <aside className="hidden h-full w-64 shrink-0 border-r border-[#173c2e] lg:block">
            <SideNav className="h-full" />
          </aside>

          <Drawer
            open={mobileNavOpen}
            onClose={() => setMobileNavOpen(false)}
            side="left"
            ariaLabel="Main navigation"
            className="bg-[#1f4b3a]"
            bare
          >
            <SideNav onNavigate={() => setMobileNavOpen(false)} className="h-full" />
          </Drawer>

          <div className="flex h-full min-w-0 flex-1 flex-col overflow-hidden">
            <WebHeader
              onMobileMenuToggle={() => setMobileNavOpen(true)}
              isMenuOpen={mobileNavOpen}
            />
            <main id="main" className="flex min-w-0 flex-1 flex-col overflow-hidden">
              {children}
            </main>
          </div>

          {/* Global overlays for vault item modals, folder management, and batch action bar */}
          <ItemFormDialog />
          <FolderModal />
          <BatchActionBar />
        </div>
      </RequireUnlockedVault>
    </VaultSessionProvider>
  );
}
