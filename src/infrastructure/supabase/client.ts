"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

import { type Database } from "./database.types";
import { getPublicSupabaseEnv } from "./env";

let browserClient: SupabaseClient<Database> | undefined;

/** Returns the browser client configured only with the public Supabase key. */
export function createSupabaseBrowserClient(): SupabaseClient<Database> {
  if (!browserClient) {
    const { url, publishableKey } = getPublicSupabaseEnv();
    browserClient = createBrowserClient<Database>(url, publishableKey);
  }

  return browserClient;
}
