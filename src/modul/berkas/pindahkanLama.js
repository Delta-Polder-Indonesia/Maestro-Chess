/**
 * Pemindahan sekali: riwayat Main Catur / Play Bots yang dulu ditulis ke basis
 * data "report analisa" dikembalikan ke penyimpanan file.
 *
 * Latar: `0cd704a` (Main Catur) dan `a13c888` (Play Bots) menyimpan tiap partai
 * selesai DUA kali — ke tabel `games` (Dexie, riwayat main) dan ke koleksi layar
 * Database. Acuan layar Database (ChessClub, `src/halaman/Analisa/database/`)
 * hanya mengenal koleksi akun Chess.com/Lichess.org dan impor PGN, jadi koleksi
 * "Main Catur" / "Play Bots" adalah campuran yang tidak seharusnya ada di sana.
 *
 * Langkah (idempoten, ditandai di penyimpanan lokal):
 *   1. cari koleksi permainan lama di basis data report,
 *   2. tiap partai: kalau sudah ada di tabel `games` (sidik jari pemain, hasil,
 *      dan urutan langkah sama) cukup hapus salinannya; kalau belum, tulis dulu
 *      ke `games` dengan `konteks` berkas, baru hapus,
 *   3. hapus koleksi lama supaya layar Database kembali khusus report analisa.
 *
 * Partai yang gagal ditulis ke `games` TIDAK dihapus — riwayat tidak boleh
 * hilang karena pembersihan.
 */
import { db, put } from "../koleksi/db.ts";
/*
 * Fasad `database.js` (kontrak layar Database) sengaja hanya menyerahkan
 * koleksi report. Pemindahan riwayat justru butuh koleksi penyimpanan lain,
 * jadi dibaca dari barrel repository.
 */
import { ambilDaftarPartai, ambilSemuaKoleksi, hapusKoleksi, hapusPartai } from "../koleksi/repository/index.js";
import { riwayatDariPgn } from "./posisiPapan.js";

/** Penanda "sudah dijalankan", supaya tiap buka layar tidak memindai basis data. */
const KUNCI_PILIH = "maestro-chess:berkas:pindah-riwayat:v1";

/** Hasil koleksi ('white' | 'black' | 'draw' | ...) → hasil GameRow. */
const HASIL_PGN = Object.freeze({ white: "1-0", black: "0-1", draw: "1/2-1/2" });

const norme = (nilai) => String(nilai || "").trim().toLowerCase();

/** Platform koleksi lama -> (sumber, konteks) baris `games` yang baru. */
const PETA_PLATFORM = Object.freeze({
  "main catur": { sumber: "local", konteks: "main-catur" },
  "play bots": { sumber: "bot", konteks: "play-bots" },
});

/**
 * Sidik jari satu partai. Teks PGN tidak bisa dipakai apa adanya (yang satu
 * ditulis tangan, yang lain dicetak chess.js), jadi pemain + hasil + urutan SAN
 * yang dibandingkan; jumlah langkah ikut sebagai pengaman bila PGN tidak terbaca.
 */
export function sidikJariPartai({ putih, hitam, hasil, san, plyCount }) {
  const langkah = Array.isArray(san) ? san.join(" ") : "";
  return [norme(putih), norme(hitam), hasil || "*", langkah, langkah ? "" : Number(plyCount) || 0].join("|");
}

/** Sidik jari baris Dexie (`games`). */
function sidikBarisDexie(baris) {
  const { san } = riwayatDariPgn(baris.pgn || "");
  return sidikJariPartai({ putih: baris.white, hitam: baris.black, hasil: baris.result, san });
}

/** Sidik jari baris koleksi lama (layar Database). */
function sidikBarisLama(baris) {
  const { san } = riwayatDariPgn(baris.pgn || "");
  return sidikJariPartai({
    putih: baris.whiteName,
    hitam: baris.blackName,
    hasil: HASIL_PGN[baris.result] || "*",
    san,
    plyCount: baris.plyCount,
  });
}

/**
 * Kumpulan sidik jari permainan lokal yang sudah ada di `games`, dikelompokkan
 * per (pemain, hasil) supaya teks PGN tidak perlu diurai untuk seluruh basis.
 */
async function bacaPunyaSendiri() {
  const daftar = await db.games.where("source").anyOf(["bot", "local"]).toArray();
  const kelompok = new Map();
  for (const baris of daftar) {
    if (baris.deleted) continue;
    const kunci = [norme(baris.white), norme(baris.black), baris.result || "*"].join("|");
    if (!kelompok.has(kunci)) kelompok.set(kunci, new Set());
    kelompok.get(kunci).add(sidikBarisDexie(baris));
  }
  return kelompok;
}

/** Apakah partai lama ini sudah tersimpan sebagai riwayat main? */
function sudahAda(kelompok, barisLama) {
  const kunci = [norme(barisLama.whiteName), norme(barisLama.blackName), HASIL_PGN[barisLama.result] || "*"].join("|");
  const isi = kelompok.get(kunci);
  if (!isi) return false;
  return isi.has(sidikBarisLama(barisLama));
}

