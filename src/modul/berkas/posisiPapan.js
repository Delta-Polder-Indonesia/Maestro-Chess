/**
 * Pembaca posisi untuk papan di layar "File".
 *
 * Dua hal murni di sini: FEN → grid 8×8 (huruf FEN: kapital = putih) dan PGN →
 * daftar langkah (SAN + FEN sebelum/sesudah). Tidak ada IndexedDB dan tidak ada
 * React, jadi layar cukup memanggil dan menggambar.
 */
import { Chess } from "chess.js";

const KOSONG = null;

const RANK_SAH = /^[1-8PNBRQKpnbrqk]+$/;

/** FEN (dengan atau tanpa header langkah) → 8 baris × 8 kolom, dari rank 8 ke rank 1. */
export function fenKeGrid(fen) {
  const bagian = String(fen || "").trim().split(/\s+/)[0] || "";
  const rank = bagian.split("/");
  if (!rank.length || !rank.every((baris) => RANK_SAH.test(baris))) return posisiAwal();
  const baris = rank.map((rankIsi) => {
    const kolom = [];
    for (const tanda of rankIsi) {
      if (/[1-8]/.test(tanda)) {
        for (let i = 0; i < Number(tanda); i += 1) kolom.push(KOSONG);
      } else {
        kolom.push(tanda);
      }
    }
    if (kolom.length > 8) return null;
    while (kolom.length < 8) kolom.push(KOSONG);
    return kolom;
  });
  if (baris.some((item) => item === null)) return posisiAwal();
  if (baris.length > 8) return baris.slice(baris.length - 8);
  /*
   * Papan varian bisa lebih kecil dari 8 rank (mis. Gardner 5×5). Ditempelkan ke
   * bawah agar rank 1 tetap baris terakhir dan bidaknya tidak berpindah tempat.
   */
  while (baris.length < 8) baris.unshift(Array.from({ length: 8 }, () => KOSONG));
  return baris;
}

const FEN_AWAL = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

/** Grid posisi awal, dipakai saat PGN tidak bisa dibaca. */
export function posisiAwal() {
  return fenKeGrid(FEN_AWAL);
}

/** Header `[FEN "..."]` sebuah PGN; string kosong bila tidak ada. */
export function fenHeaderPgn(pgn) {
  const cocok = /\[FEN\s+"([^"]*)"\]/i.exec(String(pgn || ""));
  return cocok ? cocok[1].trim() : "";
}

/** PGN menyatakan varian (bukan catur standar)? Dipakai untuk pesan galat. */
export function adalahPgnVarian(pgn) {
  return /\[Variant\s+"([^"]*)"\]/i.test(String(pgn || ""));
}

/**
 * PGN → { san: [...], fen: [awal, ...setiap langkah] }.
 *
 * `fen` selalu satu lebih panjang dari `san` (indeks = ply). PGN varian atau
 * rusak tidak dilempar: papan jatuh ke posisi awal PGN itu (header FEN, mis.
 * posisi start varian) dan bukan ke posisi awal catur — pratinjau tidak boleh
 * menggambar posisi yang salah.
 */
export function riwayatDariPgn(pgn) {
  const teks = String(pgn || "");
  if (!teks.trim()) return { san: [], fen: [posisiAwal()], galat: "kosong" };
  const cadangan = () => ({
    // Yang dikembalikan tetap FEN (bukan grid) supaya pemanggil cukup memakai
    // fenKeGrid pada semua entri: posisi awal PGN itu, bukan posisi awal catur.
    san: [],
    fen: [fenHeaderPgn(teks) || FEN_AWAL],
    galat: adalahPgnVarian(teks) ? "varian" : "baca",
  });
  const awal = fenHeaderPgn(teks);
  try {
    const papan = awal ? new Chess(awal) : new Chess();
    papan.loadPgn(teks);
    const langkah = papan.history({ verbose: true });
    const ulang = awal ? new Chess(awal) : new Chess();
    const fen = [ulang.fen()];
    for (const move of langkah) {
      ulang.move(move);
      fen.push(ulang.fen());
    }
    return { san: langkah.map((move) => move.san), fen, galat: null };
  } catch {
    return cadangan();
  }
}

/** Penomoran notasi: [{ nomor, ply: [{ ply, san }] }] — sama seperti mock desain. */
export function barisNotasi(san) {
  const baris = [];
  san.forEach((nilai, indeks) => {
    const nomor = Math.floor(indeks / 2) + 1;
    const ply = indeks + 1;
    const terakhir = baris[baris.length - 1];
    if (terakhir && terakhir.nomor === nomor) terakhir.ply.push({ ply, san: nilai });
    else baris.push({ nomor, ply: [{ ply, san: nilai }] });
  });
  return baris.map((item) => ({ nomor: item.nomor, ply: Object.freeze(item.ply) }));
}
