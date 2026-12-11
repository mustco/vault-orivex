const SUPABASE_URL_KEY = "NEXT_PUBLIC_SUPABASE_URL";
const SUPABASE_PUBLISHABLE_KEY = "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY";

export type PublicSupabaseEnv = {
  url: string;
  publishableKey: string;
};

type EnvSource = {
  NEXT_PUBLIC_SUPABASE_URL?: string;
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?: string;
};

/** Validates only public Supabase configuration; secrets are intentionally unsupported here. */
export function getPublicSupabaseEnv(
  env?: EnvSource,
): PublicSupabaseEnv {
  // Keep public values as direct references so Next.js inlines them in client bundles.
  const source = env ?? {
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  };
  const url = source.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const publishableKey = source.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();

  if (!url) {
    throw new Error(`${SUPABASE_URL_KEY} must be configured.`);
  }

  if (!publishableKey) {
    throw new Error(`${SUPABASE_PUBLISHABLE_KEY} must be configured.`);
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(url);
  } catch {
    throw new Error(`${SUPABASE_URL_KEY} must be a valid URL.`);
  }

  const isLocalHost = parsedUrl.hostname === "localhost" || parsedUrl.hostname === "127.0.0.1";
  if (parsedUrl.protocol !== "https:" && !(parsedUrl.protocol === "http:" && isLocalHost)) {
    throw new Error(`${SUPABASE_URL_KEY} must use HTTPS outside local development.`);
  }

  if (/\s/.test(publishableKey)) {
    throw new Error(`${SUPABASE_PUBLISHABLE_KEY} must not contain whitespace.`);
  }

  return { url: parsedUrl.toString().replace(/\/$/, ""), publishableKey };
}
