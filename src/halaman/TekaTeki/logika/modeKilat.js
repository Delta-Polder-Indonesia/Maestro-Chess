/**
 * Logika murni mode Kilat (Rush) — tidak menyentuh React maupun DOM.
 *
 * ATURAN RUSH
 *  Pemain memiliki 3 pukulan (strikes). Setiap jawaban salah menambah satu
 *  pukulan. Setelah pukulan ketiga, latihan berakhir (game over). Skor =
 *  jumlah jawaban benar. Skor terbaik disimpan sebagai `puzzleRushBest` dan
 *  bertahan antar sesi.
 *
 *  Petunjuk dan Lihat solusi juga menandai soal salah (seperti di mode biasa),
 *  jadi keduanya juga menghabiskan satu pukulan bila soal belum ditandai.
 *
 *  Modul ini murni: semua fungsi menerima dan mengembalikan state, tidak ada
 *  state bawaan di dalamnya.
 */

import { bacaAngka, tulis } from "../../../modul/sesi/preferensi.js";

/** Jumlah pukulan sebelum latihan berakhir. */
export const JUMLAH_PUKULAN = 3;

/** Kunci penyimpanan skor terbaik Rush. */
const KUNCI_RUSH_TERBAIK = "puzzleRushBest";

/** Baca skor terbaik dari penyimpanan. */
export function bacaRushBest() {
  const nilai = bacaAngka(KUNCI_RUSH_TERBAIK, 0);
  return Number.isFinite(nilai) && nilai >= 0 ? Math.round(nilai) : 0;
}

/** Simpan skor terbaik. */
export function tulisRushBest(nilai) {
  tulis(KUNCI_RUSH_TERBAIK, String(Math.max(0, Math.round(nilai))));
}

/** State awal Rush. */
export function buatAwalRush() {
  return { strikes: 0, skor: 0, selesai: false, terbaik: bacaRushBest() };
}

/**
 * Catat jawaban benar: skor bertambah, pukulan tidak berubah.
 * Mengembalikan state baru (tidak mutasi).
 */
export function catatBenar(state) {
  return { ...state, skor: state.skor + 1 };
}

/**
 * Catat jawaban salah: pukulan bertambah. Jika tercapai batas, selesai = true.
 * Mengembalikan state baru (tidak mutasi).
 */
export function catatSalah(state) {
  if (state.selesai) return state;
  const strikes = state.strikes + 1;
  return {
    ...state,
    strikes,
    selesai: strikes >= JUMLAH_PUKULAN,
  };
}

/**
 * Mulai ulang Rush: reset strikes dan skor, simpan terbaik jika skor lebih
 * tinggi, kembalikan state baru.
 */
export function resetRush(state) {
  const terbaik = Math.max(state.terbaik, state.skor);
  tulisRushBest(terbaik);
  return { strikes: 0, skor: 0, selesai: false, terbaik };
}

/** Apakah latihan Rush sudah berakhir (pukulan ketiga tercapai). */
export function rushSelesai(state) {
  return Boolean(state.selesai);
}

/** Sisa pukulan yang boleh dilakukan sebelum game over. */
export function sisaPukulan(state) {
  return Math.max(0, JUMLAH_PUKULAN - state.strikes);
}
