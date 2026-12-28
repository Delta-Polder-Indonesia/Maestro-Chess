/**
 * Aksi "Buka" pada layar File.
 *
 * Kontrak Maestro: sebuah partai tidak dibuka dengan menebak-nebak layar, ia
 * dikirim ke salah satu tab tujuan yang sudah nyata ada di ruang kerja. Yang
 * TERVERIFIKASI (dibaca dari source, branch ini):
 *
 *   - `papanAnalisis`  → `AnalisaWorkspace.bukaPapanAnalisis(pgn)`
 *                        (`src/halaman/Analisa/komponen/areaKerja.jsx:608-614`)
 *                        tab baru + `tampilan: "papanAnalisis"`; papan analisis
 *                        membaca PGN dari tab itu sendiri
 *                        (`src/halaman/PapanAnalisis/usePartaiAnalisis.js:19-42`).
 *   - `bermain`        → `TAMPILAN_BERMAIN.LATIHAN_REPERTOAR`
 *                        (`src/modul/sesi/tabKerja.js:10-15`), dibuka dengan
 *                        `laporanId` sebuah GAME tersimpan
 *                        (`useLaporanBermain.js:421` — "buka partai dari tab").
 *   - `varian`         → layar Varian (`TAMPILAN_ANALISA.VARIAN`) yang membaca
 *                        PGN dari tab lewat `bacaPgnTab`
 *                        (`src/halaman/Varian/Varian.jsx:57,347,445`).
 *
 * Yang BELUM TERVERIFIKASI dan sengaja tidak dipanggil diam-diam:
 *   - "Play Bots" dan "Main Catur" sebagai tujuan buka partai dari berkas.
 *     Keduanya ada di `TAMPILAN_ANALISA` (`PLAY_BOTS`, `MAIN_CATUR`) tetapi tidak
 *     ada satu pun entri di repo yang menerima PGN partai sebagai masukan, jadi
 *     memetakan berkas ke sana akan membuka layar tanpa isi. Untuk saat ini
 *     keduanya dikembalikan ke `papanAnalisis` dan alasannya ikut ditandai
 *     (`alasan`), dipakai tooltip/audit, bukan tebakan.
 *   - Repertoar: `LATIHAN_REPERTOAR` menuntut `laporanId` milik game yang
 *     tersimpan di `db.games`. Berkas pohon tidak punya game itu (isinya blok
 *     PGN mentah), jadi latihan repertoar baru bisa jadi tujuan setelah
 *     impor menuliskan partainya — sampai di situ, tujuannya `papanAnalisis`.
 *
 * Tiga aturan yang harus dikonfirmasi pemilik produk sebelum pemetaan itu
 * diubah (dicatat juga di laporan audit):
 *   1. Buka partai = hanya partai SELESAI (Result 1-0 / 0-1 / 1/2-1/2) atau boleh
 *      juga partai berjalan (`*`)?
 *   2. Buka dari berkas menyalakan AUTOSAVE di layar tujuan, atau tetap baca
 *      saja (view-only seperti Files en-croissant)?
 *   3. Untuk layar Varian, seberapa jauh CAKUPAN VARIAN yang dibawa: seluruh
 *      variasi PGN, atau hanya jalur utama?
 */
import { tokenHasilPgn } from "../../lib/pgnRingan.js";

/** Layar tujuan sah di ruang kerja tab Maestro. */
export const TUJUAN = Object.freeze({
  ANALISIS: "papanAnalisis",
  BERMAIN: "bermain",
  VARIAN: "varian",
});

/** Layar yang ada di Maestro tapi belum menerima PGN dari berkas. */
export const BELUM_TERVERIFIKASI = Object.freeze({
  PLAY_BOTS: {
    alasan: "playBots",
    kunci: "analisa.file.ruasBukaBelumPlayBots",
  },
  MAIN_CATUR: {
    alasan: "mainCatur",
    kunci: "analisa.file.ruasBukaBelumMainCatur",
  },
  LATIHAN_REPERTOAR: {
    alasan: "repertoar",
    kunci: "analisa.file.ruasBukaBelumRepertoar",
  },
});

/** Partai selesai menurut tag Result (pertanyaan #1 masih terbuka). */
export function partaiSelesai(pgn) {
  return /^(1-0|0-1|1\/2-1\/2|½-½)$/.test(
    String(tokenHasilPgn(pgn) || "").trim(),
  );
}

/**
 * Pilih layar tujuan untuk satu berkas. `tipe` = metadata sidecar.
 * @returns {{ tujuan: string, belumTerverifikasi: string|null }}
 */
export function tujuanBuka(tipe) {
  if (tipe === "repertoar")
    return {
      tujuan: TUJUAN.ANALISIS,
      belumTerverifikasi: BELUM_TERVERIFIKASI.LATIHAN_REPERTOAR.alasan,
    };
  return { tujuan: TUJUAN.ANALISIS, belumTerverifikasi: null };
}

/**
 * Kunci kamus untuk keterangan "tujuan ini belum dikonfirmasi". Statis (bukan
 * dirakit dari `alasan`) supaya tes paritas kamus id/en bisa membuktikan kunci
 * yang dipakai benar-benar ada di kedua bahasa.
 */
export function kunciBelumTerverifikasi(alasan) {
  const cocok = Object.values(BELUM_TERVERIFIKASI).find(
    (item) => item.alasan === alasan,
  );
  return cocok ? cocok.kunci : "";
}
