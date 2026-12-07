/**
 * Geometri murni papan catur Teka-Teki: urutan 64 petak, kontras koordinat
 * WCAG AA, palet anotasi klik kanan, serta poligon panah lurus dan langkah kuda.
 *
 * Dipisahkan dari `papanInteraktif.jsx` agar komponen papan fokus pada daur
 * hidup pointer, animasi bidak, dan aksesibilitas keyboard, sementara rumus
 * geometri dapat diuji unit tanpa DOM/React.
 */

import { daftarGridPapan } from "../../../modul/papan/index.js";

export const FILE = ["a", "b", "c", "d", "e", "f", "g", "h"];

/** Kontras koordinat: warna lawan dipakai bila lolos AA (4.5:1), selain itu hitam/putih penuh. */
export function luminansiRelatif(hex) {
  const kanal = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = kanal.map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function rasioKontras(a, b) {
  const la = luminansiRelatif(a);
  const lb = luminansiRelatif(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

export function warnaTeksKoordinat(warnaLatar, warnaLawan) {
  const kandidat = [warnaLawan, "#000000", "#ffffff"];
  const lolos = kandidat.find((w) => rasioKontras(w, warnaLatar) >= 4.5);
  if (lolos) return lolos;
  return rasioKontras("#000000", warnaLatar) >= rasioKontras("#ffffff", warnaLatar) ? "#000000" : "#ffffff";
}

export const WARNA_PANAH = {
  bawaan: "rgba(255, 170, 0, 0.8)",
  merah: "rgba(216, 60, 60, 0.8)",
  hijau: "rgba(0, 150, 80, 0.8)",
  biru: "rgba(60, 90, 216, 0.8)",
};

export const WARNA_PETAK = {
  bawaan: "rgba(255, 255, 0, 0.5)",
  merah: "rgba(216, 60, 60, 0.5)",
  hijau: "rgba(0, 150, 80, 0.5)",
  biru: "rgba(60, 90, 216, 0.5)",
};

export function warnaDariPeristiwa(e) {
  if (e.shiftKey) return "merah";
  if (e.ctrlKey || e.metaKey) return "hijau";
  if (e.altKey) return "biru";
  return "bawaan";
}

/** 64 petak dalam urutan tampilan grid 8x8: orientasi `"w"` = putih di bawah. */
export function daftarPetak(orientasi) {
  const sisi = orientasi === "w" ? "w" : "b";
  return daftarGridPapan(sisi).map(({ petak }) => petak);
}

// Adapter kompatibilitas untuk pusat petak dan geometri panah bersama.
export { pusatPetak } from "../../../modul/papan/index.js";
// Adapter kompatibilitas; implementasi geometri panah hidup di modul bersama.
export { langkahKotak, titikPanahLurus, titikPanahKuda, titikPanah, titikKePoints } from "../../../modul/papan/index.js";
