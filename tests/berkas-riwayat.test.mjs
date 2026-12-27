import assert from "node:assert/strict";
import { test } from "node:test";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

/*
 * Kelompok.js dan posisiPapan.js adalah dasar layar File: penanda berkas untuk
 * setiap permainan lokal (kolom `konteks` di tabel games) dan penerjemah
 * FEN/PGN menjadi grid papan + notasi. Tidak ada IndexedDB di sini.
 */
const muat = buatPemuatJsx();

const kelompok = muat("src/modul/berkas/kelompok.js");
const papan = muat("src/modul/berkas/posisiPapan.js");

const { berkasDariPartai, adalahKoleksiPermainanLama, adalahKoleksiLaporan, BERKAS_MAIN, BERKAS_BOTS, PLATFORM_BERKAS_LAMA } = kelompok;
const { fenKeGrid, riwayatDariPgn, barisNotasi, posisiAwal } = papan;

test("konteks menentukan berkas; tanpa konteks sumber lama yang jadi dasar", () => {
  assert.equal(berkasDariPartai({ konteks: "main-catur", source: "bot" }), BERKAS_MAIN.id);
  assert.equal(berkasDariPartai({ konteks: "play-bots", source: "local" }), BERKAS_BOTS.id);
  // Baris lama (sebelum kolom konteks ada) dikelompokkan dari `source`.
  assert.equal(berkasDariPartai({ source: "local" }), BERKAS_MAIN.id);
  assert.equal(berkasDariPartai({ source: "bot" }), BERKAS_BOTS.id);
  // Unduhan akun bukan riwayat main.
  assert.equal(berkasDariPartai({ source: "chesscom" }), null);
  // Varian lama punya berkasnya sendiri — jangan dihitung sebagai Main Catur.
  assert.equal(berkasDariPartai({ source: "local", variant: "gardner" }), null);
  assert.equal(berkasDariPartai({ konteks: "main-catur", variant: "gardner" }), null);
  assert.equal(berkasDariPartai({ source: "lichess" }), null);
  assert.equal(berkasDariPartai(null), null);
});

test("koleksi permainan lama dikenali agar tidak muncul di layar Database", () => {
  assert.deepEqual([...PLATFORM_BERKAS_LAMA], ["main catur", "play bots", "variants"]);
  assert.ok(adalahKoleksiPermainanLama({ platform: "Main Catur" }));
  assert.ok(adalahKoleksiPermainanLama({ platform: "play bots " }));
  assert.ok(adalahKoleksiPermainanLama({ platform: "variants" }), "varian bukan report analisa");
  assert.ok(!adalahKoleksiPermainanLama({ platform: "chessCom" }));
  assert.ok(!adalahKoleksiPermainanLama({ platform: "lichessOrg" }));
  assert.ok(!adalahKoleksiPermainanLama({ platform: "impor" }));
  assert.ok(adalahKoleksiLaporan({ platform: "chessCom" }));
  assert.ok(!adalahKoleksiLaporan({ platform: "Play Bots" }));
});

test("fenKeGrid menyusun ulang rank 8 ke 1 dan membaca angka sebagai petak kosong", () => {
  const grid = fenKeGrid("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");
  assert.equal(grid.length, 8);
  assert.deepEqual(grid.map((baris) => baris.length), Array(8).fill(8));
  assert.equal(grid[0][0], "r");
  assert.equal(grid[0][3], "q");
  assert.equal(grid[1][4], "p");
  assert.equal(grid[2][0], null);
  assert.equal(grid[6][0], "P");
  assert.equal(grid[7][4], "K");
  // Bagian header FEN diabaikan; FEN pendek tidak menghasilkan grid miring.
  assert.deepEqual(fenKeGrid("bukan-fen"), posisiAwal());
  assert.equal(fenKeGrid("8/8/8/4P3/8/8/8/8").flat().filter(Boolean).length, 1);
});

test("riwayatDariPgn memberi SAN dan FEN per ply; PGN rusak jatuh ke posisi awal", () => {
  const hasil = riwayatDariPgn("[Event \"?\"]\n\n1. e4 e5 2. Nf3 *");
  assert.deepEqual(hasil.san, ["e4", "e5", "Nf3"]);
  assert.equal(hasil.fen.length, hasil.san.length + 1, "satu FEN per posisi, termasuk awal");
  assert.equal(hasil.galat, null);
  assert.equal(hasil.fen[0], "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");
  assert.match(hasil.fen[1], /4P3\/8\/PPPP1PPP/);

  const kosong = riwayatDariPgn("");
  assert.deepEqual(kosong.san, []);
  assert.equal(kosong.galat, "kosong");
  assert.deepEqual(kosong.fen, [posisiAwal()]);

  const rusak = riwayatDariPgn("1. e4 e5 2. Qh7xg9 *");
  assert.deepEqual(rusak.san, []);
  assert.equal(rusak.galat, "baca");
});

