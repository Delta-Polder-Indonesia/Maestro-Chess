/**
 * Data statis layar "File".
 *
 * Mock desain menampilkan DUA KEADAAN panel kanan: kosong (belum ada berkas
 * terpilih) dan detail repertoar (saat sebuah berkas dipilih). Keduanya sudah
 * dirender di `File.jsx`. Yang masih statis: isi berkas, partai, notasi, dan
 * posisi papan — semuanya konstanta beku di modul ini, tanpa penyimpanan,
 * basis data, atau engine. Kontrak data nyata menyusul.
 */

const KOSONG = Object.freeze([null, null, null, null, null, null, null, null]);

/** Baris per rank dari atas (rank 8) ke bawah (rank 1), huruf FEN: kapital = putih. */
const PION_HITAM = Object.freeze(["p", "p", "p", "p", "p", "p", "p", "p"]);
const PION_PUTIH = Object.freeze(["P", "P", "P", "P", "P", "P", "P", "P"]);
const ANGKA_HITAM = Object.freeze(["r", "n", "b", "q", "k", "b", "n", "r"]);
const ANGKA_PUTIH = Object.freeze(["R", "N", "B", "Q", "K", "B", "N", "R"]);

/**
 * Tiga posisi pada mock: 0 = posisi awal, 1 = setelah 1. e4, 2 = setelah 1... e5.
 * Indeks array = `ply` yang dipakai tombol navigasi dan notasi.
 */
export const POSISI = Object.freeze([
  Object.freeze([
    ANGKA_HITAM, PION_HITAM, KOSONG, KOSONG, KOSONG, KOSONG, PION_PUTIH, ANGKA_PUTIH,
  ]),
  Object.freeze([
    ANGKA_HITAM,
    PION_HITAM,
    KOSONG,
    KOSONG,
    Object.freeze([null, null, null, null, "P", null, null, null]),
    KOSONG,
    Object.freeze(["P", "P", "P", "P", null, "P", "P", "P"]),
    ANGKA_PUTIH,
  ]),
  Object.freeze([
    ANGKA_HITAM,
    Object.freeze(["p", "p", "p", "p", null, "p", "p", "p"]),
    KOSONG,
    Object.freeze([null, null, null, null, "p", null, null, null]),
    Object.freeze([null, null, null, null, "P", null, null, null]),
    KOSONG,
    Object.freeze(["P", "P", "P", "P", null, "P", "P", "P"]),
    ANGKA_PUTIH,
  ]),
]);

/** Ply paling awal dan paling akhir dari `POSISI`. */
export const PLY_AWAL = 0;
export const PLY_AKHIR = POSISI.length - 1;

/** Notasi satu baris: `ply` menghubungkan SAN ke posisi di `POSISI`. */
export const NOTASI = Object.freeze([
  Object.freeze({
    nomor: 1,
    ply: Object.freeze([
      Object.freeze({ ply: 1, san: "e4" }),
      Object.freeze({ ply: 2, san: "e5" }),
    ]),
  }),
]);

/** Pill filter kategori. Mock hanya menyalakan satu pill pada satu waktu. */
export const KATEGORI_BERKAS = Object.freeze([
  Object.freeze({ kunci: "partai" }),
  Object.freeze({ kunci: "repertoar" }),
  Object.freeze({ kunci: "turnamen" }),
  Object.freeze({ kunci: "tekaTeki" }),
  Object.freeze({ kunci: "lainnya" }),
]);

/**
 * Daftar berkas. `kategori` disiapkan untuk filter, tetapi pill belum
 * memfilter apa pun (kontrak datanya belum ditentukan).
 */
export const BERKAS = Object.freeze([
  Object.freeze({ id: "a", nama: "a", kategori: "repertoar" }),
  Object.freeze({ id: "nanda", nama: "nanda", kategori: "repertoar" }),
]);

/**
 * Isi detail repertoar yang sama untuk semua berkas pada mock: lencana, dan
 * satu baris partai yang namanya mengikuti berkas terpilih.
 */
export const REPETO_STATIS = Object.freeze({
  lencana: "repertoar",
});

/** Jumlah baris partai yang digambar pada panel kanan (mengikuti mock). */
export const PARTAI_STATIS = Object.freeze([Object.freeze({ indeks: 1 })]);
