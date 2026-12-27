import { PLATFORM_BUKAN_LAPORAN } from "../koleksi/platformLaporan.js";

/**
 * Aturan kelompok layar "File" — MURNI, tanpa IndexedDB supaya bisa diuji
 * langsung dan dipakai baik oleh pembaca riwayat maupun oleh layar Database.
 *
 * Latar: layar Database adalah milik fitur "report analisa" (diadopsi dari
 * ChessClub, `src/halaman/Analisa/database/`). Di sana yang boleh muncul hanya
 * koleksi akun Chess.com/Lichess.org dan impor PGN. Permainan lokal
 * (Main Catur, Play Bots) pernah dituliskan sebagai koleksi di basis data itu,
 * sehingga riwayat main mencampur layar report. Penyimpanan permainan lokal kini
 * hidup di file: tabel `games` (Dexie, DB `open-chess`) yang dibaca layar File.
 */

/** Berkas bawaan yang disajikan layar File, urut seperti di daftar kiri. */
export const BERKAS_MAIN = Object.freeze({
  id: "berkas:main-catur",
  nama: "Main Catur",
  kategori: "partai",
  konteks: "main-catur",
});

export const BERKAS_BOTS = Object.freeze({
  id: "berkas:play-bots",
  nama: "Play Bots",
  kategori: "partai",
  konteks: "play-bots",
});

/**
 * Permainan varian disimpan sebagai koleksi `variants:local` di basis data
 * report. Layar File menampilkannya sebagai berkas baca-saja; layar Database
 * tidak lagi menampilkan koleksinya (ia bukan report Chess.com/Lichess).
 */
export const BERKAS_VARIAN = Object.freeze({
  id: "berkas:variants",
  nama: "Variants",
  kategori: "partai",
  konteks: "variants",
  bacaSaja: true,
});

export const BERKAS_RIWAYAT = Object.freeze([BERKAS_MAIN, BERKAS_BOTS, BERKAS_VARIAN]);

/** Nilai `konteks` yang ditulis MainCatur.jsx / PlayBots.jsx ke baris permainan. */
export const KONTEKS_BERKAS = Object.freeze({
  "main-catur": BERKAS_MAIN.id,
  "play-bots": BERKAS_BOTS.id,
});

/**
 * Platform koleksi yang merupakan penyimpanan tambahan (bukan report analisa):
 * Main Catur / Play Bots yang dulu ditulis ke basis data, dan koleksi varian.
 * Dipakai untuk membersihkan layar Database dan untuk memastikan layar File
 * yang menampilkan riwayat ini.
 */
export const PLATFORM_BERKAS_LAMA = PLATFORM_BUKAN_LAPORAN;

/** `source` warisan: tanpa `konteks`, "local" = dua manusia (Main Catur). */
const BERKAS_KARENA_SOURCE = Object.freeze({ local: BERKAS_MAIN.id, bot: BERKAS_BOTS.id });

/** Id berkas tempat satu baris `games` ditampilkan; `null` bila bukan permainan lokal. */
export function berkasDariPartai(baris) {
  if (!baris) return null;
  // Baris varian bukan permainan utama meski `source`-nya "local": ia punya
  // berkasnya sendiri ("Variants", baca-saja) dan dipindah lewat migrasi
  // terpisah. Tanpa penjaga ini riwayat Varian lama menumpuk di Main Catur.
  if (baris.variant) return null;
  const dariKonteks = KONTEKS_BERKAS[baris.konteks];
  if (dariKonteks) return dariKonteks;
  return BERKAS_KARENA_SOURCE[baris.source] ?? null;
}

/** Koleksi yang memang bukan report analisa (warisan permainan lokal / varian). */
export {
  adalahKoleksiPenyimpananLain as adalahKoleksiPermainanLama,
  adalahKoleksiLaporan,
} from "../koleksi/platformLaporan.js";

/** Kunci penyimpanan-satu-kali untuk pemindahan riwayat lama. */
export const KUNCI_PINDAH = "maestro-chess:berkas:pindah-riwayat:v1";
