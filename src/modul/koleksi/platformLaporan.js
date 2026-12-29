/**
 * Aturan platform koleksi — MURNI (tanpa IndexedDB, tanpa React).
 *
 * Layar Database adalah report analisa: yang boleh dibaca layar itu hanyalah
 * koleksi akun Chess.com/Lichess.org dan impor PGN, persis seperti acuannya
 * (ChessClub `src/halaman/Analisa/database/`). Fitur lain yang pernah menitip
 * permainan ke basis data yang sama — riwayat main ("Main Catur" / "Play Bots")
 * dan permainan "Variants" — bukan laporan, dan pemilik tampilannya layar File.
 *
 * Aturan ini hidup di lapisan penyimpanan supaya kontraknya dijaga sumber
 * datanya, bukan oleh tiap layar: fasad `database.js` hanya pernah menyerahkan
 * koleksi report (lihat `repository/koleksi.js`).
 */

/** Platform koleksi report analisa (akun unduhan + impor PGN). */
export const PLATFORM_LAPORAN = Object.freeze(["chesscom", "lichessorg", "lichess", "chesscom:unduh", "impor"]);

/**
 * Platform koleksi yang merupakan penyimpanan fitur lain. Daftar hitam, bukan
 * daftar putih: koleksi akun report apa pun (ejaan lama maupun baru) tetap
 * lewat, sementara penyimpanan tambahan tersaring meski namanya bervariasi.
 */
export const PLATFORM_BUKAN_LAPORAN = Object.freeze(["main catur", "play bots", "variants"]);

function norme(platform) {
  return String(platform ?? "").trim().toLowerCase();
}

/** Koleksi report analisa? */
export function adalahKoleksiLaporan(koleksi) {
  return !PLATFORM_BUKAN_LAPORAN.includes(norme(koleksi?.platform));
}

/** Koleksi milik penyimpanan fitur lain (riwayat main lama / varian). */
export function adalahKoleksiPenyimpananLain(koleksi) {
  return !adalahKoleksiLaporan(koleksi);
}
