/**
 * Presentation-only formatting helpers shared by the Nexora interface layer.
 * Nothing here touches encrypted data handling; it only shapes strings for display.
 */

export function formatDateTime(value?: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatDay(value?: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

/** "just now" / "4m ago" / "3d ago" — matches Nexora's list and detail copy. */
export function formatRelative(value?: string | null): string {
  if (!value) return "—";
  const then = new Date(value).getTime();
  if (Number.isNaN(then)) return "—";

  const diff = Math.max(0, Date.now() - then);
  const minute = 60_000;
  const hour = 60 * minute;
  const day = 24 * hour;

  if (diff < minute) return "just now";
  if (diff < hour) return `${Math.floor(diff / minute)}m ago`;
  if (diff < day) return `${Math.floor(diff / hour)}h ago`;
  if (diff < 7 * day) return `${Math.floor(diff / day)}d ago`;
  if (diff < 365 * day) return `${Math.floor(diff / (7 * day))}w ago`;
  return `${Math.floor(diff / (365 * day))}y ago`;
}

/** Compact 2-unit variant used inside dense table rows (e.g. "5d 21h", "1h 35m", "10m 24s", "now"). */
export function formatRelativeShort(value?: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  const elapsed = Math.max(0, Date.now() - date.getTime());
  const seconds = Math.floor(elapsed / 1000);
  if (seconds < 45) return "now";

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) {
    const remSec = seconds % 60;
    return remSec > 0 ? `${minutes}m ${remSec}s` : `${minutes}m`;
  }

  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    const remMin = minutes % 60;
    return remMin > 0 ? `${hours}h ${remMin}m` : `${hours}h`;
  }

  const days = Math.floor(hours / 24);
  if (days < 30) {
    const remHours = hours % 24;
    return remHours > 0 ? `${days}d ${remHours}h` : `${days}d`;
  }

  const months = Math.floor(days / 30);
  if (months < 12) {
    const remDays = days % 30;
    return remDays > 0 ? `${months}mo ${remDays}d` : `${months}mo`;
  }

  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

/** Full localized date and time with timezone for tooltips and details. */
export function formatFullDateTime(value?: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(undefined, {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function domainFromUrl(url?: string | null): string {
  if (!url?.trim()) return "";
  try {
    const withProtocol = /^https?:\/\//i.test(url) ? url : `https://${url}`;
    return new URL(withProtocol).hostname.replace(/^www\./, "");
  } catch {
    return url.replace(/^https?:\/\//i, "").replace(/^www\./, "").split("/")[0];
  }
}

export function ensureProtocol(url?: string | null): string {
  if (!url?.trim()) return "";
  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}

/** Returns an http(s) href, or undefined when the value cannot be opened safely. */
export function safeHref(url?: string | null): string | undefined {
  if (!url?.trim()) return undefined;
  try {
    const parsed = new URL(ensureProtocol(url));
    return parsed.protocol === "http:" || parsed.protocol === "https:" ? parsed.href : undefined;
  } catch {
    return undefined;
  }
}

export function isInsecureUrl(url?: string | null): boolean {
  return /^http:\/\//i.test((url ?? "").trim());
}

export function maskValue(value: string, visible = 0): string {
  if (!value) return "";
  const dots = "•".repeat(Math.max(6, Math.min(value.length, 16)));
  if (!visible) return dots;
  return `${dots}${value.slice(-visible)}`;
}

export function groupCardNumber(value: string): string {
  return value.replace(/\D/g, "").replace(/(.{4})/g, "$1 ").trim();
}

export function initialsOf(name?: string | null): string {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "—";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function pluralize(count: number, singular: string, plural?: string): string {
  return count === 1 ? singular : (plural ?? `${singular}s`);
}

/** "1 item" / "4 items" — the count plus its correctly inflected noun. */
export function countLabel(count: number, singular: string, plural?: string): string {
  return `${count} ${pluralize(count, singular, plural)}`;
}
