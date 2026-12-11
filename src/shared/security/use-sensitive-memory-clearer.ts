"use client";

import { useEffect } from "react";

import {
  registerSensitiveMemoryClearer,
  type SensitiveMemoryClearer,
} from "./sensitive-memory";

/** Registers component-local sensitive state with the application cleanup boundary. */
export function useSensitiveMemoryClearer(clearer: SensitiveMemoryClearer): void {
  useEffect(() => registerSensitiveMemoryClearer(clearer), [clearer]);
}
