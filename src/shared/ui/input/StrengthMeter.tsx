"use client";

import React from "react";

import { cn } from "@/shared/styles/cn";
import { evaluatePasswordStrength } from "@/shared/security/password-strength";

const toneByScore = [
  "bg-destructive",
  "bg-destructive",
  "bg-warning",
  "bg-primary",
  "bg-primary",
];

const textByScore = [
  "text-destructive",
  "text-destructive",
  "text-warning",
  "text-primary",
  "text-primary",
];

export interface StrengthMeterProps {
  value: string;
  /** Shows the scoring feedback line under the bar. */
  showHints?: boolean;
  className?: string;
}

/**
 * Nexora's five-segment strength bar. Scoring still comes from the existing
 * `evaluatePasswordStrength` helper, so no security logic changes here.
 */
export const StrengthMeter: React.FC<StrengthMeterProps> = ({
  value,
  showHints,
  className,
}) => {
  const result = React.useMemo(() => evaluatePasswordStrength(value), [value]);
  const filled = value ? result.score + 1 : 0;

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <div className="flex items-center gap-2.5">
        <div className="flex flex-1 gap-1" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((index) => (
            <span
              key={index}
              className={cn(
                "h-1 flex-1 rounded-full transition-colors duration-200",
                index < filled ? toneByScore[result.score] : "bg-border",
              )}
            />
          ))}
        </div>
        <span
          className={cn(
            "shrink-0 text-[0.75rem] font-medium tabular-nums",
            value ? textByScore[result.score] : "text-muted-foreground",
          )}
        >
          {value ? result.label : "No password"}
        </span>
      </div>
      {showHints && value ? (
        <p className="text-[0.75rem] leading-5 text-muted-foreground">{result.feedback}</p>
      ) : null}
      <span aria-live="polite" className="sr-only">
        {value ? `Password strength: ${result.label}` : ""}
      </span>
    </div>
  );
};
