import React from "react";
import { getInitials } from "@/shared/identity/identifiers";
import { cn } from "@/shared/styles/cn";

export interface DynamicAvatarProps {
  id?: string;
  name?: string;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}

const AVATAR_COLORS = [
  "bg-purple-600 text-white",
  "bg-indigo-600 text-white",
  "bg-emerald-600 text-white",
  "bg-blue-600 text-white",
  "bg-teal-600 text-white",
  "bg-violet-600 text-white",
  "bg-rose-600 text-white",
  "bg-cyan-700 text-white",
  "bg-amber-600 text-white",
];

function colorFrom(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) % AVATAR_COLORS.length;
  }
  return AVATAR_COLORS[Math.abs(hash)];
}

const sizeClasses = {
  sm: "h-7 w-7 text-[0.6875rem]",
  md: "h-8 w-8 text-xs",
  lg: "h-10 w-10 text-sm",
  xl: "h-14 w-14 text-base",
};

/**
 * Clean circular avatar (ChatGPT-style) displaying user initials with a solid color.
 */
export const DynamicAvatar: React.FC<DynamicAvatarProps> = ({
  name = "Vault",
  size = "md",
  className,
}) => {
  const colorClass = colorFrom(name || "Vault");

  return (
    <span
      aria-hidden="true"
      title={name}
      className={cn(
        "inline-flex shrink-0 select-none items-center justify-center rounded-full font-sans font-medium tracking-normal",
        colorClass,
        sizeClasses[size],
        className,
      )}
    >
      {getInitials(name)}
    </span>
  );
};
