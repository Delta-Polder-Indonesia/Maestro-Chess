/**
 * Konstanta tampilan layar "File".
 *
 * Datanya sendiri sudah nyata (riwayat main lewat `src/modul/berkas/*`) — yang
 * tersisa di sini hanya label tetap yang bukan isi basis data. Kalau nanti
 * kategori berkas bisa dibuat pengguna, daftar ini pindah ke penyimpanan file.
 */

/** Pill filter kategori pada kepala panel kiri. */
export const KATEGORI_BERKAS = Object.freeze([
  Object.freeze({ kunci: "partai" }),
  Object.freeze({ kunci: "repertoar" }),
  Object.freeze({ kunci: "turnamen" }),
  Object.freeze({ kunci: "tekaTeki" }),
  Object.freeze({ kunci: "lainnya" }),
]);
