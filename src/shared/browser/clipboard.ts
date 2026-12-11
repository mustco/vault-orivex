/** Copies text through the Clipboard API with a legacy browser fallback. */
import { registerSensitiveMemoryClearer } from "@/shared/security/sensitive-memory";

let clipboardMayContainCopiedSecret = false;

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      clipboardMayContainCopiedSecret = true;
      return true;
    }

    const textArea = document.createElement("textarea");
    textArea.value = text;
    textArea.style.position = "fixed";
    textArea.style.left = "-999999px";
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    const successful = document.execCommand("copy");
    document.body.removeChild(textArea);
    clipboardMayContainCopiedSecret = successful;
    return successful;
  } catch (error) {
    console.error("Failed to copy to clipboard", error);
    return false;
  }
}

/** Clears a value this app copied, when the browser still permits clipboard writes. */
export function clearSensitiveClipboard(): void {
  if (!clipboardMayContainCopiedSecret) return;
  clipboardMayContainCopiedSecret = false;
  if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) return;
  void navigator.clipboard.writeText("").catch(() => undefined);
}

registerSensitiveMemoryClearer(clearSensitiveClipboard);
