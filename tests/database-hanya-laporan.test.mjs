import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { indexedDB, IDBKeyRange } from "fake-indexeddb";
import { storageMemori } from "./bantuStorage.mjs";

/*
 * Kontrak kekal layar Database: ia HANYA report analisa — koleksi akun
 * Chess.com/Lichess.org dan impor PGN, seperti acuannya (ChessClub
 * `src/halaman/Analisa/database/`). Semua penyimpanan/fitur tambahan yang pernah
 * saya campurkan ke sana (riwayat main "Main Catur"/"Play Bots" dan permainan
 * "Variants") milik layar File.
 *
 * Dua lapis dijaga:
 *   1) sumber: tidak ada satu pun berkas layar Database yang mengenal varian,
 *      dan orangtuanya tidak lagi menyodorkan callback peninjauan varian;
 *   2) data: fasad `database.js` hanya pernah menyerahkan koleksi report,
 *      sehingga layar tidak punya jalan untuk menampilkan yang lain.
 */
const baca = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

const berkasDatabase = [
  "../src/halaman/Database/Database.jsx",
  "../src/halaman/Database/komponen/tabelPartai.jsx",
  "../src/halaman/Database/komponen/tabelRingkasan.jsx",
  "../src/halaman/Database/komponen/toolbarTabel.jsx",
  "../src/halaman/Database/komponen/formatDatabase.js",
  "../src/halaman/Database/komponen/panelTabelData.jsx",
  "../src/halaman/Database/komponen/panelRingkasanDatabase.jsx",
  "../src/halaman/Database/komponen/kolomKoleksi.jsx",
  "../src/halaman/Database/komponen/dialogDatabase.jsx",
];

test("layar Database tidak mengenal varian sama sekali", () => {
  for (const path of berkasDatabase) {
    const isi = baca(path);
    const baris = isi.split("\n")
      .map((teks, indeks) => ({ teks, indeks: indeks + 1 }))
      .filter(({ teks }) => /variant|varian|Variants/i.test(teks));
    assert.deepEqual(baris, [], `${path} harus bebas dari fitur varian`);
  }
});

