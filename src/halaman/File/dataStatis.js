/**
 * Konten statis layar "File".
 *
 * Seluruh nilai di bawah ini salinan mock desain (panel kiri: manajer berkas,
 * panel kanan: detail repertoar + papan/notasi). Sengaja TANPA state,
 * penyimpanan, fetching, atau navigasi nyata: kontrak perilaku akan dijelaskan
 * setelah desain disetujui, sehingga tidak ada logika setengah jadi yang harus
 * dibuang/diperbaiki nanti. Kalau sebuah kontrol butuh data dinamis, tambahkannya
 * lewat props dari layar, bukan dari modul ini.
 */

/** Pill filter kategori pada panel kiri (kunci diterjemahkan di komponen). */
export const KATEGORI_BERKAS = Object.freeze([
  Object.freeze({ kunci: "partai" }),
  Object.freeze({ kunci: "repertoar" }),
  Object.freeze({ kunci: "turnamen" }),
  Object.freeze({ kunci: "tekaTeki" }),
  Object.freeze({ kunci: "lainnya" }),
]);

/** Isi daftar berkas. `terpilih` hanya penanda visual sesuai mock. */
export const BERKAS = Object.freeze([
  Object.freeze({ id: "berkas-a", nama: "a", terpilih: false }),
  Object.freeze({ id: "berkas-nanda", nama: "nanda", terpilih: true }),
]);

/** Detail repertoar pada panel kanan. */
export const REPERTO_AKTIF = Object.freeze({
  judul: "nanda",
  lencana: "repertoar",
  jumlahPartai: 1,
  partai: Object.freeze([Object.freeze({ indeks: 1, nama: "nanda" })]),
});

/** Notasi statis: baris = satu nomor langkah, `ply` = SAN putih lalu hitam. */
export const NOTASI = Object.freeze([
  Object.freeze({ nomor: 1, ply: Object.freeze(["e4", "e5"]) }),
]);

/**
 * Papan statis pada posisi awal. Baris dibaca dari rank 8 ke rank 1 dan
 * memakai huruf FEN (kapital = putih, kecil = hitam) supaya bisa langsung
 * diberikan ke `urlBidak()` tanpa pemetaan tambahan.
 */
export const POSISI_AWAL = Object.freeze([
  Object.freeze(["r", "n", "b", "q", "k", "b", "n", "r"]),
  Object.freeze(["p", "p", "p", "p", "p", "p", "p", "p"]),
  Object.freeze([null, null, null, null, null, null, null, null]),
  Object.freeze([null, null, null, null, null, null, null, null]),
  Object.freeze([null, null, null, null, null, null, null, null]),
  Object.freeze([null, null, null, null, null, null, null, null]),
  Object.freeze(["P", "P", "P", "P", "P", "P", "P", "P"]),
  Object.freeze(["R", "N", "B", "Q", "K", "B", "N", "R"]),
]);