/** Baris koleksi lama → baris `games` bertanda berkas. */
function keBarisGames(barisLama, platform) {
  const peta = PETA_PLATFORM[norme(platform)];
  return {
    id: `berkas-lama:${barisLama.id}`,
    source: peta.sumber,
    konteks: peta.konteks,
    pgn: barisLama.pgn || "",
    white: barisLama.whiteName || "",
    black: barisLama.blackName || "",
    whiteElo: barisLama.whiteElo || undefined,
    blackElo: barisLama.blackElo || undefined,
    result: HASIL_PGN[barisLama.result] || "*",
    timeControl: barisLama.timeClass && barisLama.timeClass !== "unknown" ? barisLama.timeClass : undefined,
    date: Number(barisLama.timestamp) || Date.now(),
    externalId: barisLama.id,
  };
}

/** Nama platform lama yang memang milik permainan lokal; selain itu `null`. */
function platformDikenal(platform) {
  const nama = norme(platform);
  return PETA_PLATFORM[nama] ? nama : null;
}

/**
 * Jalankan pemindahan. `opsi.penanda` boleh dipakai untuk menyuntik storage
 * (testing); tanpa itu memakai localStorage peramban.
 */
export async function pindahkanRiwayatLama(opsi = {}) {
  const penanda = opsi.penanda ?? (typeof localStorage !== "undefined" ? localStorage : undefined);
  const hasil = { diperiksa: 0, dipindahkan: 0, diduplikasi: 0, gagal: 0, koleksi: [] };

  if (opsi.paksa !== true && penanda?.getItem?.(KUNCI_PILIH) === "selesai") return { ...hasil, dilewati: true };

  let semua = [];
  try {
    semua = await ambilSemuaKoleksi();
  } catch {
    return { ...hasil, dilewati: true, galat: "baca-koleksi" };
  }
  /*
   * Hanya koleksi yang platformnya memang tempat permainan lokal dulu ditulis
   * ("Main Catur" / "Play Bots"). Koleksi lain — akun Chess.com/Lichess, impor,
   * dan "Variants" (yang punya penyimpanan sendiri) — tidak boleh disentuh,
   * bahkan kalau layar File ikut menampilkannya.
   */
  const sasaran = (opsi.koleksi ?? semua).filter((koleksi) => platformDikenal(koleksi.platform) !== null);
  if (!sasaran.length) {
    penanda?.setItem?.(KUNCI_PILIH, "selesai");
    return { ...hasil, dilewati: false };
  }

  const kelompok = await bacaPunyaSendiri();

  for (const koleksi of sasaran) {
    const platform = platformDikenal(koleksi.platform);
    const laporan = { id: koleksi.id, platform: koleksi.platform, jumlah: 0, dipindahkan: 0, diduplikasi: 0, gagal: 0 };
    if (platform) {
      let daftar = [];
      try {
        const bacaan = await ambilDaftarPartai({ koleksiId: koleksi.id, limit: 0, sertakanPgn: true });
        daftar = bacaan?.partai || [];
      } catch {
        daftar = [];
        laporan.gagal += 1;
      }
      laporan.jumlah = daftar.length;
      for (const barisLama of daftar) {
        hasil.diperiksa += 1;
        if (sudahAda(kelompok, barisLama)) {
          hasil.diduplikasi += 1;
          laporan.diduplikasi += 1;
        } else {
          try {
            await put("games", keBarisGames(barisLama, platform));
            // Baris baru ikut dihitung agar koleksi berikutnya tidak menulis ulang.
            const kunci = [norme(barisLama.whiteName), norme(barisLama.blackName), HASIL_PGN[barisLama.result] || "*"].join("|");
            if (!kelompok.has(kunci)) kelompok.set(kunci, new Set());
            kelompok.get(kunci).add(sidikBarisLama(barisLama));
            hasil.dipindahkan += 1;
            laporan.dipindahkan += 1;
          } catch {
            hasil.gagal += 1;
            laporan.gagal += 1;
            continue;
          }
        }
        try {
          const terhapus = await hapusPartai(barisLama.id);
          if (!terhapus) {
            hasil.gagal += 1;
            laporan.gagal += 1;
          }
        } catch {
          hasil.gagal += 1;
          laporan.gagal += 1;
        }
      }
    }
    // Koleksi hanya dihapus bila tidak ada partai yang tertinggal di dalamnya.
    if (laporan.gagal === 0) {
      try {
        await hapusKoleksi(koleksi.id);
      } catch {
        laporan.gagal += 1;
        hasil.gagal += 1;
      }
    }
    hasil.koleksi.push(laporan);
  }

  if (hasil.gagal === 0) penanda?.setItem?.(KUNCI_PILIH, "selesai");
  return { ...hasil, dilewati: false };
}

export { KUNCI_PILIH };
