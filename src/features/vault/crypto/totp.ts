/** Canonical display and storage form for Base32 authenticator secrets. */
export function normalizeTotpSecret(secret: string): string {
  return secret.replace(/\s+/g, "").toUpperCase();
}

function base32ToBuffer(base32: string): Uint8Array {
  const clean = normalizeTotpSecret(base32).replace(/[^A-Z2-7]/g, "");
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];

  for (let index = 0; index < clean.length; index += 1) {
    const characterValue = alphabet.indexOf(clean[index]);
    if (characterValue === -1) continue;
    value = (value << 5) | characterValue;
    bits += 5;

    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }

  return new Uint8Array(bytes);
}

/** Generates the current RFC 6238 TOTP value without persisting its secret. */
export async function generateTotp(
  secret: string,
  interval = 30,
  digits = 6,
): Promise<{ code: string; secondsRemaining: number; progressPercent: number }> {
  let keyBytes: Uint8Array | undefined;
  let hash: Uint8Array | undefined;
  try {
    const now = Math.floor(Date.now() / 1000);
    const counter = Math.floor(now / interval);
    const secondsRemaining = interval - (now % interval);
    const progressPercent = (secondsRemaining / interval) * 100;
    keyBytes = base32ToBuffer(secret);

    if (keyBytes.length === 0) {
      return { code: "------", secondsRemaining, progressPercent };
    }

    const counterBuffer = new ArrayBuffer(8);
    new DataView(counterBuffer).setBigUint64(0, BigInt(counter), false);
    const cryptoKey = await crypto.subtle.importKey(
      "raw",
      keyBytes as unknown as BufferSource,
      { name: "HMAC", hash: { name: "SHA-1" } },
      false,
      ["sign"],
    );
    const signature = await crypto.subtle.sign("HMAC", cryptoKey, counterBuffer);
    hash = new Uint8Array(signature);
    const offset = hash[hash.length - 1] & 0xf;
    const binary =
      ((hash[offset] & 0x7f) << 24) |
      ((hash[offset + 1] & 0xff) << 16) |
      ((hash[offset + 2] & 0xff) << 8) |
      (hash[offset + 3] & 0xff);
    const code = (binary % Math.pow(10, digits)).toString().padStart(digits, "0");

    return { code, secondsRemaining, progressPercent };
  } catch {
    return { code: "------", secondsRemaining: 30, progressPercent: 100 };
  } finally {
    keyBytes?.fill(0);
    hash?.fill(0);
  }
}
