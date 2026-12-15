import assert from "node:assert/strict";
import test from "node:test";
import { indexedDB, IDBKeyRange, IDBObjectStore } from "fake-indexeddb";
import { storageMemori } from "./bantuStorage.mjs";

// Karakterisasi data sintetis; fake IndexedDB bukan browser atau storage nyata.
globalThis.localStorage = storageMemori();
globalThis.window = { indexedDB };
globalThis.IDBKeyRange = IDBKeyRange;
const basis = await import("../src/halaman/Analisa/basisData.js");
const opsi = { koleksiId: "chessCom:urutsynthetic", urut: "putih", arah: "asc" };
const pgnA = '[Event "A"]\n[White "Alice"]\n[Black "Bob"]\n\n1. e4 e5 *';
const pgnB = '[Event "B"]\n[White "Zoe"]\n[Black "Bob"]\n\n1. d4 d5 *';

test("sorted PGN hydration reports failure when one get throws", async (t) => {
  const simpan = await basis.simpanBanyakPartai([
    { id: "urut-a", pgn: pgnA, whiteName: "Alice", blackName: "Bob", timestamp: 1 },
    { id: "urut-b", pgn: pgnB, whiteName: "Zoe", blackName: "Bob", timestamp: 2 },
  ], { platform: "chessCom", username: "UrutSynthetic" });
  assert.equal(simpan.tersimpan, 2);
  assert.equal(await basis.ambilPartai("tidak-ada"), null);
  const awal = await basis.ambilDaftarPartai(opsi);
  assert.equal(awal.total, 2);
  assert.deepEqual(awal.partai.map((p) => p.pgn), [pgnA, pgnB]);
  const revisi = basis.bacaRevisiBasis();
  const asli = IDBObjectStore.prototype.get;
  let gagal = 0;
  IDBObjectStore.prototype.get = function (key) {
    if (this.name === "partai" && key === "urut-a") {
      gagal++;
      throw new DOMException("synthetic get failure", "UnknownError");
    }
    return asli.call(this, key);
  };
  t.after(() => { IDBObjectStore.prototype.get = asli; });

  await assert.rejects(basis.ambilPartai("urut-a"), /Gagal membaca partai/);
  assert.equal(await basis.ambilPartai("tidak-ada"), null);
  const metadata = await basis.ambilDaftarPartai({ ...opsi, sertakanPgn: false });
  assert.equal(metadata.total, 2);
  assert.equal(gagal, 1, "metadata-only query does not request individual PGNs");
  const hasil = await basis.ambilDaftarPartai(opsi);
  assert.deepEqual(hasil, { partai: [], total: 0, galat: true });
  assert.equal(gagal, 2);
  await assert.rejects(basis.eksporPgnKoleksi(opsi), /Gagal membaca partai untuk ekspor PGN/);
  assert.equal(gagal, 3);
  // Ekspor UI tidak meneruskan urut; jalur tanggal tidak melakukan get ini.
  assert.equal(await basis.eksporPgnKoleksi({ koleksiId: opsi.koleksiId }), `${pgnB}\n\n${pgnA}`);
  assert.equal(gagal, 3);

  IDBObjectStore.prototype.get = asli;
  assert.equal(basis.bacaRevisiBasis(), revisi);
  assert.equal((await basis.ambilPartai("urut-a")).pgn, pgnA);
  assert.deepEqual((await basis.ambilDaftarPartai(opsi)).partai.map((p) => p.pgn), [pgnA, pgnB]);
  assert.equal(await basis.eksporPgnKoleksi(opsi), `${pgnA}\n\n${pgnB}`);
});

test("aborting a pending individual get rejects and fails the sorted query", async (t) => {
  const asli = IDBObjectStore.prototype.get;
  let abort = 0;
  IDBObjectStore.prototype.get = function (key) {
    const req = asli.call(this, key);
    if (this.name === "partai" && key === "urut-a") {
      abort++;
      queueMicrotask(() => this.transaction.abort());
    }
    return req;
  };
  t.after(() => { IDBObjectStore.prototype.get = asli; });
  await assert.rejects(basis.ambilPartai("urut-a"), /Gagal membaca partai/);
  const hasil = await basis.ambilDaftarPartai(opsi);
  assert.deepEqual(hasil, { partai: [], total: 0, galat: true });
  assert.equal(abort, 2);
  IDBObjectStore.prototype.get = asli;
  assert.equal((await basis.ambilPartai("urut-a")).pgn, pgnA);
});


test("a game missing during sorted hydration fails the query rather than returning partial metadata", async (t) => {
  const asli = IDBObjectStore.prototype.get;
  IDBObjectStore.prototype.get = function (key) {
    return asli.call(this, this.name === "partai" && key === "urut-a" ? "tidak-ada" : key);
  };
  t.after(() => { IDBObjectStore.prototype.get = asli; });
  assert.equal(await basis.ambilPartai("urut-a"), null);
  assert.deepEqual(await basis.ambilDaftarPartai(opsi), { partai: [], total: 0, galat: true });
  await assert.rejects(basis.eksporPgnKoleksi(opsi), /Gagal membaca partai untuk ekspor PGN/);
});

test("an abort after a successful get is not reported as a successful read", async (t) => {
  const asli = IDBObjectStore.prototype.get;
  IDBObjectStore.prototype.get = function (key) {
    const req = asli.call(this, key);
    if (this.name === "partai" && key === "urut-a") {
      req.addEventListener("success", () => this.transaction.abort());
    }
    return req;
  };
  t.after(() => { IDBObjectStore.prototype.get = asli; });
  await assert.rejects(basis.ambilPartai("urut-a"), /Gagal membaca partai/);
  assert.deepEqual(await basis.ambilDaftarPartai(opsi), { partai: [], total: 0, galat: true });
});

test("a request error remains a read failure even if the transaction completes", async (t) => {
  const asli = IDBObjectStore.prototype.get;
  IDBObjectStore.prototype.get = function (key) {
    if (this.name === "partai" && key === "urut-a") {
      const request = {};
      queueMicrotask(() => request.onerror?.());
      return request;
    }
    return asli.call(this, key);
  };
  t.after(() => { IDBObjectStore.prototype.get = asli; });
  await assert.rejects(basis.ambilPartai("urut-a"), /Gagal membaca partai/);
  assert.deepEqual(await basis.ambilDaftarPartai(opsi), { partai: [], total: 0, galat: true });
});
