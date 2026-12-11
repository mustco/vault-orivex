/**
 * Keeps implementation and transport details out of customer-facing UI while
 * still giving an actionable explanation for the most common failure: offline.
 */
export function getUserFacingErrorMessage(error: unknown, fallback: string): string {
  const message = error instanceof Error ? error.message : "";

  if (/failed to fetch|network(?:error| request)?|load failed|offline|internet|connection/i.test(message)) {
    return "We could not connect to your vault. Check your internet connection and try again.";
  }

  return fallback;
}
