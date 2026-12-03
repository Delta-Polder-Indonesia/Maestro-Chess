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

import { bacaAngka, bacaTeks, tulis } from "../../../modul/sesi/preferensi.js";

/** Besarnya kenaikan target rating per langkah bucket (tiap 8 hari satu siklus). */
export const KESULAN_TAMBAH = 100;

/** Rating target minimum untuk mode Harian. */
export const RATING_TARGET_DASAR = 1400;

/** Kunci penyimpanan skor terbaik Harian (streak hari berturut-turut). */
const KUNCI_HARIAN_TERBAIK = "puzzleHarianBest";
const KUNCI_HARIAN_SELESAI = "puzzleHarianSelesai";

/** Tanggal kalender lokal dalam format YYYY-MM-DD (bukan tanggal UTC). */
export function tanggalKalenderLokal(waktu = new Date()) {
  const tahun = waktu.getFullYear();
  const bulan = String(waktu.getMonth() + 1).padStart(2, "0");
  const hari = String(waktu.getDate()).padStart(2, "0");
  return `${tahun}-${bulan}-${hari}`;
}

/** Urai YYYY-MM-DD ke nomor hari kalender UTC agar bebas pergeseran DST. */
function uraiTanggal(tanggal) {
  const cocok = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(tanggal ?? ""));
  if (!cocok) return null;
  const tahun = Number(cocok[1]);
  const bulan = Number(cocok[2]);
  const hari = Number(cocok[3]);
  const ms = Date.UTC(tahun, bulan - 1, hari);
  const cek = new Date(ms);
  if (cek.getUTCFullYear() !== tahun || cek.getUTCMonth() + 1 !== bulan || cek.getUTCDate() !== hari) {
    return null;
  }
  return { tahun, bulan, hari, utcHari: Math.floor(ms / 86400000) };
}

/** Selisih hari kalender bertanda (`tanggalAkhir - tanggalAwal`). */
export function selisihHariKalender(tanggalAwal, tanggalAkhir) {
  const awal = uraiTanggal(tanggalAwal);
  const akhir = uraiTanggal(tanggalAkhir);
  if (!awal || !akhir) return NaN;
  return akhir.utcHari - awal.utcHari;
}

function bacaRekamanHarian() {
  try {
    const data = JSON.parse(bacaTeks(KUNCI_HARIAN_SELESAI, ""));
    if (!data || typeof data.tanggal !== "string") return null;
    return data;
  } catch {
    return null;
  }
}

/** Hitung baseline streak sebelum mengerjakan `tanggal` berdasarkan rekaman terakhir. */
function evaluasiRekamanHarian(tanggal) {
  const data = bacaRekamanHarian();
  if (!data) return { hasil: null, basisRentetan: 0 };
  const basisTersimpan = Number.isFinite(data.basisRentetan) && data.basisRentetan >= 0
    ? Math.round(data.basisRentetan)
    : 0;
  if (data.tanggal === tanggal) {
    if (data.status === "benar" || data.status === "salah") {
      const rentetan = data.status === "benar"
        ? (Number.isFinite(data.rentetan) && data.rentetan > 0 ? Math.round(data.rentetan) : basisTersimpan + 1)
        : 0;
      return {
        hasil: { status: data.status, skor: data.status === "benar" ? 1 : 0, rentetan },
        basisRentetan: basisTersimpan,
      };
    }
    return { hasil: null, basisRentetan: basisTersimpan };
  }
  // Hari baru: streak berlanjut hanya jika tepat sehari setelah penyelesaian benar,
  // atau sehari setelah sebelumTanggal ketika kemarin sedang diulang via Main Lagi.
  if (data.status === "benar" && selisihHariKalender(data.tanggal, tanggal) === 1) {
    const rentetanKemarin = Number.isFinite(data.rentetan) && data.rentetan > 0
      ? Math.round(data.rentetan)
      : 1;
    return { hasil: null, basisRentetan: rentetanKemarin };
  }
  if (data.status === "belum"
    && typeof data.sebelumTanggal === "string"
    && selisihHariKalender(data.sebelumTanggal, tanggal) === 1) {
    return { hasil: null, basisRentetan: basisTersimpan };
  }
  return { hasil: null, basisRentetan: 0 };
}

/** Persistensikan hasil harian setelah state React diperbarui. */
export function simpanHarianSelesai(state) {
  if (!state?.tanggal || !state.selesai || !["benar", "salah"].includes(state.status)) return;
  const basisRentetan = Number.isFinite(state.basisRentetan) && state.basisRentetan >= 0
    ? Math.round(state.basisRentetan)
    : 0;
  const rentetan = state.status === "benar"
    ? (Number.isFinite(state.rentetan) && state.rentetan > 0 ? Math.round(state.rentetan) : basisRentetan + 1)
    : 0;
  tulis(KUNCI_HARIAN_SELESAI, JSON.stringify({
    tanggal: state.tanggal,
    status: state.status,
    rentetan,
    basisRentetan,
  }));
  if (rentetan > 0) tulisHarianBest(Math.max(state.terbaik ?? 0, rentetan));
}

