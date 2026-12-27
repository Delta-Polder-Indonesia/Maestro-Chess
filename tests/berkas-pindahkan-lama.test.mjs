import assert from "node:assert/strict";
import { test } from "node:test";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

/*
 * `pindahkanRiwayatLama()` mengembalikan riwayat Main Catur / Play Bots yang
 * dulu ditulis ganda ke basis data "report analisa" ke penyimpanan file (tabel
 * `games`), lalu menghapus salinannya dari layar Database. Yang diuji di sini:
 * tidak ada riwayat yang hilang, salinan tidak diduplikasi, dan pemindahan
 * berjalan sekali (penanda di penyimpanan lokal).
 */
const PGN = "[Event \"Play Bots\"]\n\n1. e4 e5 2. Nf3 *";

function fakeDb(barisGames = [], { gagalPut = false } = {}) {
  const panggilan = { put: [], where: 0 };
  return {
    panggilan,
    db: {
      games: {
        where() {
          panggilan.where += 1;
          return { anyOf: () => ({ toArray: async () => barisGames }) };
        },
        get: async (id) => barisGames.find((b) => b.id === id) ?? null,
      },
    },
    put: async (tabel, baris) => {
      if (tabel !== "games") throw new Error("tabel lain tidak boleh ditulis");
      if (gagalPut) throw new Error("kuota penuh");
      panggilan.put.push(baris);
      barisGames.push({ ...baris, updatedAt: 1 });
      return baris;
    },
  };
}

function fakeBasisData({ koleksi, partai, galatBaca = false }) {
  const panggilan = { hapusPartai: [], hapusKoleksi: [], daftar: [] };
  return {
    panggilan,
    ambilSemuaKoleksi: async () => {
      if (galatBaca) throw new Error("IndexedDB tertutup");
      return koleksi;
    },
    ambilDaftarPartai: async (opsi) => {
      panggilan.daftar.push(opsi);
      return { partai: partai[opsi.koleksiId] ?? [], total: (partai[opsi.koleksiId] ?? []).length };
    },
    hapusPartai: async (id) => { panggilan.hapusPartai.push(id); return true; },
    hapusKoleksi: async (id) => { panggilan.hapusKoleksi.push(id); return true; },
  };
}

function penanda(initial = {}) {
  const isi = new Map(Object.entries(initial));
  return {
    getItem: (kunci) => (isi.has(kunci) ? isi.get(kunci) : null),
    setItem: (kunci, nilai) => isi.set(kunci, nilai),
    removeItem: (kunci) => isi.delete(kunci),
    snapshot: () => Object.fromEntries(isi),
  };
}

function lingkungan({ barisGames, koleksi, partai, galatBaca, penanda: store, paksa, gagalPut }) {
  const games = fakeDb(barisGames, { gagalPut: Boolean(gagalPut) });
  const basis = fakeBasisData({ koleksi, partai, galatBaca });
  const muat = buatPemuatJsx({
    "src/modul/koleksi/db.ts": { db: games.db, put: games.put },
    "src/modul/koleksi/repository/index.js": basis,
  });
  const modul = muat("src/modul/berkas/pindahkanLama.js");
  return { modul, games, basis, hasil: () => modul.pindahkanRiwayatLama({ penanda: store, paksa }) };
}

const KOLEKSI_LAMA = [
  { id: "play bots:", platform: "Play Bots", username: "", label: "Play Bots" },
  { id: "main catur:", platform: "Main Catur", username: "", label: "Main Catur" },
];

const PARTAI_LAMA = {
  "play bots:": [
    { id: "pb-1", pgn: PGN, whiteName: "You", blackName: "Pikis", result: "white", timestamp: 1_700_000_000_000, plyCount: 3, timeClass: "local" },
  ],
  "main catur:": [
    { id: "mc-1", pgn: "[Event \"Player Match\"]\n\n1. d4 d5 *", whiteName: "Ann", blackName: "Bo", result: "draw", timestamp: 1_700_000_100_000, plyCount: 2 },
  ],
};

