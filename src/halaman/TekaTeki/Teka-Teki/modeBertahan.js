/**
 * Logika murni mode Bertahan (Survival) — tidak menyentuh React maupun DOM.
 *
 * ATURAN BERTAHAN
 *  Pemain bertahan dengan menyelesaikan soal berturut-turut. Target rating
 *  soal naik 70 tiap soal (600, 670, 740, …). Satu jawaban salah mengakhiri
 *  latihan (game over). Skor = jumlah soal yang diselesaikan. Skor terbaik
 *  disimpan ke penyimpanan perangkat.
 *
 *  Modul ini murni: semua fungsi menerima dan mengembalikan state, tidak ada
 *  state bawaan di dalamnya.
 */

import { bacaAngka, tulis } from "../../../modul/sesi/preferensi.js";

/** Besarnya kenaikan target rating setelah setiap soal benar. */
export const KESULAN_TAMBAH = 70;

/** Rating target soal pertama. */
export const RATING_AWAL = 600;

/** Rentang di atas target yang masih diterima saat memilih soal. */
export const JENDELA_DIATAS_TARGET = 100;

/** Kunci penyimpanan skor terbaik Bertahan. */
const KUNCI_BERTAHAN_TERBAIK = "puzzleBertahanBest";

/** Baca skor terbaik dari penyimpanan. */
export function bacaBertahanBest() {
  const nilai = bacaAngka(KUNCI_BERTAHAN_TERBAIK, 0);
  return Number.isFinite(nilai) && nilai >= 0 ? Math.round(nilai) : 0;
}

/** Simpan skor terbaik. */
export function tulisBertahanBest(nilai) {
  tulis(KUNCI_BERTAHAN_TERBAIK, String(Math.max(0, Math.round(nilai))));
}

/** State awal Bertahan. */
export function buatAwalBertahan() {
  return {
    skor: 0,
    selesai: false,
    terbaik: bacaBertahanBest(),
    targetRating: RATING_AWAL,
  };
}

/**
 * Catat jawaban benar: skor bertambah, target rating naik 70.
 * Mengembalikan state baru (tidak mutasi).
 */
export function catatBenar(state) {
  return {
    ...state,
    skor: state.skor + 1,
    targetRating: RATING_AWAL + (state.skor + 1) * KESULAN_TAMBAH,
  };
}

/**
 * Catat jawaban salah: game over (selesai = true).
 * Mengembalikan state baru (tidak mutasi).
 */
export function catatSalah(state) {
  if (state.selesai) return state;
  return { ...state, selesai: true };
}

/**
 * Mulai ulang Bertahan: reset skor dan target, simpan terbaik jika lebih tinggi.
 * Mengembalikan state baru (tidak mutasi).
 */
export function resetBertahan(state) {
  const terbaik = Math.max(state.terbaik, state.skor);
  tulisBertahanBest(terbaik);
  return { skor: 0, selesai: false, terbaik, targetRating: RATING_AWAL };
}

/** Apakah latihan Bertahan sudah berakhir (salah pertama). */
export function bertahanSelesai(state) {
  return Boolean(state.selesai);
}

/** Rating target soal berikutnya. */
export function targetRatingBertahan(state) {
  return state.targetRating;
}
