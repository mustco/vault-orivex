import "client-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/infrastructure/supabase/database.types";

export type MfaAssurance = {
  currentLevel: "aal1" | "aal2" | null;
  nextLevel: "aal1" | "aal2" | null;
  requiresChallenge: boolean;
};

export type AuthenticatorFactor = {
  id: string;
  friendlyName: string;
  createdAt: string;
};

export type PendingTotpEnrollment = {
  factorId: string;
  // This seed exists only in component memory until the user completes enrollment.
  manualEntrySecret: string;
};

export type IncompleteAuthenticatorFactor = {
  id: string;
  friendlyName: string;
  createdAt: string;
};

const WEB_VAULT_AUTHENTICATOR_NAME = "Web Vault authenticator";

type BrowserSupabaseClient = SupabaseClient<Database>;

export class MfaError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MfaError";
  }
}

function normalizeAssuranceLevel(value: string | null): "aal1" | "aal2" | null {
  return value === "aal1" || value === "aal2" ? value : null;
}

function requireData<T>(data: T | null, message: string): T {
  if (!data) throw new MfaError(message);
  return data;
}

function throwMfaError(_error: { message?: string } | null, fallback: string): never {
  throw new MfaError(fallback);
}

export function normalizeTotpCode(value: string): string {
  return value.replace(/\D/g, "").slice(0, 6);
}

export function assertTotpCode(value: string): void {
  if (!/^\d{6}$/.test(value)) {
    throw new MfaError("Enter the six-digit code from your authenticator app.");
  }
}

/** Reads MFA state from Supabase Auth without persisting any factor secret locally. */
export async function getMfaAssurance(
  supabase: BrowserSupabaseClient,
  accessToken?: string,
): Promise<MfaAssurance> {
  const { data, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel(accessToken);
  if (error) throwMfaError(error, "Unable to verify multi-factor authentication status.");

  const assurance = requireData(data, "Multi-factor authentication status is unavailable.");
  const currentLevel = normalizeAssuranceLevel(assurance.currentLevel);
  const nextLevel = normalizeAssuranceLevel(assurance.nextLevel);

  return {
    currentLevel,
    nextLevel,
    requiresChallenge: currentLevel !== "aal2" && nextLevel === "aal2",
  };
}

export async function listAuthenticatorFactors(
  supabase: BrowserSupabaseClient,
): Promise<AuthenticatorFactor[]> {
  const { data, error } = await supabase.auth.mfa.listFactors();
  if (error) throwMfaError(error, "Unable to load authenticator factors.");

  return (data?.totp ?? []).map((factor) => ({
    id: factor.id,
    friendlyName: factor.friendly_name?.trim() || "Authenticator app",
    createdAt: factor.created_at,
  }));
}

/**
 * Lists only stale factors created by this application. Supabase retains an unverified
 * enrollment until it is explicitly unenrolled, so these must never be treated as active MFA.
 */
export async function listIncompleteAuthenticatorFactors(
  supabase: BrowserSupabaseClient,
): Promise<IncompleteAuthenticatorFactor[]> {
  const { data, error } = await supabase.auth.mfa.listFactors();
  if (error) throwMfaError(error, "Unable to load incomplete authenticator setup.");

  return (data?.all ?? [])
    .filter((factor) => factor.factor_type === "totp" && factor.status === "unverified")
    .filter((factor) => factor.friendly_name?.trim() === WEB_VAULT_AUTHENTICATOR_NAME)
    .map((factor) => ({
      id: factor.id,
      friendlyName: factor.friendly_name?.trim() || WEB_VAULT_AUTHENTICATOR_NAME,
      createdAt: factor.created_at,
    }));
}

/** Starts TOTP enrollment. The returned seed must remain transient browser memory. */
export async function beginTotpEnrollment(
  supabase: BrowserSupabaseClient,
): Promise<PendingTotpEnrollment> {
  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: "totp",
    friendlyName: WEB_VAULT_AUTHENTICATOR_NAME,
  });
  if (error) throwMfaError(error, "Unable to start authenticator setup.");

  const enrollment = requireData(data, "Supabase did not return authenticator enrollment data.");
  if (!enrollment.totp?.secret) {
    throw new MfaError("Supabase did not return an authenticator setup secret.");
  }

  return { factorId: enrollment.id, manualEntrySecret: enrollment.totp.secret };
}

export async function verifyTotpFactor(
  supabase: BrowserSupabaseClient,
  factorId: string,
  code: string,
): Promise<void> {
  assertTotpCode(code);
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code });
  if (error) throwMfaError(error, "The authenticator code could not be verified.");
}

export async function unenrollTotpFactor(
  supabase: BrowserSupabaseClient,
  factorId: string,
): Promise<void> {
  const { error } = await supabase.auth.mfa.unenroll({ factorId });
  if (error) throwMfaError(error, "Unable to remove the authenticator factor.");
}

/** Removes only Web Vault's unverified factors before a user deliberately restarts setup. */
export async function discardIncompleteAuthenticatorFactors(
  supabase: BrowserSupabaseClient,
): Promise<number> {
  const incompleteFactors = await listIncompleteAuthenticatorFactors(supabase);
  for (const factor of incompleteFactors) {
    await unenrollTotpFactor(supabase, factor.id);
  }
  return incompleteFactors.length;
}
