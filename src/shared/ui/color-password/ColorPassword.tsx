import React from "react";
import { cn } from "@/shared/styles/cn";

export interface ColorPasswordProps {
  password?: string;
  className?: string;
}

/**
 * Renders a secret with digits and symbols tinted so long values stay scannable.
 * Uses Nexora's semantic tokens rather than raw colours.
 */
export const ColorPassword: React.FC<ColorPasswordProps> = ({ password = "", className }) => {
  if (!password) {
    return <span className="type-secret text-muted-foreground">••••••</span>;
  }

  return (
    <span className={cn("type-secret break-all", className)}>
      {password.split("").map((char, index) => {
        let tone = "text-foreground";
        if (/[0-9]/.test(char)) tone = "text-info font-medium";
        else if (/[^A-Za-z0-9]/.test(char)) tone = "text-destructive font-medium";
        else if (/[A-Z]/.test(char)) tone = "text-foreground font-medium";

        return (
          <span key={index} className={tone}>
            {char}
          </span>
        );
      })}
    </span>
  );
};
