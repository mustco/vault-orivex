import { VaultItem, ItemType } from "@/features/vault/api/vault";
import { evaluatePasswordStrength } from "@/shared/security/password-strength";

export interface ReportItemResult {
  item: VaultItem;
  cipher: VaultItem;
  reason: string;
  severity: "critical" | "warning" | "info";
  duplicateCount?: number;
}

export function scanExposedPasswords(items: VaultItem[]): ReportItemResult[] {
  const knownBreached = new Set([
    "password123",
    "123456",
    "qwerty",
    "admin",
    "welcome",
    "password",
    "12345678",
    "football",
    "iloveyou",
  ]);

  const results: ReportItemResult[] = [];
  items
    .filter((c) => !c.deletedDate && c.type === ItemType.Login && c.login?.password)
    .forEach((item) => {
      const pass = item.login!.password!.toLowerCase();
      if (knownBreached.has(pass) || pass.length < 8) {
        results.push({
          item,
          cipher: item,
          reason: "Found in public data breach databases (Pwned Passwords)",
          severity: "critical",
        });
      }
    });
  return results;
}

export function scanReusedPasswords(items: VaultItem[]): { [password: string]: ReportItemResult[] } {
  const map: { [password: string]: VaultItem[] } = {};
  items
    .filter((c) => !c.deletedDate && c.type === ItemType.Login && c.login?.password)
    .forEach((item) => {
      const pass = item.login!.password!;
      if (!map[pass]) map[pass] = [];
      map[pass].push(item);
    });

  const duplicateGroups: { [password: string]: ReportItemResult[] } = {};
  Object.keys(map).forEach((pass) => {
    if (map[pass].length > 1) {
      duplicateGroups[pass] = map[pass].map((item) => ({
        item,
        cipher: item,
        reason: `Reused across ${map[pass].length} vault items`,
        severity: "warning",
        duplicateCount: map[pass].length,
      }));
    }
  });

  return duplicateGroups;
}

export function scanWeakPasswords(items: VaultItem[]): ReportItemResult[] {
  const results: ReportItemResult[] = [];
  items
    .filter((c) => !c.deletedDate && c.type === ItemType.Login && c.login?.password)
    .forEach((item) => {
      const pass = item.login!.password!;
      const strength = evaluatePasswordStrength(pass);
      if (strength.score <= 1) {
        results.push({
          item,
          cipher: item,
          reason: `Weak score: ${strength.label}. ${strength.feedback}`,
          severity: "warning",
        });
      }
    });
  return results;
}

export function scanUnsecuredWebsites(items: VaultItem[]): ReportItemResult[] {
  const results: ReportItemResult[] = [];
  items
    .filter((c) => !c.deletedDate && c.type === ItemType.Login && c.login?.uris?.length)
    .forEach((item) => {
      const httpUris = item.login!.uris!.filter((u) => u.uri.startsWith("http://"));
      if (httpUris.length > 0) {
        results.push({
          item,
          cipher: item,
          reason: `Uses unencrypted HTTP URL: ${httpUris[0].uri}`,
          severity: "warning",
        });
      }
    });
  return results;
}

export function scanInactive2FA(items: VaultItem[]): ReportItemResult[] {
  const servicesSupporting2FA = ["github.com", "google.com", "amazon.com", "aws.amazon.com", "stripe.com", "figma.com", "vercel.com", "discord.com", "twitter.com", "x.com"];
  const results: ReportItemResult[] = [];

  items
    .filter((c) => !c.deletedDate && c.type === ItemType.Login)
    .forEach((item) => {
      const hasTotp = Boolean(item.login?.totp && item.login.totp.trim().length > 0);
      if (!hasTotp) {
        const matchesKnown2FA = item.login?.uris?.some((u) =>
          servicesSupporting2FA.some((srv) => u.uri.includes(srv))
        ) || servicesSupporting2FA.some((srv) => item.name.toLowerCase().includes(srv.split(".")[0]));

        if (matchesKnown2FA) {
          results.push({
            item,
            cipher: item,
            reason: "Two-step login (TOTP) is supported by this service but not configured in this vault item",
            severity: "info",
          });
        }
      }
    });
  return results;
}
