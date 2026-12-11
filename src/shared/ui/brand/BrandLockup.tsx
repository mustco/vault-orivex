import React from "react";

import { cn } from "@/shared/styles/cn";

export type BrandMarkProps = React.SVGProps<SVGSVGElement>;

/**
 * Nexora's brand mark: an emerald security shield with an inner vault dial and keyhole.
 */
export function BrandMark({ className, ...props }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={cn("h-7 w-7 shrink-0", className)}
      {...props}
    >
      <defs>
        <linearGradient id="nexoraBrandGrad" x1="4" y1="4" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop stopColor="#10b981" />
          <stop offset="1" stopColor="#047857" />
        </linearGradient>
      </defs>
      {/* Shield Body */}
      <path
        d="M18 3L6 8.2v8.5c0 7.8 5.3 14.2 12 16.3 6.7-2.1 12-8.5 12-16.3V8.2L18 3z"
        fill="url(#nexoraBrandGrad)"
      />
      {/* Subtle Inner Border */}
      <path
        d="M18 5.5L8 9.8v6.9c0 6.5 4.4 12 10 13.8 5.6-1.8 10-7.3 10-13.8V9.8L18 5.5z"
        stroke="#ffffff"
        strokeWidth="1.2"
        strokeOpacity="0.25"
        fill="none"
      />
      {/* Vault Ring */}
      <circle cx="18" cy="17" r="6.5" stroke="#ffffff" strokeWidth="1.6" strokeOpacity="0.9" fill="none" />
      {/* Vault Lock & Keyhole */}
      <circle cx="18" cy="15.8" r="1.8" fill="#ffffff" />
      <path d="M17.2 17.2l-0.7 3.5h3l-0.7-3.5z" fill="#ffffff" />
    </svg>
  );
}

export interface BrandLockupProps {
  variant?: "full" | "mark";
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}

const markSize = { sm: "h-6 w-6", md: "h-7 w-7", lg: "h-9 w-9", xl: "h-12 w-12" };
const wordSize = { sm: "text-[0.9375rem]", md: "text-[1.0625rem]", lg: "text-2xl", xl: "text-3xl" };

export function BrandLockup({ variant = "full", size = "md", className }: BrandLockupProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <BrandMark className={markSize[size]} />
      {variant === "full" ? (
        <span className="flex flex-col leading-none">
          <span className={cn("type-title tracking-tight font-semibold", wordSize[size])}>Orivex</span>
          <span className="type-label mt-1 text-[0.5625rem] text-muted-foreground uppercase tracking-widest">Vault</span>
        </span>
      ) : null}
      <span className="sr-only">Orivex Vault</span>
    </span>
  );
}
