/** Formats an ISO-compatible date and time for display. */
export function formatDate(dateString?: string | null): string {
  if (!dateString) return "";

  try {
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  } catch {
    return dateString;
  }
}

/** Formats byte counts with a compact binary unit. */
export function formatBytes(bytes: number, decimals = 1): string {
  if (bytes === 0) return "0 Bytes";

  const unit = 1024;
  const precision = Math.max(0, decimals);
  const sizes = ["Bytes", "KB", "MB", "GB", "TB"];
  const index = Math.floor(Math.log(bytes) / Math.log(unit));
  return `${Number.parseFloat((bytes / Math.pow(unit, index)).toFixed(precision))} ${sizes[index]}`;
}
