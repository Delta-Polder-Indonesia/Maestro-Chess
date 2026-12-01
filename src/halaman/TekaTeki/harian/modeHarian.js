/**
 * Logika murni mode Harian (Daily) — tidak menyentuh React maupun DOM.
 *
 * ATURAN HARIAN
 *  Satu soal per hari, dipilih berdasarkan tanggal kalender (YYYY-MM-DD).
 *  Soal harian tidak punya rating (data harian tidak menyertakan rating), jadi
 *  tidak menggerakkan rating Glicko-2 pemain. Target rating ditampilkan hanya
 *  sebagai informasi tingkat kesulitan: `1400 + (hariDalamTahun % 8) × 100`.
 *
 *  Skor = 1 bila soal harian hari ini sudah diselesaikan, 0 jika belum.
 *  Satu jawaban (benar atau salah) menandai soal harian selesai untuk hari itu.
 *  Skor terbaik (streak hari berturut-turut menyelesaikan) disimpan perangkat.
 *
 *  Modul ini murni: semua fungsi menerima dan mengembalikan state.
 */

import { bacaAngka, tulis } from "../../../modul/sesi/preferensi.js";

/** Besarnya kenaikan target rating per langkah bucket (tiap 8 hari satu siklus). */
export const KESULAN_TAMBAH = 100;

/** Rating target minimum untuk mode Harian. */
export const RATING_TARGET_DASAR = 1400;

/** Kunci penyimpanan skor terbaik Harian (streak hari berturut-turut). */
const KUNCI_HARIAN_TERBAIK = "puzzleHarianBest";

/** Baca skor terbaik dari penyimpanan. */
export function bacaHarianBest() {
  const nilai = bacaAngka(KUNCI_HARIAN_TERBAIK, 0);
  return Number.isFinite(nilai) && nilai >= 0 ? Math.round(nilai) : 0;
}

/** Simpan skor terbaik. */
export function tulisHarianBest(nilai) {
  tulis(KUNCI_HARIAN_TERBAIK, String(Math.max(0, Math.round(nilai))));
}

/** Hari dalam tahun untuk sebuah tanggal (1–366). */
export function hariDalamTahun(tanggal) {
  const awalan = new Date(`${tanggal}T00:00:00`);
  const awalTahun = new Date(awalan.getFullYear(), 0, 1);
  const selisih = awalan - awalTahun;
  return Math.floor(selisih / 86400000) + 1;
}

/** Target rating harian: 1400 + (hariDalamTahun % 8) × 100. */
export function targetRatingHarian(tanggal) {
  return RATING_TARGET_DASAR + (hariDalamTahun(tanggal) % 8) * KESULAN_TAMBAH;
}

/** State awal Harian untuk sebuah tanggal. */
export function buatAwalHarian(tanggal) {
  return {
    tanggal,
    skor: 0,
    selesai: false,
    terbaik: bacaHarianBest(),
    targetRating: targetRatingHarian(tanggal),
  };
}

/**
 * Catat jawaban benar: skor = 1, selesai = true.
 * Mengembalikan state baru (tidak mutasi).
 */
export function catatBenar(state) {
  return { ...state, skor: 1, selesai: true };
}

/**
 * Catat jawaban salah: selesai = true, skor tetap 0.
 * Mengembalikan state baru (tidak mutasi).
 */
export function catatSalah(state) {
  if (state.selesai) return state;
  return { ...state, selesai: true };
}

/**
 * Mulai ulang Harian untuk tanggal baru: reset skor/selesai, simpan terbaik.
 * Mengembalikan state baru (tidak mutasi).
 */
export function resetHarian(state, tanggalBaru) {
  const terbaik = Math.max(state.terbaik, state.skor);
  tulisHarianBest(terbaik);
  return {
    tanggal: tanggalBaru,
    skor: 0,
    selesai: false,
    terbaik,
    targetRating: targetRatingHarian(tanggalBaru),
  };
}

/** Apakah soal harian hari ini sudah selesai. */
export function harianSelesai(state) {
  return Boolean(state.selesai);
}

/** Rating target soal harian. */
export function targetRatingHarianState(state) {
  return state.targetRating;
}

/** Indeks deterministik soal harian bila tanggal tidak cocok data. */
export function indeksHarian(tanggal, jumlah) {
  const day = hariDalamTahun(tanggal);
  return (day * 2654435761) % jumlah;
}

/**
 * Pilih soal harian dari kolam snapshot tahun berjalan.
 *
 * Mengembalikan `{ soal, cadangan }`: `cadangan` benar bila snapshot tidak
 * memuat tanggal itu sehingga soal diambil lewat `indeksHarian`. Panel memakai
 * penanda ini supaya pemain tahu soal yang tampil bukan soal hari ini — tanpa
 * itu tanggal di kepala panel seolah menjamin soal yang tampil memang bertanggal
 * hari tersebut.
 *
 * Fungsi murni; kolam kosong menghasilkan `null` (bukan soal acak dari indeks 0).
 */
export function pilihSoalHarian(kolam, tanggal) {
  const daftar = Array.isArray(kolam) ? kolam : [];
  if (!daftar.length || !tanggal) return null;
  const cocok = daftar.find((item) => item?.tanggal === tanggal);
  if (cocok) return { soal: cocok, cadangan: false };
  const soal = daftar[indeksHarian(tanggal, daftar.length)] ?? null;
  return soal ? { soal, cadangan: true } : null;
}
