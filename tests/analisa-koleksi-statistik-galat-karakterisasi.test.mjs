import assert from "node:assert/strict";
import test from "node:test";
import { indexedDB, IDBDatabase, IDBIndex, IDBKeyRange, IDBObjectStore } from "fake-indexeddb";
import { storageMemori } from "./bantuStorage.mjs";

// Semua data dan kesalahan dalam tes ini bersifat sintetis.
globalThis.localStorage = storageMemori();
globalThis.window = { indexedDB };
globalThis.IDBKeyRange = IDBKeyRange;
const basis = await import("../src/halaman/Analisa/basisData.js");
const pgn = '[Event "Synthetic"]\n[White "Alice"]\n[Black "Bob"]\n\n1. e4 e5 *';
const game = (id) => ({ id, pgn, whiteName: "Alice", blackName: "Bob", timestamp: 1 });
const kosong = { jumlah: 0, pemain: 0, event: 0, ukuran: 0, putihMenang: 0, hitamMenang: 0, seri: 0 };

test("collection read failures reject while an empty database returns an array", async (t) => {
  assert.deepEqual(await basis.ambilSemuaKoleksi(), []);
  const hasilSimpan = await basis.simpanBanyakPartai([game("koleksi-baca-sintetis")], { platform: "chessCom", username: "KoleksiBaca" });
  assert.equal(hasilSimpan.tersimpan, 1);
  assert.equal((await basis.ambilSemuaKoleksi()).length, 1);
  const asli = IDBObjectStore.prototype.getAll;
  t.after(() => { IDBObjectStore.prototype.getAll = asli; });
  IDBObjectStore.prototype.getAll = function (...args) {
    if (this.name !== "koleksi") return asli.apply(this, args);
    // Stub request menguji handler onerror, bukan galat IndexedDB nyata.
    const req = {};
    queueMicrotask(() => req.onerror?.());
    return req;
  };
  await assert.rejects(basis.ambilSemuaKoleksi(), /Gagal membaca koleksi/);
  await assert.rejects(basis.hitungStatistikBasisData(), /Gagal membaca koleksi/);
  IDBObjectStore.prototype.getAll = asli;
  assert.equal((await basis.ambilSemuaKoleksi()).length, 1);
  assert.equal((await basis.hitungStatistikBasisData()).totalKoleksi, 1);
  assert.notEqual(await basis.ambilPartai("koleksi-baca-sintetis"), null);
});

test("failed game count is not cached and succeeds after recovery without a revision change", async (t) => {
  const id = "chessCom:statistikbaca";
  assert.equal((await basis.simpanBanyakPartai([game("statistik-baca-sintetis")], { platform: "chessCom", username: "StatistikBaca" })).tersimpan, 1);
  const revisi = basis.bacaRevisiBasis();
  const asli = IDBIndex.prototype.count;
  t.after(() => { IDBIndex.prototype.count = asli; });
  IDBIndex.prototype.count = function (...args) {
    if (this.name === "koleksiWaktu") throw new DOMException("simulated read failure", "UnknownError");
    return asli.apply(this, args);
  };
  const bacaan = await basis.ambilDaftarPartai({ koleksiId: id, limit: 0, sertakanPgn: false });
  assert.deepEqual(bacaan, { partai: [], total: 0, galat: true });
  await assert.rejects(basis.hitungStatistikKoleksiRingan(id), /Gagal membaca partai/);
  IDBIndex.prototype.count = asli;
  assert.equal((await basis.ambilDaftarPartai({ koleksiId: id, limit: 0 })).total, 1);
  assert.equal(basis.bacaRevisiBasis(), revisi);
  const pulih = await basis.hitungStatistikKoleksiRingan(id);
  assert.equal(pulih.jumlah, 1);
  assert.deepEqual(await basis.hitungStatistikKoleksiRingan(id), pulih);
  assert.equal((await basis.simpanBanyakPartai([game("revisi-sintetis")], { platform: "lichessOrg", username: "Revisi" })).tersimpan, 1);
  assert.equal(basis.bacaRevisiBasis(), revisi + 1);
  const setelahRevisi = await basis.hitungStatistikKoleksiRingan(id);
  assert.equal(setelahRevisi.jumlah, 1);
  assert.equal(setelahRevisi.ukuran, pgn.length);
});