test("barisNotasi bernomor seperti notasi standar (putih lalu hitam)", () => {
  const baris = barisNotasi(["e4", "e5", "Nf3", "Nc6", "Bb5"]);
  assert.deepEqual(baris.map((b) => b.nomor), [1, 2, 3]);
  assert.deepEqual(baris.map((b) => b.ply.map((p) => `${p.ply}:${p.san}`)), [
    ["1:e4", "2:e5"],
    ["3:Nf3", "4:Nc6"],
    ["5:Bb5"],
  ]);
  assert.ok(baris.every((b) => Object.isFrozen(b.ply)));
});

/* ------------------------------------------------------------------ varian */

function muatVarian({ daftar, ambil, galat = false } = {}) {
  const muat = buatPemuatJsx({
    "src/modul/koleksi/repository/partaiVarian.js": {
      daftarPartaiVarianNative: async () => {
        if (galat) throw new Error("basis data report tertutup");
        return daftar();
      },
      ambilPartaiVarian: async (id) => {
        if (ambil) return ambil(id);
        throw new Error("tidak diuji");
      },
    },
  });
  return muat("src/modul/berkas/varian.js");
}

const BARIS_VARIAN = [
  { id: "variant:open-chess:abc", pgn: "[FEN \"8/8/8/8/8/8/8/K6k w - - 0 1\"]\n\n1. Kb4 *", white: "You", black: "Pikis", result: "1-0", date: 1_700_000_000_000, source: "local", variant: "gardner", startFen: "8/8/8/8/8/8/8/K6k w - - 0 1", timeControl: "3+2" },
  { id: "variant:open-chess:def", pgn: "[FEN \"8/8/8/8/8/8/8/K6k w - - 0 1\"]\n\n1. Kc3 *", white: "You", black: "Capablanca", result: "0-1", date: 1_699_900_000_000, source: "bot", variant: { id: "threecheck" } },
  { id: "variant:open-chess:kosong", pgn: "", white: "You", black: "", result: "*", date: 1_700_000_500_000 },
];

test("baris varian menjadi butir berkas Variants (baca-saja, id + startFen utuh)", () => {
  const varian = muatVarian({ daftar: () => BARIS_VARIAN });
  const butir = varian.butirVarian(BARIS_VARIAN[0]);
  assert.equal(butir.id, "variant:open-chess:abc");
  assert.equal(butir.berkasId, "berkas:variants");
  assert.equal(butir.konteks, "variants");
  assert.equal(butir.bacaSaja, true, "varian tidak dipindah/dihapus lewat layar File");
  assert.equal(butir.varian, "gardner");
  assert.equal(butir.mulaiDari, "8/8/8/8/8/8/8/K6k w - - 0 1");
  assert.equal(butir.hasil, "1-0");
  assert.equal(butir.putih, "You");
  assert.equal(butir.pgn, undefined, "daftar tidak membawa teks PGN");
  assert.equal(varian.butirVarian(BARIS_VARIAN[1]).varian, "threecheck", "varian objek dipetakan id-nya");
});

test("berkas varian terurut terbaru, tanpa baris kosong, dan hilang saat basis data tidak terbaca", async () => {
  const varian = muatVarian({ daftar: () => BARIS_VARIAN });
  const partai = await varian.bacaPartaiVarian();
  assert.deepEqual(partai.map((item) => item.id), ["variant:open-chess:abc", "variant:open-chess:def"]);
  const berkas = await varian.bacaBerkasVarian();
  assert.equal(berkas.id, "berkas:variants");
  assert.equal(berkas.nama, "Variants");
  assert.equal(berkas.jumlahPartai, 2);
  assert.equal(berkas.waktuTerakhir, 1_700_000_000_000);

  const kosong = muatVarian({ daftar: () => [] });
  assert.equal(await kosong.bacaBerkasVarian(), null, "tanpa partai varian tidak ada berkas");

  const rusak = muatVarian({ daftar: () => [], galat: true });
  assert.deepEqual(await rusak.bacaPartaiVarian(), [], "kegagalan baca varian tidak dilempar ke layar");
  assert.equal(await rusak.bacaBerkasVarian(), null);
});

test("PGN varian diambil dari baris penuh, dengan fallback ke baris daftar", async () => {
  const varian = muatVarian({
    daftar: () => BARIS_VARIAN,
    ambil: async (id) => (id === "variant:open-chess:abc" ? { pgn: "1. Kb4 #" } : null),
  });
  const penuh = await varian.ambilPgnVarian("variant:open-chess:abc");
  assert.equal(penuh.pgn, "1. Kb4 #");
  assert.equal(penuh.butir.berkasId, "berkas:variants");

  const cadangan = await varian.ambilPgnVarian("variant:open-chess:def");
  assert.equal(cadangan.pgn, BARIS_VARIAN[1].pgn, "baris yang gagal dibaca ulang tetap punya PGN daftar");
  assert.equal(await varian.ambilPgnVarian("tidak-ada"), null);
  assert.equal(await varian.ambilPgnVarian(""), null);
});

