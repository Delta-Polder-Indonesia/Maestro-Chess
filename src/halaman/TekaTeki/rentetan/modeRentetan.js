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
import { RATING_AWAL } from "../../../modul/tekaTeki/index.js";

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

/** Simpan skor terbaik. Rekor hanya boleh naik. */
export function tulisRentetanBest(nilai) {
  const terbaik = Math.max(bacaRentetanBest(), Math.max(0, Math.round(Number(nilai)) || 0));
  tulis(KUNCI_RENTE_TERBAIK, String(terbaik));
  return terbaik;
}

/**
 * Hitung target rating untuk soal ke-n dalam rentetan.
 * target = max(600, ratingPemain − 300) + n×30
 */
export function hitungTargetRentetan(ratingPemain, n) {
  const angkaRating = Number(ratingPemain);
  const ratingSah = Number.isFinite(angkaRating) && angkaRating > 0 ? angkaRating : RATING_AWAL.rating;
  const langkah = Number.isFinite(Number(n)) && Number(n) >= 0 ? Math.floor(Number(n)) : 0;
  const dasar = Math.max(RATING_TARGET_MINIMUM, ratingSah - JARAK_DIBAWAH_RATING);
  return dasar + langkah * KESULAN_TAMBAH;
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
 * Catat jawaban benar: skor bertambah, target rating naik 30, dan rekor
 * terbaik langsung disimpan ke perangkat begitu tercapai.
 * Mengembalikan state baru (tidak mutasi).
 */
export function catatBenar(state) {
  if (state?.selesai) return state;
  const skor = (state.skor ?? 0) + 1;
  const terbaikLama = state.terbaik ?? 0;
  const terbaik = skor > terbaikLama ? tulisRentetanBest(skor) : Math.max(terbaikLama, bacaRentetanBest());
  return {
    ...state,
    skor,
    terbaik,
    targetRating: hitungTargetRentetan(state.ratingPemain, skor),
  };
}

/**
 * Catat jawaban salah: rentetan berakhir (game over), rekor tetap terjaga.
 * Mengembalikan state baru (tidak mutasi).
 */
export function catatSalah(state) {
  if (state.selesai) return state;
  const terbaik = (state.skor ?? 0) > (state.terbaik ?? 0)
    ? tulisRentetanBest(state.skor)
    : Math.max(state.terbaik ?? 0, bacaRentetanBest());
  return { ...state, selesai: true, terbaik };
}

/**
 * Mulai ulang Rentetan: reset skor dan target, simpan terbaik jika lebih tinggi.
 * Mengembalikan state baru (tidak mutasi).
 */
export function resetRentetan(state, ratingPemainBaru = state?.ratingPemain) {
  const terbaik = tulisRentetanBest(Math.max(state?.terbaik ?? 0, state?.skor ?? 0));
  return {
    skor: 0,
    selesai: false,
    terbaik,
    ratingPemain: ratingPemainBaru,
    targetRating: hitungTargetRentetan(ratingPemainBaru, 0),
  };
}

/** Apakah latihan Rentetan sudah berakhir (salah pertama). */
export function rentetanSelesai(state) {
  return Boolean(state?.selesai);
}

/** Rating target soal berikutnya. */
export function targetRatingRentetan(state) {
  return state?.targetRating ?? hitungTargetRentetan(state?.ratingPemain, 0);
}
