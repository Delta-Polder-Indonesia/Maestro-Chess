// Same preference key as src/lib/i18n.jsx; the standalone route must not load the app dictionaries.
export const KUNCI_BAHASA = "maestro-chess-bahasa";

/** @returns {"id" | "en"} */
export function bacaBahasaAplikasi() {
  try {
    return globalThis.localStorage?.getItem(KUNCI_BAHASA) === "en" ? "en" : "id";
  } catch {
    return "id";
  }
}

export function langgananBahasaAplikasi(listener) {
  if (typeof window === "undefined") return () => {};
  const perubahan = (event) => {
    if (event.key === KUNCI_BAHASA || event.key === null) listener();
  };
  window.addEventListener("storage", perubahan);
  return () => window.removeEventListener("storage", perubahan);
}
