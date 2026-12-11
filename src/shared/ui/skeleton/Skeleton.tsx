import React from "react";

import { cn } from "@/shared/styles/cn";

export const Skeleton: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  className,
  ...props
}) => (
  <div aria-hidden="true" className={cn("animate-pulse rounded-sm bg-muted", className)} {...props} />
);

/** Row placeholder matched to the vault list geometry. */
export const SkeletonRow: React.FC = () => (
  <div className="flex items-center gap-3 border-b border-border px-4 py-3 last:border-b-0">
    <Skeleton className="h-[1.125rem] w-[1.125rem] rounded-sm" />
    <Skeleton className="h-8 w-8 rounded-md" />
    <div className="flex min-w-0 flex-1 flex-col gap-2">
      <Skeleton className="h-3 w-40 max-w-[45%]" />
      <Skeleton className="h-2.5 w-28 max-w-[30%]" />
    </div>
    <Skeleton className="hidden h-2.5 w-20 sm:block" />
    <Skeleton className="hidden h-2.5 w-16 lg:block" />
    <Skeleton className="h-7 w-7 rounded-sm" />
  </div>
);

export const SkeletonList: React.FC<{ rows?: number }> = ({ rows = 7 }) => (
  <div role="status" aria-label="Loading vault items">
    <span className="sr-only">Loading vault items</span>
    {Array.from({ length: rows }, (_, index) => (
      <SkeletonRow key={index} />
    ))}
  </div>
);
