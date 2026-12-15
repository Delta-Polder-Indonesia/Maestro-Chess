/**
 * Logika murni mode Bertahan (Survival) — tidak menyentuh React maupun DOM.
 *
 * ATURAN BERTAHAN
 *  Pemain bertahan dengan menyelesaikan soal berturut-turut. Target rating
 *  soal naik 70 tiap soal (600, 670, 740, …). Pemain punya 3 nyawa: tiap
 *  jawaban salah menghabiskan satu nyawa, dan nyawa ketiga mengakhiri
 *  latihan (game over). Skor = jumlah soal yang diselesaikan benar. Skor
 *  terbaik disimpan ke penyimpanan perangkat. Setiap jawaban juga dicatat
 *  berurutan di `hasil` (benar = true, salah = false) supaya panel bisa
 *  menampilkan centang/silang per langkah.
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

/** Jumlah nyawa/kesalahan sebelum latihan berakhir. */
export const JUMLAH_NYAWA = 3;

/** Kunci penyimpanan skor terbaik Bertahan. */
const KUNCI_BERTAHAN_TERBAIK = "puzzleBertahanBest";

/** Baca skor terbaik dari penyimpanan. */
export function bacaBertahanBest() {
  const nilai = bacaAngka(KUNCI_BERTAHAN_TERBAIK, 0);
  return Number.isFinite(nilai) && nilai >= 0 ? Math.round(nilai) : 0;
}

/** Simpan skor terbaik. Rekor hanya boleh naik. */
export function tulisBertahanBest(nilai) {
  const terbaik = Math.max(bacaBertahanBest(), Math.round(nilai) || 0);
  tulis(KUNCI_BERTAHAN_TERBAIK, String(terbaik));
  return terbaik;
}

/** Rekam rekor sesi yang selesai, lalu kembalikan state dengan terbaik terbaru. */
export function simpanRekor(state) {
  const terbaik = tulisBertahanBest(Math.max(state.skor ?? 0, state.terbaik ?? 0));
  return { ...state, terbaik };
}

/** State awal Bertahan. */
export function buatAwalBertahan() {
  return {
    skor: 0,
    nyawa: 0,
    selesai: false,
    terbaik: bacaBertahanBest(),
    targetRating: RATING_AWAL,
    hasil: [],
  };
}

/** Jejak hasil jawaban berurutan; aman bila state lama belum punya `hasil`. */
export function daftarHasilBertahan(state) {
  return Array.isArray(state?.hasil) ? state.hasil : [];
}

/**
 * Catat jawaban benar: skor bertambah, target rating naik 70, rekor langsung tersimpan.
 * Mengembalikan state baru (tidak mutasi).
 */
export function catatBenar(state) {
  if (state.selesai) return state;
  const skor = state.skor + 1;
  const terbaik = tulisBertahanBest(Math.max(state.terbaik ?? 0, skor));
  return {
    ...state,
    skor,
    terbaik,
    targetRating: RATING_AWAL + skor * KESULAN_TAMBAH,
    hasil: [...daftarHasilBertahan(state), true],
  };
}

/**
 * Catat jawaban salah: nyawa bertambah; nyawa ketiga mengakhiri sesi.
 * Mengembalikan state baru (tidak mutasi).
 */
export function catatSalah(state) {
  if (state.selesai) return state;
  const nyawa = state.nyawa + 1;
  const selesai = nyawa >= JUMLAH_NYAWA;
  return { ...state, nyawa, selesai, hasil: [...daftarHasilBertahan(state), false] };
}

/**
 * Mulai ulang Bertahan: reset skor/nyawa/target, simpan terbaik jika lebih tinggi.
 * Mengembalikan state baru (tidak mutasi).
 */
export function resetBertahan(state) {
  const terbaik = tulisBertahanBest(Math.max(state.terbaik ?? 0, state.skor ?? 0));
  return { skor: 0, nyawa: 0, selesai: false, terbaik, targetRating: RATING_AWAL, hasil: [] };
}

/** Apakah latihan Bertahan sudah berakhir (nyawa habis). */
export function bertahanSelesai(state) {
  return Boolean(state.selesai);
}

/** Rating target soal berikutnya. */
export function targetRatingBertahan(state) {
  return state?.targetRating ?? RATING_AWAL;
}

/** Sisa nyawa sebelum game over. */
export function sisaNyawa(state) {
  return Math.max(0, JUMLAH_NYAWA - (state.nyawa ?? 0));
}
