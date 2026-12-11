import * as sodiumModule from "libsodium-wrappers-sumo";

export type Sodium = typeof sodiumModule;
type SodiumModuleWithDefault = typeof sodiumModule & { default: Sodium };

// Keep the large wrapper and its WebAssembly dependency behind a client-only dynamic boundary.
const sodium = (sodiumModule as SodiumModuleWithDefault).default;

export async function getSodiumRuntime(): Promise<Sodium> {
  await sodium.ready;
  return sodium;
}