test("partai yang belum ada di riwayat main dipindahkan lalu salinannya dihapus", async () => {
  const scene = lingkungan({
    barisGames: [],
    koleksi: KOLEKSI_LAMA,
    partai: PARTAI_LAMA,
    penanda: penanda(),
  });
  const hasil = await scene.hasil();

  assert.equal(hasil.dipindahkan, 2, "kedua partai belum pernah tersimpan di games");
  assert.equal(hasil.diduplikasi, 0);
  assert.equal(hasil.gagal, 0);
  assert.deepEqual(scene.games.panggilan.put.map((b) => b.konteks), ["play-bots", "main-catur"]);
  const [bots, main] = scene.games.panggilan.put;
  assert.equal(bots.source, "bot");
  assert.equal(main.source, "local");
  assert.equal(bots.externalId, "pb-1", "id lama disimpan agar bisa ditelusuri");
  assert.equal(bots.id, "berkas-lama:pb-1");
  assert.equal(bots.result, "1-0", "hasil koleksi dipetakan ke hasil PGN");
  assert.equal(main.date, 1_700_000_100_000);
  assert.deepEqual(scene.basis.panggilan.hapusPartai, ["pb-1", "mc-1"]);
  assert.deepEqual(scene.basis.panggilan.hapusKoleksi, ["play bots:", "main catur:"]);
  assert.equal(scene.basis.panggilan.daftar.every((opsi) => opsi.sertakanPgn === true), true);
});

test("salinan yang sudah ada di riwayat main tidak ditulis ulang", async () => {
  const sudah = {
    id: "g-1", source: "bot", white: "You", black: "Pikis", result: "1-0", pgn: PGN, date: 1_700_000_000_000,
  };
  const scene = lingkungan({
    barisGames: [sudah],
    koleksi: KOLEKSI_LAMA,
    partai: PARTAI_LAMA,
    penanda: penanda(),
  });
  const hasil = await scene.hasil();

  assert.equal(hasil.diduplikasi, 1, "partai Play Bots sudah ada");
  assert.equal(hasil.dipindahkan, 1, "partai Main Catur tetap dipindahkan");
  assert.deepEqual(scene.games.panggilan.put.map((b) => b.externalId), ["mc-1"]);
  assert.deepEqual(scene.basis.panggilan.hapusPartai, ["pb-1", "mc-1"], "salinan lama dihapus keduanya");
});

test("partai yang gagal ditulis tidak dihapus dari basis data", async () => {
  const scene = lingkungan({
    barisGames: [],
    koleksi: [KOLEKSI_LAMA[0]],
    partai: { "play bots:": PARTAI_LAMA["play bots:"] },
    penanda: penanda(),
    gagalPut: true,
  });
  const hasil = await scene.hasil();

  assert.equal(hasil.gagal, 1);
  assert.deepEqual(scene.basis.panggilan.hapusPartai, [], "riwayat tidak boleh hilang karena pembersihan");
  assert.deepEqual(scene.basis.panggilan.hapusKoleksi, [], "koleksi dengan sisa tidak dihapus");
  assert.deepEqual(scene.games.panggilan.put, []);
});

test("penanda membuat pemindahan berjalan sekali; tanpa penanda ia bekerja", async () => {
  const scene = lingkungan({
    barisGames: [],
    koleksi: KOLEKSI_LAMA,
    partai: PARTAI_LAMA,
    penanda: penanda({ "maestro-chess:berkas:pindah-riwayat:v1": "selesai" }),
  });
  const hasil = await scene.hasil();
  assert.equal(hasil.dilewati, true);
  assert.equal(scene.basis.panggilan.daftar.length, 0, "tidak memindai ulang basis data");
  assert.deepEqual(scene.basis.panggilan.hapusKoleksi, [], "penanda berarti tidak ada yang dihapus");

  const segar = lingkungan({ barisGames: [], koleksi: KOLEKSI_LAMA, partai: PARTAI_LAMA, penanda: penanda() });
  const jalan = await segar.hasil();
  assert.equal(jalan.dilewati, false);
  assert.equal(jalan.dipindahkan, 2);

  const dipaksa = await lingkungan({
    barisGames: [],
    koleksi: KOLEKSI_LAMA,
    partai: PARTAI_LAMA,
    penanda: penanda({ "maestro-chess:berkas:pindah-riwayat:v1": "selesai" }),
  }).modul.pindahkanRiwayatLama({ penanda: penanda({ "maestro-chess:berkas:pindah-riwayat:v1": "selesai" }), paksa: true });
  assert.equal(dipaksa.dilewati, false, "opsi paksa dipakai pemulihan/manual");
});

