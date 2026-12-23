/**
 * Jembatan pengaturan terpusat Maestro → runtime Variants.
 *
 * Layar Pengaturan terpusat (ConfigContext + I18nProvider di Analisa.jsx) adalah
 * satu-satunya sumber kebenaran. Runtime open-chess tetap membaca oc-settings,
 * tapi store itu kini hanya PROYEKSI: pembungkus (LayarMaestro) men-push nilai
 * terpusat lewat patchVariants setiap kali pengaturan berubah. Halaman
 * /settings dalam Variants sudah dibuang — tidak ada UI Variants yang menulis
 * oc-settings lagi.
 */
import { boardThemes } from "./preferensi.js";

/** id set bidak Maestro → id open-chess (hanya sembilan set yang punya aset SVG+CSS varian). */
const PETA_BIDAK = { bidak: "chessnut" };
const BIDAK_VARIAN = new Set([
  "staunty", "fresca", "tatiana", "maestro", "california",
  "cardinal", "gioco", "chessnut", "cburnett",
]);

/** Warna kotak papan varian dari registri tema terpusat — satu sumber warna untuk semua papan. */
export function warnaPapan(boardTheme) {
  const tema = boardThemes[boardTheme] ?? boardThemes[0];
  return {
    "--sq-light": tema.white,
    "--sq-dark": tema.black,
    "--sq-last": tema.highlight,
  };
}

/** Set bidak varian yang selaras dengan pilihan terpusat; nilai di luar aset varian jatuh ke cburnett. */
export function setBidakVarian(pieceSet) {
  const id = PETA_BIDAK[pieceSet] ?? pieceSet;
  return BIDAK_VARIAN.has(id) ? id : "cburnett";
}

/**
 * Patch oc-settings dari pengaturan terpusat — satu-satunya penulis store Variants.
 * Koordinat terpusat punya tiga mode (no/edge/all); papan varian hanya tahu
 * tampil/tidak, jadi "no" = mati, selain itu nyala.
 */
export function patchVariants(config, bahasa) {
  const [theme] = config.theme;
  const [pieceSet] = config.pieceSet;
  const [coordinates] = config.coordinates;
  const [showLegalMoves] = config.showLegalMoves;
  const [animateMoves] = config.animateMoves;
  const [autoPromote] = config.autoPromote;
  const [boardSounds] = config.boardSounds;
  const [soundCollection] = config.soundCollection;
  return {
    lang: bahasa,
    theme: theme === "auto" ? "system" : theme,
    pieces: setBidakVarian(pieceSet),
    coords: coordinates !== "no",
    showDests: showLegalMoves,
    animation: animateMoves,
    autoQueen: autoPromote,
    sound: boardSounds,
    soundSet: soundCollection,
  };
}
