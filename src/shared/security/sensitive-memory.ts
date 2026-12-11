export type SensitiveMemoryClearer = () => void;

const clearers = new Set<SensitiveMemoryClearer>();

/**
 * Lets an owning feature register memory that must disappear when a vault is
 * locked or its authenticated session changes. Registrations are idempotent.
 */
export function registerSensitiveMemoryClearer(clearer: SensitiveMemoryClearer): () => void {
  clearers.add(clearer);
  return () => clearers.delete(clearer);
}

/** Runs every registered in-memory cleanup without letting one failure skip another. */
export function clearSensitiveMemory(): void {
  for (const clearer of [...clearers]) {
    try {
      clearer();
    } catch {
      // Cleanup is best effort; the remaining sensitive state must still be cleared.
    }
  }
}
