/**
 * Logika murni mode Kesalahan (My Mistakes) — tidak menyentuh React maupun DOM.
 *
 * ATURAN KESALAHAN
 *  Pemain melihat posisi dari kesalahan lama mereka dan harus mencari langkah
 *  terbaik — bukan mengulangi kesalahan yang pernah dilakukan. Satu jawaban salah
 *  mengakhiri latihan (game over). Skor = jumlah kesalahan yang berhasil
 *  dikoreksi. Skor terbaik disimpan ke penyimpanan perangkat.
 *
 *  Entri TIDAK LAGI dibaca dari kunci `puzzleKesalahan` yang tidak pernah
 *  ditulis siapa pun (dulu fitur ini selalu kosong walau berlabel "Versi Beta").
 *  Entri dibangun dari riwayat "Soal Rating" (`puzzleAttempts`): setiap soal
 *  rating yang dijawab salah menyimpan `momen` — FEN sebelum langkah pemain,
 *  langkah yang dicoba, dan langkah yang seharusnya. Jadi daftar kesalahan
 *  benar-benar berisi kesalahan pemain sendiri, tanpa pipeline terpisah.
 *
 *  Setiap entri: { id, fen, langkah (kesalahan, UCI), langkahTerbaik, tanggal }.
 *
 *  Modul ini murni: semua fungsi menerima dan mengembalikan state.
 */
import { bacaAngka, tulis } from "../../../modul/sesi/preferensi.js";
import { giliranDariFen } from "../../../modul/tekaTeki/index.js";
import { bacaAttempts } from "../rating/riwayatRating.js";

/** Kunci penyimpanan skor terbaik Kesalahan. */
const KUNCI_KESALAHAN_TERBAIK = "puzzleKesalahanBest";

/** Baca skor terbaik Kesalahan dari penyimpanan sesi. */
export function bacaKesalahanBest() {
  const nilai = bacaAngka(KUNCI_KESALAHAN_TERBAIK, 0);
  return Number.isFinite(nilai) && nilai >= 0 ? Math.round(nilai) : 0;
}

/** Simpan skor terbaik Kesalahan. Rekor hanya boleh naik. */
export function tulisKesalahanBest(nilai) {
  const terbaik = Math.max(bacaKesalahanBest(), Math.round(nilai) || 0);
  tulis(KUNCI_KESALAHAN_TERBAIK, String(terbaik));
  return terbaik;
}

/**
 * Entri kesalahan dari riwayat Soal Rating: hanya soal yang dijawab salah dan
 * menyimpan `momen`. Satu entri per id (riwayat menyimpan yang terbaru di depan)
 * supaya kesalahan yang sama tidak tampil dua kali.
 *
 * `baca` bisa disuntik untuk uji; bawaan membaca riwayat Soal Rating.
 */
export function bacaKesalahan(baca = bacaAttempts) {
  const hasil = [];
  const sudah = new Set();
  for (const entri of baca() ?? []) {
    if (!entri || entri.benar || sudah.has(entri.id) || !entri.momen) continue;
    const { fen, salah, benar } = entri.momen;
    if (!fen || !salah || !benar) continue;
    sudah.add(entri.id);
    hasil.push({
      id: entri.id,
      fen,
      langkah: salah,
      langkahTerbaik: benar,
      tanggal: entri.waktuTanda > 0 ? new Date(entri.waktuTanda).toISOString().slice(0, 10) : null,
    });
  }
  return hasil;
}

/**
 * Bentuk soal baku untuk satu entri kesalahan.
 * `pihak` wajib diturunkan dari giliran FEN sumber (`giliranDariFen`) supaya
 * orientasi papan dan indikator giliran akurat baik untuk Putih maupun Hitam.
 */
export function soalDariKesalahan(entri) {
  if (!entri || !entri.fen || !entri.langkahTerbaik) return null;
  const giliranFen = giliranDariFen(entri.fen);
  return {
    id: entri.id,
    fen: entri.fen,
    langkah: [entri.langkahTerbaik],
    pembuka: null,
    giliranFen,
    pihak: giliranFen || "w",
    rating: null,
    tema: [],
    jenis: "kesalahan",
    tanggal: entri.tanggal ?? null,
  };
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
 * Catat jawaban benar: kesalahan berhasil dikoreksi, skor bertambah, rekor
 * terbaik langsung disimpan bila terlampaui, dan indeks maju ke entri berikutnya.
 * Mengembalikan state baru (tidak mutasi).
 */
export function catatBenar(state) {
  if (state?.selesai) return state;
  const skor = (state.skor ?? 0) + 1;
  const terbaikLama = state.terbaik ?? 0;
  const terbaik = skor > terbaikLama ? tulisKesalahanBest(skor) : Math.max(terbaikLama, bacaKesalahanBest());
  return { ...state, skor, terbaik, indeks: (state.indeks ?? 0) + 1 };
}

/**
 * Mundurkan satu pencatatan benar saat pemain memilih "Ulangi soal ini" sebelum
 * berpindah ke entri berikutnya, agar percobaan ulang tidak melompati soal
 * berikutnya ataupun menghitung skor dua kali. Rekor terbaik tetap utuh.
 */
export function batalkanBenar(state) {
  if (!state || state.selesai) return state;
  return {
    ...state,
    skor: Math.max(0, (state.skor ?? 0) - 1),
    indeks: Math.max(0, (state.indeks ?? 0) - 1),
  };
}

/**
 * Catat jawaban salah: kesalahan tidak dikoreksi, game over.
 * Mengembalikan state baru (tidak mutasi).
 */
export function catatSalah(state) {
  if (state.selesai) return state;
  const terbaik = (state.skor ?? 0) > (state.terbaik ?? 0)
    ? tulisKesalahanBest(state.skor)
    : Math.max(state.terbaik ?? 0, bacaKesalahanBest());
  return { ...state, selesai: true, terbaik };
}

/**
 * Mulai ulang Kesalahan: reset skor, simpan terbaik, muat ulang daftar.
 * Mengembalikan state baru (tidak mutasi).
 */
export function resetKesalahan(state) {
  const terbaik = tulisKesalahanBest(Math.max(state.terbaik ?? 0, state.skor ?? 0));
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
