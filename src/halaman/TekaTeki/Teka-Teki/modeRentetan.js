/**
 * Logika murni mode Rentetan (Streak) — tidak menyentuh React maupun DOM.
 *
 * ATURAN RENTETAN
 *  Pemain mencoba membangun rentetan jawaban benar berturut-turut. Target
 *  rating soal = max(600, ratingPemain − 300) + n×30, di mana n = soal
 *  ke-berapa dalam rentetan ini. Satu jawaban salah mengakhiri rentetan
 *  (game over). Skor = panjang rentetan saat ini. Skor terbaik disimpan ke
 *  penyimpanan perangkat.
 *
 *  Modul ini murni: semua fungsi menerima dan mengembalikan state, tidak ada
 *  state bawaan di dalamnya.
 */

import { bacaAngka, tulis } from "../../../modul/sesi/preferensi.js";

/** Besarnya kenaikan target rating setelah setiap soal benar. */
export const KESULAN_TAMBAH = 30;

/** Jarak rating target di bawah rating pemain (biasanya 300). */
export const JARAK_DIBAWAH_RATING = 300;

/** Rating target minimum, agar target tidak turun terlalu rendah. */
export const RATING_TARGET_MINIMUM = 600;

/** Kunci penyimpanan skor terbaik Rentetan. */
const KUNCI_RENTE_TERBAIK = "puzzleRentetanBest";

/** Baca skor terbaik dari penyimpanan. */
export function bacaRentetanBest() {
  const nilai = bacaAngka(KUNCI_RENTE_TERBAIK, 0);
  return Number.isFinite(nilai) && nilai >= 0 ? Math.round(nilai) : 0;
}

/** Simpan skor terbaik. */
export function tulisRentetanBest(nilai) {
  tulis(KUNCI_RENTE_TERBAIK, String(Math.max(0, Math.round(nilai))));
}

/**
 * Hitung target rating untuk soal ke-n dalam rentetan.
 * target = max(600, ratingPemain − 300) + n×30
 */
export function hitungTargetRentetan(ratingPemain, n) {
  const dasar = Math.max(RATING_TARGET_MINIMUM, ratingPemain - JARAK_DIBAWAH_RATING);
  return dasar + n * KESULAN_TAMBAH;
}

/** State awal Rentetan. */
export function buatAwalRentetan(ratingPemain) {
  return {
    skor: 0,
    selesai: false,
    terbaik: bacaRentetanBest(),
    ratingPemain,
    targetRating: hitungTargetRentetan(ratingPemain, 0),
  };
}

/**
 * Catat jawaban benar: skor bertambah, target rating naik 30.
 * Mengembalikan state baru (tidak mutasi).
 */
export function catatBenar(state) {
  return {
    ...state,
    skor: state.skor + 1,
    targetRating: hitungTargetRentetan(state.ratingPemain, state.skor + 1),
  };
}

/**
 * Catat jawaban salah: rentetan berakhir (game over).
 * Mengembalikan state baru (tidak mutasi).
 */
export function catatSalah(state) {
  if (state.selesai) return state;
  return { ...state, selesai: true };
}

/**
 * Mulai ulang Rentetan: reset skor dan target, simpan terbaik jika lebih tinggi.
 * Mengembalikan state baru (tidak mutasi).
 */
export function resetRentetan(state) {
  const terbaik = Math.max(state.terbaik, state.skor);
  tulisRentetanBest(terbaik);
  return {
    skor: 0,
    selesai: false,
    terbaik,
    ratingPemain: state.ratingPemain,
    targetRating: hitungTargetRentetan(state.ratingPemain, 0),
  };
}

/** Apakah latihan Rentetan sudah berakhir (salah pertama). */
export function rentetanSelesai(state) {
  return Boolean(state.selesai);
}

/** Rating target soal berikutnya. */
export function targetRatingRentetan(state) {
  return state.targetRating;
}
