/** Warna papan Variants dari registri tema terpusat Maestro. */
import { boardThemes } from "./preferensi.js";

export function warnaPapan(boardTheme) {
  const tema = boardThemes[boardTheme] ?? boardThemes[0];
  return {
    "--sq-light": tema.white,
    "--sq-dark": tema.black,
    "--sq-last": tema.highlight,
  };
}
