/**
 * Riwayat hasil "Soal Rating" — milik fitur, disimpan di perangkat lewat fasad
 * preferensi yang aman (localStorage bisa diblokir).
 *
 * Dua hal yang diambil dari pola Rated puzzles `open-chess-main`:
 *  1. satu catatan per soal (`id`) supaya hasil tidak dihitung dua kali bila
 *     layar dibuka ulang atau soal diulang;
 *  2. kumpulan id yang sudah pernah dikerjakan dipakai pemilih soal supaya
 *     soal lama tidak muncul lagi dan menggeser rating dua kali.
 *
 * Catatan disimpan terbaru di depan dan dibatasi supaya penyimpanan tidak
 * tumbuh tanpa batas. Modul ini murni: tidak React, tidak JSX, tidak DOM.
 */
import { bacaTeks, tulis } from "../../../modul/sesi/preferensi.js";

/** Kunci penyimpanan; awalan `puzzle` mengikuti konvensi preferensi fitur ini. */
export const KUNCI_ATTEMPT = "puzzleAttempts";
/** Batas penyimpanan: cukup untuk riwayat tampilan + anti-ulang yang wajar. */
export const MAKS_ATTEMPT = 200;

/** Langkah baku dari data tersimpan; null bila bentuknya rusak. */
function normalisasiLangkah(mentah) {
  if (!mentah || typeof mentah !== "object") return null;
  const from = typeof mentah.from === "string" ? mentah.from : "";
  const to = typeof mentah.to === "string" ? mentah.to : "";
  if (!from || !to) return null;
  const langkah = { from, to };
  if (typeof mentah.promotion === "string") langkah.promotion = mentah.promotion;
  return langkah;
}

/**
 * Momen kegagalan: FEN sebelum langkah pemain, langkah yang dicoba (UCI), dan
 * langkah yang seharusnya. Mode Kesalahan membangun soalnya dari momen ini,
 * jadi kesalahan yang disimpan adalah langkah yang BENAR-BENAR dimainkan.
 */
function normalisasiMomen(mentah) {
  if (!mentah || typeof mentah !== "object") return null;
  const fen = typeof mentah.fen === "string" ? mentah.fen : "";
  const salah = typeof mentah.salah === "string" ? mentah.salah : "";
  const benar = normalisasiLangkah(mentah.benar);
  if (!fen || !salah || !benar) return null;
  return { fen, salah, benar };
}

/** Baca riwayat; data rusak jatuh ke daftar kosong, bukan melempar. */
export function bacaAttempts(baca = bacaTeks) {
  const mentah = baca(KUNCI_ATTEMPT, "");
  if (!mentah) return [];
  try {
    const data = JSON.parse(mentah);
    if (!Array.isArray(data)) return [];
    return data
      .filter((entri) => entri && entri.id !== undefined && entri.id !== null)
      .slice(0, MAKS_ATTEMPT)
      .map((entri) => ({
        id: String(entri.id),
        rating: Number.isFinite(Number(entri.rating)) ? Number(entri.rating) : null,
        benar: Boolean(entri.benar),
        terbantu: Boolean(entri.terbantu),
        ratingAfter: Number.isFinite(Number(entri.ratingAfter)) ? Number(entri.ratingAfter) : null,
        waktu: Number.isFinite(Number(entri.waktu)) ? Number(entri.waktu) : 0,
        waktuTanda: Number.isFinite(Number(entri.waktuTanda)) ? Number(entri.waktuTanda) : 0,
        // Entri lama tidak punya field ini: null, bukan objek setengah jadi.
        momen: normalisasiMomen(entri.momen),
      }));
  } catch {
    return [];
  }
}

/** Simpan riwayat; kegagalan penyimpanan tidak boleh menghentikan latihan. */
export function tulisAttempts(daftar, tulisKe = tulis) {
  const baru = (daftar ?? []).slice(0, MAKS_ATTEMPT);
  try {
    tulisKe(KUNCI_ATTEMPT, JSON.stringify(baru));
  } catch {
    // Penyimpanan diblokir: riwayat tetap hidup di state layar.
  }
  return baru;
}

/**
 * Catat satu hasil. Id yang sama menggantikan entri lama — bukan menumpuk —
 * karena rating hanya boleh bergerak sekali per soal.
 */
export function catatAttempt(daftar, entri, tulisKe = tulis) {
  if (!entri || entri.id === undefined || entri.id === null) return daftar ?? [];
  const saring = (daftar ?? []).filter((lama) => lama.id !== String(entri.id));
  return tulisAttempts([entri, ...saring], tulisKe);
}

/** Semua id pernah dikerjakan, untuk melewati soal lama saat memilih soal baru. */
export function seenIds(daftar) {
  return [...new Set((daftar ?? []).map((entri) => entri.id))];
}
