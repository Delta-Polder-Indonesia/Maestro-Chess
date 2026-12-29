import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import { indexedDB, IDBKeyRange } from "fake-indexeddb";
import { storageMemori } from "./bantuStorage.mjs";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

/*
 * Uji integrasi: berkas "Variants" pada layar File dibaca dari penyimpanan
 * aslinya — koleksi `variants:local` di basis data report — lewat repository
 * sungguhan (fake-indexeddb), bukan tiruan. Yang dijaga:
 *   - varian muncul sebagai berkas baca-saja berikut partainya,
 *   - PGN-nya bisa diambil untuk papan + notasi,
 *   - papan tidak menggambar posisi yang salah bila langkah varian tidak bisa
 *     dihitung,
 *   - permainan unduhan akun (Chess.com) tidak ikut jadi berkas File.
 */
globalThis.indexedDB = indexedDB;
globalThis.IDBKeyRange = IDBKeyRange;
globalThis.localStorage = storageMemori();
globalThis.window = { indexedDB, IDBKeyRange, setTimeout, clearTimeout };

const repo = await import("../src/modul/koleksi/repository/index.js");

const T = 1700000000000;
const PAPAN = "rnbqk/ppppp/5/PPPPP/RNBQK";
const FEN_VARIAN = `${PAPAN} w - - 0 1`;
const PGN_VARIAN = `[Event "Variants"]\n[Site "Open Chess"]\n[White "You"]\n[Black "Bot"]\n[Result "*"]\n[Variant "gardner"]\n[FEN "${FEN_VARIAN}"]\n\n1. a3 *\n`;

async function isiPenyimpanan() {
  await repo.simpanPartaiVarian({
    id: "variant:g1",
    source: "local",
    variant: "gardner",
    startFen: FEN_VARIAN,
    moves: ["a2a3"],
    sans: ["a3"],
    pgn: PGN_VARIAN,
    white: "You",
    black: "Bot",
    result: "*",
    date: T - 1000,
    updatedAt: T,
  });
  await repo.simpanBanyakPartai([{
    platform: "chessCom",
    username: "ana",
    id: "laporan-1",
    source: "chesscom",
    koleksiId: "chesscom:ana",
    pgn: '[Event "Live Chess"]\n[White "ana"]\n[Black "valira"]\n[Result "1-0"]\n\n1. e4 c5 2. Nf3 1-0\n',
    timestamp: T,
  }]);
}

const require = createRequire(import.meta.url);
const muat = buatPemuatJsx({}, { dexie: require("dexie") });
const riwayat = muat("src/modul/berkas/riwayatMain.js");
const kelompok = muat("src/modul/berkas/kelompok.js");
const papan = muat("src/modul/berkas/posisiPapan.js");

test("berkas Varian terbaca dari koleksinya: terdaftar, ber-PGN, dan partai tercantum", async () => {
  await isiPenyimpanan();

  const daftar = await riwayat.daftarBerkasRiwayat();
  const varian = daftar.find((item) => item.id === kelompok.BERKAS_VARIAN.id);
  assert.ok(varian, "File menampilkan berkas Variants");
  assert.equal(varian.jumlahPartai, 1);
  assert.equal(varian.bacaSaja, true, "berkas varian dibaca, tidak dipindah");

  const partai = await riwayat.daftarPartaiBerkas(kelompok.BERKAS_VARIAN.id, { limit: 50, offset: 0 });
  assert.equal(partai.total, 1);
  assert.deepEqual(
    partai.partai.map((butir) => [butir.id, butir.putih, butir.hitam, butir.hasil, butir.varian]),
    [["variant:g1", "You", "Bot", "*", "gardner"]],
  );

  const isi = await riwayat.ambilPgnPartai("variant:g1");
  assert.ok(isi, "PGN varian bisa diambil lewat riwayatMain");
  assert.equal(isi.pgn, PGN_VARIAN);
  assert.equal(isi.butir.berkasId, kelompok.BERKAS_VARIAN.id);
});

test("papan varian tidak menggambar posisi yang salah: FEN awal dipakai, langkah berhenti", () => {
  const hasil = papan.riwayatDariPgn(PGN_VARIAN);
  assert.deepEqual(hasil.san, [], "chess.js tidak menghitung langkah varian");
  assert.equal(hasil.galat, "varian");
  const grid = papan.fenKeGrid(hasil.fen[0]);
  assert.equal(grid.length, 8, "papan File selalu 8 baris");
  assert.deepEqual(grid.map((baris) => baris.length), Array(8).fill(8));
  assert.deepEqual(grid.flat().filter(Boolean), [..."rnbqkppppp" + "PPPPPRNBQK"],
    "bidak Gardner digambar pada barisnya sendiri, bukan diganti posisi awal catur");
  assert.deepEqual(grid.slice(0, 3), Array.from({ length: 3 }, () => Array(8).fill(null)));
});

test("permainan unduhan akun bukan berkas File, dan koleksi Varian tidak dihapus pemindahan", async () => {
  await isiPenyimpanan();
  const daftar = await riwayat.daftarBerkasRiwayat();
  assert.deepEqual(daftar.map((item) => item.id), [kelompok.BERKAS_VARIAN.id],
    "hanya varian yang tampil; chesscom:ana report, bukan riwayat main");
  assert.equal(await riwayat.ambilPgnPartai("laporan-1"), null);

  const sebelum = (await repo.ambilSemuaKoleksi()).map((koleksi) => koleksi.id).sort();
  assert.ok(sebelum.includes("variants:local"), "koleksi varian ada untuk dijaga");

  const pindah = muat("src/modul/berkas/pindahkanLama.js");
  const hasil = await pindah.pindahkanRiwayatLama({ penanda: storageMemori() });
  assert.equal(hasil.dipindahkan, 0, "tidak ada yang dipindah");
  assert.deepEqual((await repo.ambilSemuaKoleksi()).map((koleksi) => koleksi.id).sort(), sebelum,
    "koleksi report dan koleksi Varian tetap utuh (tidak ada yang dihapus)");
});