/** Baca skor terbaik dari penyimpanan. */
export function bacaHarianBest() {
  const nilai = bacaAngka(KUNCI_HARIAN_TERBAIK, 0);
  return Number.isFinite(nilai) && nilai >= 0 ? Math.round(nilai) : 0;
}

/** Simpan skor terbaik secara monotonik (rekor tidak pernah turun). */
export function tulisHarianBest(nilai) {
  const bersih = Number.isFinite(nilai) && nilai >= 0 ? Math.round(nilai) : 0;
  const terbaik = Math.max(bacaHarianBest(), bersih);
  tulis(KUNCI_HARIAN_TERBAIK, String(terbaik));
  return terbaik;
}

/** Hari dalam tahun untuk sebuah tanggal (1–366), bebas pergeseran zona waktu DST. */
export function hariDalamTahun(tanggal) {
  const urai = uraiTanggal(tanggal);
  if (!urai) return 1;
  return urai.utcHari - Math.floor(Date.UTC(urai.tahun, 0, 1) / 86400000) + 1;
}

/** Target rating harian: 1400 + (hariDalamTahun % 8) × 100. */
export function targetRatingHarian(tanggal) {
  return RATING_TARGET_DASAR + (hariDalamTahun(tanggal) % 8) * KESULAN_TAMBAH;
}

/** State awal Harian untuk sebuah tanggal. */
export function buatAwalHarian(tanggal) {
  const { hasil, basisRentetan } = evaluasiRekamanHarian(tanggal);
  const rentetan = hasil ? hasil.rentetan : basisRentetan;
  const terbaik = Math.max(bacaHarianBest(), hasil?.status === "benar" ? rentetan : 0);
  return {
    tanggal,
    skor: hasil?.skor ?? 0,
    selesai: Boolean(hasil),
    status: hasil?.status ?? "belum",
    rentetan,
    basisRentetan,
    terbaik,
    targetRating: targetRatingHarian(tanggal),
  };
}

/**
 * Catat jawaban benar: skor = 1, selesai = true, streak hari berturut-turut naik 1.
 * Mengembalikan state baru (tidak mutasi).
 */
export function catatBenar(state) {
  if (state?.selesai) return state;
  const basisRentetan = Number.isFinite(state?.basisRentetan) && state.basisRentetan >= 0
    ? Math.round(state.basisRentetan)
    : 0;
  const rentetan = basisRentetan + 1;
  const terbaik = tulisHarianBest(Math.max(state?.terbaik ?? 0, rentetan));
  return {
    ...state,
    skor: 1,
    selesai: true,
    status: "benar",
    rentetan,
    basisRentetan,
    terbaik,
  };
}

/**
 * Catat jawaban salah: selesai = true, skor tetap 0, streak aktif terputus.
 * Mengembalikan state baru (tidak mutasi).
 */
export function catatSalah(state) {
  if (state?.selesai) return state;
  return { ...state, selesai: true, status: "salah", rentetan: 0 };
}

/**
 * Mulai ulang Harian: reset skor/selesai, pertahankan baseline streak sebelum hari itu
 * supaya mengulang tanggal yang sama tidak menggandakan streak.
 */
export function resetHarian(state, tanggalBaru) {
  const samaTanggal = Boolean(state?.tanggal && state.tanggal === tanggalBaru);
  let basisRentetan = 0;
  let sebelumTanggal = null;
  if (samaTanggal) {
    basisRentetan = Number.isFinite(state?.basisRentetan) && state.basisRentetan >= 0
      ? Math.round(state.basisRentetan)
      : 0;
  } else if (state?.status === "benar" && selisihHariKalender(state.tanggal, tanggalBaru) === 1) {
    basisRentetan = Number.isFinite(state.rentetan) && state.rentetan > 0
      ? Math.round(state.rentetan)
      : 1;
    sebelumTanggal = state.tanggal;
  }
  const terbaik = tulisHarianBest(Math.max(state?.terbaik ?? 0, state?.rentetan ?? 0, state?.skor ?? 0));
  if (basisRentetan > 0) {
    tulis(KUNCI_HARIAN_SELESAI, JSON.stringify({
      tanggal: tanggalBaru,
      status: "belum",
      basisRentetan,
      ...(sebelumTanggal ? { sebelumTanggal } : {}),
    }));
  } else {
    tulis(KUNCI_HARIAN_SELESAI, "");
  }
  return {
    tanggal: tanggalBaru,
    skor: 0,
    selesai: false,
    status: "belum",
    rentetan: basisRentetan,
    basisRentetan,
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
