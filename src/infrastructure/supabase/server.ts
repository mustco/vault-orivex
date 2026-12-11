import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { type Database } from "./database.types";
import { getPublicSupabaseEnv } from "./env";

/** Creates a request-scoped server client without exposing a service-role credential. */
export async function createSupabaseServerClient() {
  const cookieStore = await cookies();
  const { url, publishableKey } = getPublicSupabaseEnv();

  return createServerClient<Database>(url, publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server Components cannot mutate cookies; the future auth proxy refreshes them.
        }
      },
    },
  });
}