test("penanda hanya ditulis bila seluruh pemindahan bersih", async () => {
  const store = penanda();
  const scene = lingkungan({ barisGames: [], koleksi: KOLEKSI_LAMA, partai: PARTAI_LAMA, penanda: store });
  await scene.hasil();
  assert.equal(store.getItem("maestro-chess:berkas:pindah-riwayat:v1"), "selesai");

  const kotor = penanda();
  const gagal = lingkungan({ barisGames: [], koleksi: [KOLEKSI_LAMA[0]], partai: { "play bots:": PARTAI_LAMA["play bots:"] }, penanda: kotor, gagalPut: true });
  await gagal.hasil();
  assert.equal(kotor.getItem("maestro-chess:berkas:pindah-riwayat:v1"), null);
});

test("koleksi report analisa (Chess.com/Lichess/impor) tidak disentuh", async () => {
  const store = penanda();
  const scene = lingkungan({
    barisGames: [],
    koleksi: [
      { id: "chesscom:bob", platform: "chessCom", username: "bob" },
      { id: "lichessorg:abi", platform: "lichessOrg", username: "abi" },
      { id: "impor:impor", platform: "impor", username: "impor" },
    ],
    partai: {},
    penanda: store,
  });
  const hasil = await scene.hasil();
  assert.equal(hasil.dipindahkan, 0);
  assert.deepEqual(scene.basis.panggilan.hapusKoleksi, []);
  assert.deepEqual(scene.basis.panggilan.hapusPartai, []);
  assert.equal(store.getItem("maestro-chess:berkas:pindah-riwayat:v1"), "selesai", "tidak ada sasaran = selesai");
});

test("basis data yang tidak bisa dibaca dilewati tanpa merusak apa pun", async () => {
  const store = penanda();
  const scene = lingkungan({ barisGames: [], koleksi: [], partai: {}, penanda: store, galatBaca: true });
  const hasil = await scene.hasil();
  assert.equal(hasil.dilewati, true);
  assert.equal(hasil.galat, "baca-koleksi");
  assert.equal(store.getItem("maestro-chess:berkas:pindah-riwayat:v1"), null);
});

test("koleksi Varian tidak dipindah maupun dihapus (hanya platform permainan lokal)", async () => {
  const scene = lingkungan({
    barisGames: [],
    koleksi: [
      { id: "variants:local", platform: "variants", username: "local" },
      { id: "main catur:", platform: "Main Catur", username: "" },
    ],
    partai: {
      "variants:local": [{ id: "variant:open-chess:g1", koleksiId: "variants:local", platform: "variants", whiteName: "You", blackName: "Bot", result: "unknown", timestamp: 1_700_000_000_000, pgn: "[Variant \"Gardner\"]\n\n1. Kb4 *" }],
      "main catur:": [{ id: "lama-1", koleksiId: "main catur:", platform: "Main Catur", whiteName: "Ann", blackName: "Bo", result: "draw", timestamp: 1_700_000_000_000, pgn: "1. d4 *" }],
    },
  });
  const hasil = await scene.hasil();
  assert.equal(hasil.dipindahkan, 1, "hanya partai Main Catur yang pindah");
  assert.deepEqual(scene.basis.panggilan.hapusKoleksi, ["main catur:"], "koleksi Varian tetap ada");
  assert.deepEqual(scene.basis.panggilan.hapusPartai, ["lama-1"]);
  assert.deepEqual(scene.games.panggilan.put.map((baris) => baris.konteks), ["main-catur"]);
});
