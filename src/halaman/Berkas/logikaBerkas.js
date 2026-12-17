/* Logika murni halaman Berkas: saringan, pengelompokan, dan pratinjau langkah. */
import { Chess } from "chess.js";

/**
 * Saring daftar berkas. Pencarian berlaku untuk nama berkas dan folder;
 * pil kategori hanya menyaring berkas — folder ikut tampil hanya tanpa pil.
 */
export function saringBerkas(daftar, { pencarian = "", kategori = null } = {}) {
  const kunci = pencarian.trim().toLowerCase();
  return daftar.filter((item) => {
    const cocokNama = !kunci || String(item.nama).toLowerCase().includes(kunci);
    if (item.tipe === "folder") return !kategori && cocokNama;
    if (kategori && item.kategori !== kategori) return false;
    return cocokNama;
  });
}

/** Pengelompokan tampilan: folder dulu, lalu berkas — urutan asli dipertahankan. */
export function kelompokkanBerkas(daftar) {
  return {
    folder: daftar.filter((item) => item.tipe === "folder"),
    berkas: daftar.filter((item) => item.tipe !== "folder"),
  };
}

/**
 * Daftar posisi FEN: posisi awal lalu satu posisi tiap langkah SAN valid.
 * Langkah rusak menghentikan replay (sisa daftar tidak dihitung).
 */
export function daftarPosisi(sanList = []) {
  const game = new Chess();
  const posisi = [game.fen()];
  for (const san of sanList) {
    try {
      if (!game.move(san)) break;
    } catch {
      break;
    }
    posisi.push(game.fen());
  }
  return posisi;
}

const GLIF = {
  K: "♔", Q: "♕", R: "♖", B: "♗", N: "♘", P: "♙",
  k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟",
};

/** Pecah FEN jadi 64 entri (baris 8 → 1): { glif, putih } atau null di petak kosong. */
export function petakDariFen(fen) {
  const papan = String(fen ?? "").split(" ")[0] ?? "";
  const petak = [];
  for (const karakter of papan) {
    if (karakter === "/") continue;
    if (karakter >= "1" && karakter <= "8") {
      for (let i = 0; i < Number(karakter); i += 1) petak.push(null);
      continue;
    }
    petak.push({ glif: GLIF[karakter] ?? "", putih: karakter === karakter.toUpperCase() });
  }
  return petak;
}

/** Susun daftar SAN jadi pasangan langkah ["1. e4 e5", …] untuk daftar langkah. */
export function pasanganLangkah(sanList = []) {
  const pasangan = [];
  for (let i = 0; i < sanList.length; i += 2) pasangan.push([sanList[i] ?? null, sanList[i + 1] ?? null]);
  return pasangan;
}
