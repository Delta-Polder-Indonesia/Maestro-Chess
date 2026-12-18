/**
 * Pohon repertoar — logika murni tanpa React/DOM.
 *
 * Struktur mengikuti pohon analisis En Croissant (GPL-3.0: ide dan perilaku
 * saja, seluruh kode ditulis ulang untuk repo ini):
 * - Akar: `{ fen, anak }` — `fen` posisi awal repertoar (standar bawaan).
 * - Anak: `{ san, uci, fen, anak }` — `san`/`uci` adalah langkah MENUJU node.
 * - Jalur: `number[]` indeks anak dari akar; posisi dijangkau lewat jalur.
 *
 * Tidak ada state: setiap fungsi mengembalikan struktur baru (structural
 * sharing) sehingga aman dipakai langsung sebagai state React.
 */
import { Chess } from "chess.js";

/** Posisi awal standar (sekali dihitung di muat modul). */
export const FEN_AWAL = new Chess().fen();

/** Pohon kosong pada `fenAwal`. */
export function buatPohon(fenAwal = FEN_AWAL) {
  return { fen: fenAwal, anak: [] };
}

/** Node pada `jalur`; null bila jalur tidak valid. */
export function nodePada(pohon, jalur) {
  let node = pohon;
  for (const indeks of jalur || []) {
    const anak = node?.anak?.[indeks];
    if (!anak) return null;
    node = anak;
  }
  return node ?? null;
}

/** Anak-anak node pada `jalur`; daftar kosong bila jalur tidak valid. */
export function anakPada(pohon, jalur) {
  return nodePada(pohon, jalur)?.anak ?? [];
}

/** Jalur ke node pertama dengan `fen` tertentu; null bila tidak ada. */
export function cariFen(pohon, fen) {
  const hasil = [];
  const telusuri = (node, jalur) => {
    if (node.fen === fen) {
      hasil.push(jalur);
      return true;
    }
    return node.anak.some((anak, i) => telusuri(anak, [...jalur, i]));
  };
  telusuri(pohon, []);
  return hasil[0] ?? null;
}

/**
 * Tambah (atau pakai ulang) langkah dari node pada `jalur`.
 * @param {{san: string, uci: string, fen: string}} langkah hasil
 *   `chess.js` — san, uci (from+to+promosi), dan fen sesudah langkah.
 * @returns {{pohon: object, jalur: number[]}} pohon baru + jalur node hasil.
 */
export function tambahLangkah(pohon, jalur, langkah) {
  const akar = { ...pohon, anak: [...pohon.anak] };
  let node = akar;
  for (const i of jalur || []) {
    const lama = node.anak[i];
    if (!lama) return { pohon: akar, jalur: [] };
    node.anak[i] = { ...lama, anak: [...lama.anak] };
    node = node.anak[i];
  }
  const ada = node.anak.findIndex((a) => a.uci === langkah.uci);
  if (ada >= 0) return { pohon: akar, jalur: [...(jalur || []), ada] };
  node.anak.push({ san: langkah.san, uci: langkah.uci, fen: langkah.fen, anak: [] });
  return { pohon: akar, jalur: [...(jalur || []), node.anak.length - 1] };
}

/**
 * Statistik pohon gaya En Croissant (`getTreeStats`):
 * `total` = jumlah langkah (node non-akar), `variasi` = node daun,
 * `kedalaman` = jalur terpanjang.
 */
export function statistikPohon(pohon) {
  let total = 0;
  let variasi = 0;
  let kedalaman = 0;
  const telusuri = (node, kedalamanNode) => {
    if (kedalamanNode > kedalaman) kedalaman = kedalamanNode;
    if (node.anak.length === 0) variasi += 1;
    for (const anak of node.anak) {
      total += 1;
      telusuri(anak, kedalamanNode + 1);
    }
  };
  telusuri(pohon, 0);
  return { total, variasi, kedalaman };
}

/** True bila `jalur` adalah awalan (atau sama dengan) `awal` — isPrefix EC. */
export function awalan(jalur, awal) {
  const a = jalur || [];
  const b = awal || [];
  if (a.length > b.length) return false;
  return a.every((nilai, i) => nilai === b[i]);
}

/**
 * Notasi langkah pada posisi hasil langkah: putih → "N. e4",
 * hitam → "N... e5" (paritas halfMoves EC: putih = genap).
 */
export function notasiLangkah(fenHasil, san) {
  const bagian = String(fenHasil).split(" ");
  const giliran = bagian[1];
  const penuh = Number(bagian[5]) || 1;
  // Giliran b = putih baru jalan ("1. e4"); giliran w = hitam baru jalan
  // → nomor partai sebelum increment ("1... e5").
  return giliran === "b" ? `${penuh}. ${san}` : `${penuh - 1}... ${san}`;
}

/**
 * Label posisi kartu gaya EC PositionsModal: nomor + pemisah dari sisi
 * yang BERGILIR di posisi itu, lalu langkah yang dijawab.
 */
export function notasiPosisi(fen, jawab) {
  const bagian = String(fen).split(" ");
  const giliran = bagian[1];
  const penuh = Number(bagian[5]) || 1;
  return giliran === "w" ? `${penuh}. ${jawab}` : `${penuh}... ${jawab}`;
}

/** {from,to} dari uci ("e2e4" / "e7e8q") — untuk sorot langkah terakhir. */
export function petakDariUci(uci) {
  if (!uci || uci.length < 4) return null;
  return { from: uci.slice(0, 2), to: uci.slice(2, 4) };
}

/** Sorot langkah terakhir: uci anak terakhir pada `jalur`; null bila akar. */
export function langkahTerakhir(pohon, jalur) {
  if (!jalur || jalur.length === 0) return null;
  const induk = nodePada(pohon, jalur.slice(0, -1));
  const anak = induk?.anak?.[jalur[jalur.length - 1]];
  return anak ? petakDariUci(anak.uci) : null;
}
