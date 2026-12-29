/**
 * Pembaca riwayat main untuk layar "File".
 *
 * Sumber datanya tabel `games` (Dexie, DB `open-chess`) — tempat Main Catur dan
 * Play Bots menyimpan permainan selesai. Layar Database (report analisa) tidak
 * dipakai sama sekali di sini; kolom `konteks` pada tiap baris yang menentukan
 * berkas mana yang menampilkan permainan itu.
 */
import { db } from "../koleksi/db.ts";
import { BERKAS_RIWAYAT, BERKAS_VARIAN, berkasDariPartai } from "./kelompok.js";
import { ambilPgnVarian, bacaBerkasVarian, bacaPartaiVarian } from "./varian.js";

/** `source` permainan lokal; unduhan akun memakai sumber lain. */
const SUMBER_LOKAL = ["bot", "local"];

function barisHidup(baris) {
  return Boolean(baris) && !baris.deleted && Boolean(berkasDariPartai(baris));
}

/** Semua permainan lokal, terbaru lebih dulu. */
async function bacaPermainanLokal() {
  const daftar = await db.games.where("source").anyOf(SUMBER_LOKAL).toArray();
  return daftar
    .filter(barisHidup)
    .sort((a, b) => (b.date || 0) - (a.date || 0));
}

/** Ringkas satu baris menjadi butir daftar partai di panel kanan. */
function keButir(baris) {
  return {
    id: baris.id,
    berkasId: berkasDariPartai(baris),
    putih: baris.white || "",
    hitam: baris.black || "",
    hasil: baris.result || "*",
    waktu: baris.date || 0,
    timeControl: baris.timeControl || "",
    pembukaan: baris.opening || "",
    konteks: baris.konteks || "",
    sumber: baris.source || "",
  };
}

/** Berkas + jumlah partai untuk satu berkas permainan lokal. */
function keBerkas(berkas, milik) {
  return {
    id: berkas.id,
    nama: berkas.nama,
    kategori: berkas.kategori,
    // Kelompok tab: satu berkas milik tepat satu fitur, jadi tab tidak pernah
    // mencampur Main Catur / Play Bots / Variants.
    fitur: berkas.fitur,
    jumlahPartai: milik.length,
    waktuTerakhir: milik.length ? (milik[0].date || 0) : 0,
    ...(berkas.bacaSaja ? { bacaSaja: true } : {}),
  };
}

/**
 * Berkas yang benar-benar punya riwayat. Berkas tanpa partai tidak ditampilkan
 * (daftar kiri hanya berisi berkas yang ada isinya), termasuk "Variants" yang
 * dibaca dari koleksi varian dan hanya muncul bila ada partainya.
 */
export async function daftarBerkasRiwayat() {
  const semua = await bacaPermainanLokal();
  const varian = await bacaBerkasVarian();
  return BERKAS_RIWAYAT
    .map((berkas) => {
      if (berkas.id === BERKAS_VARIAN.id) return varian;
      return keBerkas(berkas, semua.filter((baris) => berkasDariPartai(baris) === berkas.id));
    })
    .filter((berkas) => berkas && berkas.jumlahPartai > 0);
}

/** Daftar partai (ringkas) milik satu berkas, terbaru lebih dulu. */
export async function daftarPartaiBerkas(berkasId, { limit = 50, offset = 0 } = {}) {
  if (berkasId === BERKAS_VARIAN.id) {
    const semua = await bacaPartaiVarian();
    const potong = limit > 0 ? semua.slice(offset, offset + limit) : semua.slice(offset);
    return { total: semua.length, partai: potong };
  }
  const milik = (await bacaPermainanLokal()).filter((baris) => berkasDariPartai(baris) === berkasId);
  const potong = limit > 0 ? milik.slice(offset, offset + limit) : milik.slice(offset);
  return { total: milik.length, partai: potong.map(keButir) };
}

/** Teks PGN satu partai untuk papan + notasi; `null` bila baris tidak ada. */
export async function ambilPgnPartai(id) {
  if (!id) return null;
  const baris = await db.games.get(id);
  if (barisHidup(baris)) return { id: baris.id, pgn: baris.pgn || "", butir: keButir(baris) };
  const varian = await ambilPgnVarian(id);
  return varian ? { id: varian.butir.id, pgn: varian.pgn || "", butir: varian.butir } : null;
}
