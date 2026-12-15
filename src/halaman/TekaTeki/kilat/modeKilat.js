/**
 * Logika murni mode Kilat (Rush) — tidak menyentuh React maupun DOM.
 *
 * ATURAN RUSH
 *  Pemain memilih durasi 3 atau 5 menit (tampilan kartu radio diadopsi dari
 *  WebCatur/ChessClub, ALUR MAIN-nya dari open-chess `PuzzleRush.tsx`):
 *  satu jam berjalan untuk seluruh sesi, bukan stopwatch per soal. Waktu habis
 *  atau pukulan ketiga mengakhiri sesi. Skor = jumlah soal yang diselesaikan
 *  benar; skor terbaik disimpan terpisah per durasi.
 *
 *  Pemain memiliki 3 pukulan (strikes). Setiap jawaban salah menambah satu
 *  pukulan. Setelah pukulan ketiga, latihan berakhir (game over). Petunjuk dan
 *  Lihat solusi juga menandai soal salah, jadi keduanya menghabiskan pukulan.
 *
 *  Modul ini murni: semua fungsi menerima dan mengembalikan state, tidak ada
 *  state bawaan di dalamnya. Satu-satunya efek samping adalah baca/tulis skor
 *  terbaik lewat fasad penyimpanan sesi yang aman. Rekor hanya boleh NAIK:
 *  pemanggil mengirim skor sesi yang baru selesai (bisa di bawah rekor lama),
 *  jadi penyimpanan selalu memakai nilai terbesar yang pernah tercapai.
 */

import { bacaAngka, tulis } from "../../../modul/sesi/preferensi.js";

/** Jumlah pukulan sebelum latihan berakhir. */
export const JUMLAH_PUKULAN = 3;

/** Durasi yang ditawarkan pemilih WebCatur/ChessClub. */
export const DURASI_KILAT = Object.freeze([3, 5]);

/** Durasi yang dipakai bila penyimpanan kosong atau nilainya tidak dikenal. */
export const DURASI_BAWAAN = 3;

/** Kunci lama (3 menit) sengaja dipertahankan; 5 menit punya kunci sendiri. */
function kunciRushBest(durasi) {
  return durasi === 5 ? "puzzleRushBest5" : "puzzleRushBest";
}

/** Apakah `nilai` termasuk durasi yang ditawarkan? */
export function durasiSah(nilai) {
  return DURASI_KILAT.includes(Number(nilai));
}

/** Konversi menit → detik, dengan jatuh ke durasi bawaan untuk nilai asing. */
export function detikDariMenit(menit) {
  return (durasiSah(menit) ? Number(menit) : DURASI_BAWAAN) * 60;
}

/** Tampilkan sisa detik sebagai mm:ss (mis. "04:32", "00:00"). */
export function formatSisaWaktu(detik) {
  const bulat = Math.max(0, Math.floor(Number(detik) || 0));
  const m = Math.floor(bulat / 60);
  const d = bulat % 60;
  return `${String(m).padStart(2, "0")}:${String(d).padStart(2, "0")}`;
}

/** Baca skor terbaik untuk satu durasi dari penyimpanan. */
export function bacaRushBest(durasi = DURASI_BAWAAN) {
  const nilai = bacaAngka(kunciRushBest(durasi), 0);
  return Number.isFinite(nilai) && nilai >= 0 ? Math.round(nilai) : 0;
}

/**
 * Simpan skor terbaik untuk satu durasi. Rekor hanya boleh NAIK: nilai di bawah
 * rekor tersimpan diabaikan. Mengembalikan rekor yang tersimpan supaya pemanggil
 * bisa menyegarkan state panel dari satu sumber nilai.
 */
export function tulisRushBest(nilai, durasi = DURASI_BAWAAN) {
  const terbaik = Math.max(bacaRushBest(durasi), Math.round(nilai) || 0);
  tulis(kunciRushBest(durasi), String(terbaik));
  return terbaik;
}