test("Database tidak impor modul layar File, dan orangtuanya tidak kirim callback varian", () => {
  const sumber = baca("../src/halaman/Database/Database.jsx");
  assert.ok(!/modul\/berkas\//.test(sumber), "kontrak dijaga lapisan data, bukan di layar File");
  assert.ok(!/onTinjauVarian/.test(sumber), "peninjauan varian bukan bagian report");

  const area = baca("../src/halaman/Analisa/komponen/areaKerja.jsx");
  const mula = area.indexOf("<LayarDatabase");
  assert.ok(mula > -1, "blok Database ditemukan");
  const blok = area.slice(mula, area.indexOf("/>", mula));
  assert.ok(!/onTinjauVarian/.test(blok), "orangtua tidak menyodorkan peninjauan varian ke Database");
});

test("fasad Database menyerahkan hanya koleksi report (dan tetap 18 nama ekspor)", async () => {
  const fasad = await import("../src/modul/koleksi/database.js");
  const repo = await import("../src/modul/koleksi/repository/index.js");
  const lama = await import("../src/halaman/Analisa/basisData.js");

  assert.equal(Object.keys(fasad).length, 18, "fasad tidak boleh bertambah");
  assert.deepEqual(Object.keys(lama), Object.keys(fasad));
  assert.equal(fasad.ambilSemuaKoleksi, repo.ambilSemuaKoleksiLaporan,
    "nama lama dipeta ke bacaan report-only");
  assert.notEqual(fasad.ambilSemuaKoleksi, repo.ambilSemuaKoleksi,
    "daftar mentah tidak boleh bocor ke layar report");
});

test("koleksi penyimpanan fitur lain tersaring dari report, daftar mentah tetap utuh", async () => {
  globalThis.indexedDB = indexedDB;
  globalThis.IDBKeyRange = IDBKeyRange;
  globalThis.localStorage = storageMemori();
  globalThis.window = { indexedDB, IDBKeyRange, setTimeout, clearTimeout };

  const { bukaDBMutasi, STORE_KOLEKSI, STORE_PARTAI } = await import("../src/modul/koleksi/repository/migrasi.js");
  const { db, siap } = await bukaDBMutasi();
  assert.ok(db && siap, "basis data report terbuka untuk penulisan");
  await new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_KOLEKSI, STORE_PARTAI], "readwrite");
    const simpan = (store, row) => new Promise((done) => { const r = store.put(row); r.onsuccess = () => done(); });
    void Promise.all([
      simpan(tx.objectStore(STORE_KOLEKSI), { id: "chesscom:ana", platform: "chessCom", username: "ana", label: "ana Chess.com", terakhirDisinkronkan: 1_700_000_000_000 }),
      simpan(tx.objectStore(STORE_KOLEKSI), { id: "main catur:", platform: "Main Catur", username: "", label: "Main Catur", terakhirDisinkronkan: 1_700_000_100_000 }),
      simpan(tx.objectStore(STORE_KOLEKSI), { id: "variants:local", platform: "variants", username: "local", label: "Variants", terakhirDisinkronkan: 1_700_000_200_000 }),
      simpan(tx.objectStore(STORE_PARTAI), { id: "p-laporan", koleksiId: "chesscom:ana", platform: "chessCom", username: "ana", source: "chesscom", timestamp: 1_700_000_000_000, pgn: "1. e4 *", whiteName: "ana", blackName: "bo", result: "white" }),
      simpan(tx.objectStore(STORE_PARTAI), { id: "p-main", koleksiId: "main catur:", platform: "Main Catur", username: "", source: "local", timestamp: 1_700_000_100_000, pgn: "1. d4 *", whiteName: "Ann", blackName: "Bo", result: "draw" }),
      simpan(tx.objectStore(STORE_PARTAI), { id: "p-varian", koleksiId: "variants:local", platform: "variants", username: "local", source: "local", timestamp: 1_700_000_200_000, pgn: "1. a3 *", whiteName: "You", blackName: "Bot", result: "*", variant: "gardner", variantMoves: ["a2a3"] }),
    ]).then(() => { tx.oncomplete = () => resolve(); tx.onerror = () => reject(tx.error); tx.onabort = () => reject(tx.error); });
  });

  const fasad = await import("../src/modul/koleksi/database.js");
  const repo = await import("../src/modul/koleksi/repository/index.js");

  const laporan = (await fasad.ambilSemuaKoleksi()).map((koleksi) => koleksi.id);
  assert.deepEqual(laporan, ["chesscom:ana"], "hanya koleksi report yang dilihat layar Database");
  assert.deepEqual(laporan.filter((id) => /main catur|variants/i.test(id)), []);

  const mentah = (await repo.ambilSemuaKoleksi()).map((koleksi) => koleksi.id).sort();
  assert.deepEqual(mentah, ["chesscom:ana", "main catur:", "variants:local"],
    "daftar mentah tetap lengkap — layar File butuh koleksi itu untuk merapikan riwayat");

  const statistik = await fasad.hitungStatistikBasisData();
  assert.equal(statistik.totalPartai, 1, "statistik whole-database hanya menghitung partai report");

  const ringkas = await repo.hitungStatistikKoleksiRingan("chesscom:ana");
  assert.equal(ringkas.jumlah, 1);
});

test("kamus Database tidak lagi menyebut fitur asing", async () => {
  const larangan = /varian|variant|main catur|play bots/i;
  for (const bahasa of ["id", "en"]) {
    const { analisa } = await import(`../src/lib/terjemahan/${bahasa}/analisa.js`);
    const tembus = [];
    const jalan = (objek, nama) => {
      for (const [k, v] of Object.entries(objek)) {
        const kunci = `${nama}.${k}`;
        if (v && typeof v === "object") jalan(v, kunci);
        else if (larangan.test(k) || larangan.test(String(v))) tembus.push(kunci);
      }
    };
    jalan(analisa.basisData, "analisa.basisData");
    assert.deepEqual(tembus, [], `kamus ${bahasa} masih memuat ${tembus.join(", ")}`);
  }
});
