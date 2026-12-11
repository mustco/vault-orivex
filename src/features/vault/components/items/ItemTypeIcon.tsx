import React from "react";

import { cn } from "@/shared/styles/cn";
import { itemTypeMeta } from "@/features/vault/model/item-helpers";
import { ItemType } from "@/features/vault/model/item";

export interface ItemTypeIconProps {
  type: ItemType;
  size?: "sm" | "md" | "lg";
  className?: string;
}

/**
 * Square glyph tile used in lists and the editor header. Deliberately monotone
 * so long lists stay calm — type is communicated by shape, not colour.
 */
export const ItemTypeIcon: React.FC<ItemTypeIconProps> = ({ type, size = "md", className }) => {
  const Icon = itemTypeMeta[type]?.icon ?? itemTypeMeta[ItemType.Login].icon;
  const tone = {
    [ItemType.Login]: "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-400/25 dark:bg-emerald-400/10 dark:text-emerald-200",
    [ItemType.Card]: "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-400/25 dark:bg-amber-400/10 dark:text-amber-200",
    [ItemType.Identity]: "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-400/25 dark:bg-sky-400/10 dark:text-sky-200",
    [ItemType.SecureNote]: "border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-400/25 dark:bg-slate-400/10 dark:text-slate-200",
    [ItemType.Server]: "border-teal-200 bg-teal-50 text-teal-700 dark:border-teal-400/25 dark:bg-teal-400/10 dark:text-teal-200",
  }[type] ?? "border-border bg-elevated text-muted-foreground";

  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center rounded-md border",
        tone,
        size === "sm" && "h-7 w-7 [&_svg]:h-3.5 [&_svg]:w-3.5",
        size === "md" && "h-9 w-9 [&_svg]:h-4 [&_svg]:w-4",
        size === "lg" && "h-11 w-11 [&_svg]:h-5 [&_svg]:w-5",
        className,
      )}
    >
      <Icon />
    </span>
  );
};