test("a genuinely empty collection has zero statistics and a write invalidates them", async () => {
  const id = "chessCom:kosongsintetis";
  assert.notEqual(await basis.pastikanKoleksi({ platform: "chessCom", username: "KosongSintetis" }), null);
  const hasil = await basis.ambilDaftarPartai({ koleksiId: id, limit: 0 });
  assert.equal(hasil.total, 0);
  assert.notEqual(hasil.galat, true);
  assert.deepEqual(await basis.hitungStatistikKoleksiRingan(id), kosong);
  assert.deepEqual(await basis.hitungStatistikKoleksiRingan(id), kosong);
  const revisi = basis.bacaRevisiBasis();
  assert.equal((await basis.simpanBanyakPartai([game("kosong-ke-isi")], { platform: "chessCom", username: "KosongSintetis" })).tersimpan, 1);
  assert.equal(basis.bacaRevisiBasis(), revisi + 1);
  assert.equal((await basis.hitungStatistikKoleksiRingan(id)).jumlah, 1);
});

test("legacy PGN second read failure does not cache partial statistics", async (t) => {
  const { bukaDB } = await import("../src/halaman/Analisa/database/migrasi.js");
  const db = await bukaDB();
  const tx = db.transaction(["partai"], "readwrite");
  tx.objectStore("partai").put({ id: "warisan-sintetis", koleksiId: "chessCom:warisan", timestamp: 1, whiteName: "Alice", blackName: "Bob", pgn });
  await new Promise((resolve, reject) => { tx.oncomplete = resolve; tx.onabort = reject; });
  const asli = IDBIndex.prototype.count;
  let panggilan = 0;
  t.after(() => { IDBIndex.prototype.count = asli; });
  IDBIndex.prototype.count = function (...args) {
    if (this.name === "koleksiWaktu" && ++panggilan === 2) throw new DOMException("read", "UnknownError");
    return asli.apply(this, args);
  };
  await assert.rejects(basis.hitungStatistikKoleksiRingan("chessCom:warisan"), /warisan/);
  IDBIndex.prototype.count = asli;
  const hasil = await basis.hitungStatistikKoleksiRingan("chessCom:warisan");
  assert.equal(hasil.jumlah, 1);
  assert.equal(hasil.ukuran, pgn.length);
  assert.deepEqual(await basis.hitungStatistikKoleksiRingan("chessCom:warisan"), hasil);
});

test("whole database cursor failure rejects instead of returning a partial total", async (t) => {
  const asli = IDBObjectStore.prototype.openCursor;
  t.after(() => { IDBObjectStore.prototype.openCursor = asli; });
  IDBObjectStore.prototype.openCursor = function (...args) {
    if (this.name === "partai") throw new DOMException("read", "UnknownError");
    return asli.apply(this, args);
  };
  await assert.rejects(basis.hitungStatistikBasisData(), /Gagal membaca statistik/);
  IDBObjectStore.prototype.openCursor = asli;
  assert.ok((await basis.hitungStatistikBasisData()).totalPartai > 0);
});


test("collection transaction exceptions and aborts reject", async (t) => {
  const asli = IDBDatabase.prototype.transaction;
  t.after(() => { IDBDatabase.prototype.transaction = asli; });
  IDBDatabase.prototype.transaction = function (stores, mode, ...args) {
    if (mode === "readonly" && stores.includes("koleksi")) throw new DOMException("read", "UnknownError");
    return asli.call(this, stores, mode, ...args);
  };
  await assert.rejects(basis.ambilSemuaKoleksi());
  IDBDatabase.prototype.transaction = function (stores, mode, ...args) {
    const tx = asli.call(this, stores, mode, ...args);
    if (mode === "readonly" && stores.includes("koleksi")) queueMicrotask(() => tx.abort());
    return tx;
  };
  await assert.rejects(basis.ambilSemuaKoleksi(), /Gagal membaca koleksi/);
});

test("aborted game count rejects statistics and can be retried", async (t) => {
  const id = "chessCom:abortcount";
  assert.equal((await basis.simpanBanyakPartai([game("abort-count-sintetis")], { platform: "chessCom", username: "AbortCount" })).tersimpan, 1);
  const asli = IDBIndex.prototype.count;
  t.after(() => { IDBIndex.prototype.count = asli; });
  IDBIndex.prototype.count = function (...args) {
    const req = asli.apply(this, args);
    if (this.name === "koleksiWaktu") queueMicrotask(() => this.objectStore.transaction.abort());
    return req;
  };
  await assert.rejects(basis.hitungStatistikKoleksiRingan(id), /Gagal membaca partai/);
  IDBIndex.prototype.count = asli;
  assert.equal((await basis.hitungStatistikKoleksiRingan(id)).jumlah, 1);
});
