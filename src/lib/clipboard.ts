export interface ClipboardResult {
  success: boolean;
  error?: string;
}

/**
 * Safely copies text to the clipboard using the async Clipboard API
 * with a clean textarea fallback for restricted browser contexts.
 * Never throws unhandled exceptions.
 */
export async function copyTextToClipboard(
  text: string
): Promise<ClipboardResult> {
  if (!text) {
    return { success: false, error: "Nothing to copy." };
  }

  try {
    if (
      typeof navigator !== "undefined" &&
      navigator.clipboard &&
      typeof navigator.clipboard.writeText === "function"
    ) {
      await navigator.clipboard.writeText(text);
      return { success: true };
    }
  } catch {
    // Fall through to legacy execCommand fallback
  }

  try {
    if (typeof document !== "undefined") {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.top = "-9999px";
      textarea.style.left = "-9999px";
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(textarea);
      if (ok) {
        return { success: true };
      }
    }
  } catch {
    // Return structured failure below
  }

  return {
    success: false,
    error:
      "Clipboard access was blocked by your browser. Please select the text and copy it manually (Ctrl+C / Cmd+C).",
  };
}