test("riwayat varian punya berkas di kelompok dan tetap bukan report Database", () => {
  assert.equal(kelompok.BERKAS_VARIAN.id, "berkas:variants");
  assert.equal(kelompok.adalahKoleksiPermainanLama({ platform: "variants" }), true);
  assert.equal(kelompok.adalahKoleksiLaporan({ platform: "variants" }), false);
});

/* ------------------------------------------------ riwayatMain (penyimpanan) */

function muatRiwayat({ games = [], varian = [] } = {}) {
  const panggilan = { get: [] };
  const muat = buatPemuatJsx({
    "src/modul/koleksi/db.ts": {
      db: {
        games: {
          where: () => ({ anyOf: () => ({ toArray: async () => games }) }),
          get: async (id) => {
            panggilan.get.push(id);
            return games.find((baris) => baris.id === id) ?? null;
          },
        },
      },
    },
    "src/modul/koleksi/repository/partaiVarian.js": {
      daftarPartaiVarianNative: async () => varian,
      ambilPartaiVarian: async () => null,
    },
  });
  return { modul: muat("src/modul/berkas/riwayatMain.js"), panggilan };
}

test("daftar berkas File: Main Catur + Play Bots dari tabel games, Varian dari koleksi varian", async () => {
  const { modul } = muatRiwayat({
    games: [
      { id: "g1", source: "local", konteks: "main-catur", white: "Ann", black: "Bo", result: "1/2-1/2", date: 1_700_000_100_000, pgn: "1. d4 *" },
      { id: "g2", source: "bot", konteks: "play-bots", white: "You", black: "Pikis", result: "1-0", date: 1_700_000_000_000, pgn: "1. e4 *" },
      { id: "g3", source: "chesscom", white: "You", black: "Opp", result: "*", date: 1_700_000_200_000, pgn: "1. Nf3 *" },
      { id: "g4", source: "bot", konteks: "play-bots", deleted: true, date: 1_700_000_300_000 },
    ],
    varian: BARIS_VARIAN,
  });
  const daftar = await modul.daftarBerkasRiwayat();
  assert.deepEqual(daftar.map((item) => [item.id, item.jumlahPartai, Boolean(item.bacaSaja)]), [
    ["berkas:main-catur", 1, false],
    ["berkas:play-bots", 1, false],
    ["berkas:variants", 2, true],
  ], "unduhan akun (source chesscom) dan baris terhapus tidak masuk berkas File");

  const partai = await modul.daftarPartaiBerkas("berkas:variants", { limit: 50, offset: 0 });
  assert.equal(partai.total, 2);
  assert.deepEqual(partai.partai.map((item) => item.id), ["variant:open-chess:abc", "variant:open-chess:def"]);

  const pgn = await modul.ambilPgnPartai("variant:open-chess:abc");
  assert.equal(pgn.butir.berkasId, "berkas:variants");
  assert.match(pgn.pgn, /1\. Kb4/);

  const lokal = await modul.ambilPgnPartai("g1");
  assert.equal(lokal.pgn, "1. d4 *");
  assert.equal(lokal.butir.berkasId, "berkas:main-catur");
  assert.equal(await modul.ambilPgnPartai("g3"), null, "permainan unduhan akun bukan berkas File");
  assert.equal(await modul.ambilPgnPartai("g4"), null, "baris terhapus tidak dibaca");
});

test("satu berkas riwayat = satu fitur, dan tiap fitur punya nama tab sendiri", () => {
  const { FITUR_BERKAS, BERKAS_RIWAYAT, BERKAS_VARIAN, kunciJudulFitur } = kelompok;

  const fiturBerkas = BERKAS_RIWAYAT.map((berkas) => berkas.fitur);
  assert.equal(new Set(fiturBerkas).size, BERKAS_RIWAYAT.length, "tidak ada dua berkas berbagi satu tab fitur");
  assert.deepEqual(fiturBerkas, ["main", "playBots", "variants"]);
  assert.deepEqual(FITUR_BERKAS.map((item) => item.fitur), fiturBerkas, "tab = berkas, bukan daftar lain");

  for (const { fitur, kunciJudul } of FITUR_BERKAS) {
    assert.match(kunciJudul, /^analisa\.papan\.kartu\.[a-zA-Z]+\.judul$/, `${fitur} pakai nama fitur asli`);
    assert.equal(kunciJudulFitur(fitur), kunciJudul);
  }
  assert.equal(kunciJudulFitur("repertoar"), null, "fitur tanpa berkas riwayat tidak punya tab");
  assert.equal(kunciJudulFitur(undefined), null);

  // Berkas Varian tetap baca-saja dan tetap satu fitur.
  assert.equal(BERKAS_VARIAN.bacaSaja, true);
  assert.equal(BERKAS_VARIAN.fitur, "variants");
});
