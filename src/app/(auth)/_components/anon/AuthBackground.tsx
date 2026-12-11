import React from "react";

/**
 * Modern ambient backdrop for Nexora Vault:
 * A subtle radial mesh glow and fine dot-matrix grid without cartoon doodles.
 */
export const AuthBackground: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden select-none z-0"
    >
      {/* Ambient center emerald mesh glow */}
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[550px] w-[550px] rounded-full bg-emerald-500/6 blur-[140px] dark:bg-emerald-500/12" />

      {/* Top subtle emerald gradient wash */}
      <div className="absolute -top-32 left-1/2 -translate-x-1/2 h-64 w-[700px] rounded-full bg-emerald-600/4 blur-[100px] dark:bg-emerald-600/8" />

      {/* Subtle modern dot matrix grid */}
      <div
        className="absolute inset-0 opacity-[0.03] dark:opacity-[0.05]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)",
          backgroundSize: "28px 28px",
        }}
      />
    </div>
  );
};
