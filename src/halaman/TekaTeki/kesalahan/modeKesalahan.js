/**
 * Logika murni mode Kesalahan (My Mistakes) — tidak menyentuh React maupun DOM.
 *
 * ATURAN KESALAHAN
 *  Pemain melihat posisi dari kesalahan lama mereka (FEN 2 ply sebelum
 *  kesalahan terjadi) dan harus mencari langkah terbaik — bukan mengulangi
 *  kesalahan yang pernah dilakukan. Satu jawaban salah mengakhiri latihan
 *  (game over). Skor = jumlah kesalahan yang berhasil dikoreksi. Skor terbaik
 *  disimpan ke penyimpanan perangkat.
 *
 *  Setiap entri kesalahan: { id, fen, langkah (kesalahan yang pernah dilakukan),
 *  langkahTerbaik (langkah yang seharusnya), tanggal }.
 *  Data dimuat dari penyimpanan lokal (`puzzleKesalahan`). Belum ada pipeline
 *  deteksi kesalahan otomatis, jadi entri awal kosong dan mode menampilkan
 *  pesan kosong bila belum ada yang dicatat.
 *
 *  Modul ini murni: semua fungsi menerima dan mengembalikan state.
 */

import { bacaAngka, tulis } from "../../../modul/sesi/preferensi.js";

/** Kunci penyimpanan entri kesalahan pemain. */
const KUNCI_KESALAHAN = "puzzleKesalahan";

/** Kunci penyimpanan skor terbaik Kesalahan. */
const KUNCI_KESALAHAN_TERBAIK = "puzzleKesalahanBest";

/** Baca entri kesalahan dari penyimpanan. */
export function bacaKesalahan() {
  try {
    const mentah = localStorage.getItem(KUNCI_KESALAHAN);
    if (!mentah) return [];
    const daftar = JSON.parse(mentah);
    return Array.isArray(daftar) ? daftar : [];
  } catch {
    return [];
  }
}

/** Simpan entri kesalahan ke penyimpanan. */
export function tulisKesalahan(daftar) {
  try {
    localStorage.setItem(KUNCI_KESALAHAN, JSON.stringify(daftar));
  } catch {
    // localStorage diblokir: entri tidak tersimpan, mode tetap berjalan
  }
}

/** Baca skor terbaik Kesalahan dari penyimpanan sesi. */
export function bacaKesalahanBest() {
  const nilai = bacaAngka(KUNCI_KESALAHAN_TERBAIK, 0);
  return Number.isFinite(nilai) && nilai >= 0 ? Math.round(nilai) : 0;
}

/** Simpan skor terbaik Kesalahan. */
export function tulisKesalahanBest(nilai) {
  tulis(KUNCI_KESALAHAN_TERBAIK, String(Math.max(0, Math.round(nilai))));
}

/** State awal Kesalahan. */
export function buatAwalKesalahan() {
  return {
    daftar: bacaKesalahan(),
    skor: 0,
    selesai: false,
    terbaik: bacaKesalahanBest(),
    indeks: 0,
  };
}

/**
 * Catat jawaban benar: kesalahan berhasil dikoreksi, skor bertambah, dan
 * indeks maju ke entri berikutnya agar soal baru ditampilkan.
 * Mengembalikan state baru (tidak mutasi).
 */
export function catatBenar(state) {
  return { ...state, skor: state.skor + 1, indeks: state.indeks + 1 };
}

/**
 * Catat jawaban salah: kesalahan tidak dikoreksi, game over.
 * Mengembalikan state baru (tidak mutasi).
 */
export function catatSalah(state) {
  if (state.selesai) return state;
  return { ...state, selesai: true };
}

/**
 * Mulai ulang Kesalahan: reset skor, simpan terbaik, muat ulang daftar.
 * Mengembalikan state baru (tidak mutasi).
 */
export function resetKesalahan(state) {
  const terbaik = Math.max(state.terbaik, state.skor);
  tulisKesalahanBest(terbaik);
  return {
    daftar: bacaKesalahan(),
    skor: 0,
    selesai: false,
    terbaik,
    indeks: 0,
  };
}

/** Apakah latihan Kesalahan sudah berakhir (salah pertama). */
export function kesalahanSelesai(state) {
  return Boolean(state.selesai);
}

/** Entri kesalahan yang sedang ditampilkan. */
export function kesalahanSaatIni(state) {
  return state.daftar[state.indeks] ?? null;
}

/** Apakah masih ada entri kesalahan yang belum ditampilkan. */
export function adaKesalahanBerikutnya(state) {
  return state.indeks + 1 < state.daftar.length;
}
