/**
 * Geometri murni papan catur Teka-Teki: urutan 64 petak, kontras koordinat
 * WCAG AA, palet anotasi klik kanan, serta poligon panah lurus dan langkah kuda.
 *
 * Dipisahkan dari `papanInteraktif.jsx` agar komponen papan fokus pada daur
 * hidup pointer, animasi bidak, dan aksesibilitas keyboard, sementara rumus
 * geometri dapat diuji unit tanpa DOM/React.
 */

import { gridKePetak, petakKeGrid } from "../../../modul/papan/index.js";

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
  return Array.from({ length: 64 }, (_, i) => gridKePetak(i % 8, Math.floor(i / 8), sisi));
}

export function pusatPetak(petak, orientasi) {
  const grid = petakKeGrid(petak, orientasi === "w" ? "w" : "b");
  if (grid) return { x: (grid.kolom + 0.5) * 12.5, y: (grid.baris + 0.5) * 12.5 };
  // Pertahankan perilaku lama untuk input non-petak pada adapter lama.
  const kolom = FILE.indexOf(petak[0]);
  const baris = Number(petak[1]);
  const kolomLayar = orientasi === "w" ? kolom : 7 - kolom;
  return { x: (kolomLayar + 0.5) * 12.5, y: (orientasi === "w" ? 8 - baris + 0.5 : baris - 0.5) * 12.5 };
}

export function langkahKotak(from, to) {
  return { dx: FILE.indexOf(to[0]) - FILE.indexOf(from[0]), dy: Number(to[1]) - Number(from[1]) };
}

const SETENGAH_BATANG = 1.375;
const SETENGAH_KEPALA = 3.25;
const JARAK_AWAL = 4.5;

export function titikPanahLurus(s, t) {
  const dx = t.x - s.x;
  const dy = t.y - s.y;
  const L = Math.hypot(dx, dy) || 1;
  const u = { x: dx / L, y: dy / L };
  const n = { x: -u.y, y: u.x };
  const p = (depan, samping) => ({ x: s.x + u.x * depan + n.x * samping, y: s.y + u.y * depan + n.y * samping });
  return [
    p(JARAK_AWAL, -SETENGAH_BATANG),
    p(L - JARAK_AWAL, -SETENGAH_BATANG),
    p(L - JARAK_AWAL, -SETENGAH_KEPALA),
    p(L, 0),
    p(L - JARAK_AWAL, SETENGAH_KEPALA),
    p(L - JARAK_AWAL, SETENGAH_BATANG),
    p(JARAK_AWAL, SETENGAH_BATANG),
  ];
}

export function titikPanahKuda(s, t) {
  const dx = t.x - s.x;
  const dy = t.y - s.y;
  let u1;
  let u2;
  let L1;
  let L2;
  if (Math.abs(dy) >= Math.abs(dx)) {
    u1 = { x: 0, y: Math.sign(dy) || 1 };
    u2 = { x: Math.sign(dx) || 1, y: 0 };
    L1 = Math.abs(dy);
    L2 = Math.abs(dx);
  } else {
    u1 = { x: Math.sign(dx) || 1, y: 0 };
    u2 = { x: 0, y: Math.sign(dy) || 1 };
    L1 = Math.abs(dx);
    L2 = Math.abs(dy);
  }
  const p = (x, y) => ({ x: s.x + u2.x * x + u1.x * y, y: s.y + u2.y * x + u1.y * y });
  return [
    p(-SETENGAH_BATANG, JARAK_AWAL),
    p(-SETENGAH_BATANG, L1 + SETENGAH_BATANG),
    p(L2 - JARAK_AWAL, L1 + SETENGAH_BATANG),
    p(L2 - JARAK_AWAL, L1 + SETENGAH_KEPALA),
    p(L2, L1),
    p(L2 - JARAK_AWAL, L1 - SETENGAH_KEPALA),
    p(L2 - JARAK_AWAL, L1 - SETENGAH_BATANG),
    p(SETENGAH_BATANG, L1 - SETENGAH_BATANG),
    p(SETENGAH_BATANG, JARAK_AWAL),
  ];
}

export function titikPanah(from, to, orientasi) {
  const s = pusatPetak(from, orientasi);
  const t = pusatPetak(to, orientasi);
  const { dx, dy } = langkahKotak(from, to);
  const kuda = (Math.abs(dx) === 1 && Math.abs(dy) === 2) || (Math.abs(dx) === 2 && Math.abs(dy) === 1);
  return kuda ? titikPanahKuda(s, t) : titikPanahLurus(s, t);
}

export function titikKePoints(titik) {
  return titik.map((p) => `${p.x.toFixed(3)},${p.y.toFixed(3)}`).join(" ");
}
