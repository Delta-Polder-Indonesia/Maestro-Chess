/** Write text to the clipboard, with a document-copy fallback for embedded previews. */
export async function salinTeks(teks) {
  const tersemat = typeof window !== "undefined" && window.top !== window;
  if (!tersemat && globalThis.navigator?.clipboard?.writeText) {
    try {
      await globalThis.navigator.clipboard.writeText(String(teks));
      return true;
    } catch {
      // Clipboard permission is optional; try the document fallback below.
    }
  }

  if (typeof document === "undefined" || !document.body) return false;
  const area = document.createElement("textarea");
  area.value = String(teks);
  area.setAttribute("readonly", "");
  area.setAttribute("aria-hidden", "true");
  area.style.position = "fixed";
  area.style.opacity = "0";
  area.style.pointerEvents = "none";
  document.body.appendChild(area);
  area.select();
  let berhasil = false;
  try {
    berhasil = document.execCommand("copy");
  } catch {
    berhasil = false;
  } finally {
    area.remove();
  }
  return berhasil;
}
