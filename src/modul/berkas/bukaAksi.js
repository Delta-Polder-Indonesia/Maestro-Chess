/**
 * Aksi "Buka" pada layar File — kontrak yang DIPUTUSKAN, diturunkan dari cara
 * kerja Files en-croissant (commit 2da2fc5; audit `probe-tmp/audit-en-croissant-
 * files.md`), bukan dari terkaan:
 *
 *  1. Partai selesai atau partai berjalan? SEMUA boleh dibuka. Upstream tidak
 *     menyaring sama sekali: `FileCard.tsx:42` memanggil
 *     `readGames(selected.path, page, page)` untuk baris apa pun yang dipilih,
 *     dan hasil `*` tetap ditampilkan. Bedanya cuma di label: layar File
 *     menandai partai belum selesai dengan hasil `*` di barisnya.
 *  2. Autosave? TIDAK. Pratinjau berkas adalah papan view-only (upstream
 *     merender `MoveControls` dengan `readOnly`, `FileCard.tsx` -> papan tanpa
 *     tombol tulis), dan tab hasil pun tidak pernah menulis balik ke berkas
 *     asalnya: di upstream yang menulis berkas adalah aksi eksplisit
 *     "tambah partai" pada papan (`BoardAnalysis.tsx:103-124`), bukan
 *     perpindahan langkah. Jadi tidak ada perubahan diam-diam di penyimpanan.
 *  3. Cakupan varian? Berkas disimpan utuh (semua `(...)` tetap di dalam PGN),
 *     tab tujuan menerima PGN penuh seperti upstream mengirim
 *     `{ gameNumber, pgn: selectedGame }` (`FileCard.tsx:49-53`), sedangkan
 *     PRATINJAU di kartu berkas hanya menampilkan jalur utama + keterangan
 *     "ada variasi" — sama seperti `GamePreview` upstream yang membaca satu
 *     partai, bukan seluruh langkah.
 *
 * Layar tujuan yang terverifikasi ada di repo dan menerima PGN:
 *   - `papanAnalisis` -> `AnalisaWorkspace.bukaPapanAnalisis(pgn)`
 *     (`src/halaman/Analisa/komponen/areaKerja.jsx:608-618`): tab BARU,
 *     PGN dititip per-tab lewat `pgnTabDatabaseRef` lalu dibaca sebagai
 *     `pgnAwal` saat layar itu dirender (baris 848). Ini padanan langsung dari
 *     tab `type: "analysis"` + `gameOrigin { kind: "file" }` upstream
 *     (`utils/files.ts:34-111`).
 *
 * Yang sengaja TIDAK dipakai sebagai tujuan, dan alasannya dicatat (bukan
 * ditebak):
 *   - "Play Bots" / "Main Catur": keduanya layar permainan aktif yang butuh
 *     lawan + jam + laporan permainan (`src/modul/sesi/papan.js`,
 *     `useLaporanBermain.js`), bukan pembaca PGN. Tidak ada satu pun jalur di
 *     repo yang menerima blok PGN sebagai masukan, jadi membuka berkas ke sana
 *     akan menampilkan layar kosong. Kartu berkas File tidak berpura-pura.
 *   - "Latihan Repertoar": butuh `laporanId` sebuah game tersimpan di
 *     `db.games`. Isi berkas pohon adalah blok PGN mentah, dan menyalinnya ke
 *     `db.games` berarti memasukkan berkas File ke koleksi layar Database —
 *     justru hal yang diminta dihindari. Karena itu berkas bertipe repertoar
 *     dibuka di papan analisis dengan keterangan yang jujur.
 *   Upstream memetakan repertoar langsung ke mode latihan
 *   (`opening.ts`: `store.set(tabFamily(id), "practice")`) karena deck-nya
 *   membaca berkas PGN mentah; Maestro membaca deck dari `db.repertoire`, jadi
 *   pemetaan itu baru sah setelah ada jembatan repertoar — ditandai, tidak
 *   dipakai diam-diam.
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
 * Apakah satu blok PGN layak dikirim ke layar tujuan (aturan #1 dan #3).
 * Semua partai boleh dibuka — selesai maupun berjalan — asalkan ada sesuatu
 * untuk dirender. Blok kosong berarti berkasnya belum berisi: dikatakan apa
 * adanya, bukan dibuka jadi papan kosong.
 */
export function bolehDibuka(pgn) {
  return typeof pgn === "string" && pgn.trim().length > 0;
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
 * Kunci kamus untuk keterangan "tujuan ini belum dipetakan".  Statis (bukan
 * dirakit dari `alasan`) supaya tes paritas kamus id/en bisa membuktikan kunci
 * yang dipakai benar-benar ada di kedua bahasa.
 */
export function kunciBelumTerverifikasi(alasan) {
  const cocok = Object.values(BELUM_TERVERIFIKASI).find(
    (item) => item.alasan === alasan,
  );
  return cocok ? cocok.kunci : "";
}