/**
 * Rekam rekor sesi yang sudah berakhir, lalu kembalikan state dengan `terbaik`
 * terbaru. Tanpa ini layar selesai menampilkan rekor yang dibaca saat sesi
 * dimulai, sehingga skor terbaik baru tidak pernah terlihat.
 */
export function simpanRekor(state) {
  // `state.terbaik` ikut dibandingkan: bila penyimpanan diblokir, rekor yang
  // sudah naik di memori tidak boleh turun hanya karena bacaannya 0.
  const terbaik = tulisRushBest(Math.max(state.skor ?? 0, state.terbaik ?? 0), state.durasi);
  return { ...state, terbaik };
}

/**
 * Mulai/pasang ulang jam sesi. Deadline memakai wall-clock (`Date.now()`),
 * seperti `performance.now()` pada open-chess: jeda antar soal tidak menambah
 * waktu, dan ganti soal tidak mengulang hitungan.
 */
export function mulaiRush(state, sekarang = Date.now()) {
  const durasi = durasiSah(state?.durasi) ? Number(state.durasi) : DURASI_BAWAAN;
  const detik = detikDariMenit(durasi);
  return {
    ...state,
    durasi,
    sisaDetik: detik,
    berakhirPada: sekarang + detik * 1000,
    sebabSelesai: null,
    selesai: false,
  };
}

/** State awal Rush untuk durasi tertentu. */
export function buatAwalRush(durasi = DURASI_BAWAAN) {
  return mulaiRush({
    durasi,
    strikes: 0,
    skor: 0,
    selesai: false,
    terbaik: bacaRushBest(durasi),
  });
}

/**
 * Catat jawaban benar: skor bertambah, pukulan tidak berubah, rekor langsung tersimpan.
 * Mengembalikan state baru (tidak mutasi).
 */
export function catatBenar(state) {
  if (state?.selesai) return state;
  const skor = state.skor + 1;
  const terbaik = tulisRushBest(Math.max(state.terbaik ?? 0, skor), state.durasi);
  return { ...state, skor, terbaik };
}

/**
 * Catat jawaban salah: pukulan bertambah. Jika tercapai batas, sesi berakhir
 * dengan sebab "pukulan" dan jam dimatikan.
 */
export function catatSalah(state) {
  if (state?.selesai) return state;
  const strikes = state.strikes + 1;
  const selesai = strikes >= JUMLAH_PUKULAN;
  return {
    ...state,
    strikes,
    selesai,
    sebabSelesai: selesai ? "pukulan" : null,
    berakhirPada: selesai ? null : state.berakhirPada,
  };
}

/**
 * Akhiri karena waktu habis. Pengaman `selesai` mencegah double-end bila
 * timeout bersamaan dengan pukulan ketiga.
 */
export function akhiriRush(state, sebab = "waktu") {
  if (!state || state.selesai) return state;
  return {
    ...state,
    selesai: true,
    sebabSelesai: sebab,
    sisaDetik: sebab === "waktu" ? 0 : state.sisaDetik,
    berakhirPada: null,
  };
}

/**
 * Mulai ulang Rush: reset strikes, skor, dan jam; simpan terbaik jika skor
 * lebih tinggi. Durasi diambil dari state sehingga kartu yang sedang dipilih
 * dipakai restart.
 */
export function resetRush(state) {
  const durasi = durasiSah(state?.durasi) ? Number(state.durasi) : DURASI_BAWAAN;
  const terbaik = tulisRushBest(Math.max(state?.terbaik ?? 0, state?.skor ?? 0), durasi);
  return mulaiRush({ ...state, strikes: 0, skor: 0, selesai: false, terbaik });
}

/** Apakah latihan Rush sudah berakhir (waktu habis atau pukulan ketiga). */
export function rushSelesai(state) {
  return Boolean(state?.selesai);
}

/** Sisa pukulan yang boleh dilakukan sebelum game over. */
export function sisaPukulan(state) {
  return Math.max(0, JUMLAH_PUKULAN - (state?.strikes ?? 0));
}
