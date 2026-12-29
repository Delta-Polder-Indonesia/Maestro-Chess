/**
 * Permainan varian untuk layar "File".
 *
 * Varian tidak ditulis ke tabel `games`: barisnya hidup di koleksi
 * `variants:local` di basis data report. Karena itu layar File membacanya
 * sebagai berkas **baca-saja** — tidak dipindah, tidak dihapus — sementara
 * koleksinya sendiri tidak lagi muncul di layar Database (report analisa khusus
 * Chess.com/Lichess.org/impor). Kegagalan pembacaan berarti "belum ada varian":
 * layar File tidak boleh ikut gagal hanya karena basis data report tertutup.
 */
import { BERKAS_VARIAN } from "./kelompok.js";
import {
  ambilPartaiVarian,
  daftarPartaiVarianNative,
  imporPartaiVarianLama,
  pratinjauMigrasiVarian,
  statusMigrasiVarian,
} from "../koleksi/repository/partaiVarian.js";

/**
 * Nama varian yang bisa dibaca orang.
 *
 * Dulu fungsi ini diduplikasi di tiga komponen layar Database. Karena varian
 * bukan report analisa, namanya sekarang dipakai layar File saja.
 */
export function namaVarian(variant, t) {
  const id = typeof variant === "string" ? variant : variant?.id;
  if (!id) return "";
  const kunci = `variants.v.${id}.name`;
  const nama = t(kunci);
  return nama && nama !== kunci ? nama : (variant?.name || variant?.engine || id);
}

/** Status migrasi partai varian lama; `null` bila basis data tidak terbaca. */
export async function bacaStatusMigrasi() {
  try {
    return await statusMigrasiVarian();
  } catch {
    return null;
  }
}

/** Daftar partai varian lama + apakah bisa/Perlu disalin; `[]` bila gagal dibaca. */
export async function bacaPratinjauMigrasi() {
  try {
    const hasil = await pratinjauMigrasiVarian();
    return Array.isArray(hasil) ? hasil : [];
  } catch {
    return [];
  }
}

/** Salin pilihan partai varian lama ke penyimpanan layar File. */
export async function imporPartaiVarianLamaDariLama({ ids } = {}) {
  const hasil = await imporPartaiVarianLama({ ids });
  return hasil;
}

/** Baris varian (bentuk GameRow) → butir daftar partai layar File. */
export function butirVarian(row) {
  return {
    id: row.id,
    berkasId: BERKAS_VARIAN.id,
    putih: row.white || "",
    hitam: row.black || "",
    hasil: row.result || "*",
    waktu: row.date || 0,
    timeControl: row.timeControl || "",
    pembukaan: "",
    konteks: "variants",
    sumber: row.source || "local",
    varian: typeof row.variant === "string" ? row.variant : (row.variant?.id ?? ""),
    mulaiDari: row.startFen || "",
    bacaSaja: true,
  };
}

/** Semua baris varian, terbaru lebih dulu; `[]` bila variannya tidak terbaca. */
async function bacaBarisVarian() {
  try {
    const baris = await daftarPartaiVarianNative();
    if (!Array.isArray(baris)) return [];
    return baris
      .filter((row) => row && row.id && row.pgn)
      .sort((a, b) => (b.date || 0) - (a.date || 0));
  } catch {
    return [];
  }
}

/** Partai varian sebagai butir daftar (tanpa teks PGN, agar ringan). */
export async function bacaPartaiVarian() {
  return (await bacaBarisVarian()).map(butirVarian);
}

/** Berkas "Variants" hanya bila memang ada partainya. */
export async function bacaBerkasVarian() {
  const partai = await bacaPartaiVarian();
  if (!partai.length) return null;
  return {
    id: BERKAS_VARIAN.id,
    nama: BERKAS_VARIAN.nama,
    kategori: BERKAS_VARIAN.kategori,
    fitur: BERKAS_VARIAN.fitur,
    jumlahPartai: partai.length,
    waktuTerakhir: partai[0].waktu,
    bacaSaja: true,
  };
}

/** Teks PGN satu partai varian; `null` bila id bukan milik varian. */
export async function ambilPgnVarian(id) {
  if (!id) return null;
  const baris = (await bacaBarisVarian()).find((row) => row.id === id);
  if (!baris) return null;
  try {
    const penuh = await ambilPartaiVarian(id);
    const pgn = penuh?.pgn || baris.pgn || "";
    return { butir: butirVarian({ ...baris, ...(pgn === baris.pgn ? {} : { pgn }) }), pgn };
  } catch {
    return { butir: butirVarian(baris), pgn: baris.pgn || "" };
  }
}
