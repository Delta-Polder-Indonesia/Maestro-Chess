import assert from "node:assert/strict";
import test from "node:test";
import { indexedDB, IDBKeyRange, IDBObjectStore } from "fake-indexeddb";
import { storageMemori } from "./bantuStorage.mjs";

globalThis.localStorage = storageMemori();
globalThis.window = { indexedDB };
globalThis.IDBKeyRange = IDBKeyRange;
const basis = await import("../src/halaman/Analisa/basisData.js");
const { bukaDB } = await import("../src/halaman/Analisa/database/migrasi.js");

function readCollection(db, id) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction("koleksi", "readonly");
    const req = tx.objectStore("koleksi").get(id);
    req.onsuccess = () => resolve(req.result ?? null);
    req.onerror = () => reject(req.error);
  });
}

test("pastikanKoleksi commit data sebelum mengumumkan revisi dan mengembalikan hasil", async (t) => {
  const db = await bukaDB();
  const awal = basis.bacaRevisiBasis();
  const urutan = [];
  const stop = basis.langgananRevisi(() => urutan.push("revisi"));
  t.after(stop);
  const put = IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put = function (...args) {
    if (this.name === "koleksi") this.transaction.addEventListener("complete", () => urutan.push("commit"));
    return put.apply(this, args);
  };
  t.after(() => { IDBObjectStore.prototype.put = put; });
  const hasil = await basis.pastikanKoleksi({ platform: "chessCom", username: "SintetisCommit" });
  urutan.push("selesai");
  assert.equal(hasil.id, "chessCom:sintetiscommit");
  assert.deepEqual(urutan, ["commit", "revisi", "selesai"]);
  assert.equal(basis.bacaRevisiBasis(), awal + 1);
  assert.equal((await readCollection(db, hasil.id)).id, hasil.id);
});

test("abort transaksi setelah put mengembalikan null dan tidak menaikkan revisi", async (t) => {
  const db = await bukaDB();
  const awal = basis.bacaRevisiBasis();
  const revisi = [];
  const stop = basis.langgananRevisi((value) => revisi.push(value));
  const put = IDBObjectStore.prototype.put;
  let beriAbort;
  const aborted = new Promise((resolve) => { beriAbort = resolve; });
  IDBObjectStore.prototype.put = function (...args) {
    const request = put.apply(this, args);
    if (this.name === "koleksi" && args[0]?.id === "chessCom:sintetisabort") {
      const tx = this.transaction;
      tx.addEventListener("abort", beriAbort, { once: true });
      queueMicrotask(() => tx.abort());
    }
    return request;
  };
  t.after(() => { IDBObjectStore.prototype.put = put; stop(); });
  const hasilPromise = basis.pastikanKoleksi({ platform: "chessCom", username: "SintetisAbort" });
  await aborted;
  const hasil = await hasilPromise;
  assert.equal(hasil, null);
  assert.equal(await readCollection(db, "chessCom:sintetisabort"), null);
  assert.equal(basis.bacaRevisiBasis(), awal);
  assert.deepEqual(revisi, []);
});

test("galat baca membatalkan transaksi tanpa put, hasil palsu atau revisi", async (t) => {
  const db = await bukaDB();
  const awal = basis.bacaRevisiBasis();
  const revisi = [];
  const berhenti = basis.langgananRevisi((value) => revisi.push(value));
  const get = IDBObjectStore.prototype.get;
  const put = IDBObjectStore.prototype.put;
  let panggilanPut = 0;
  IDBObjectStore.prototype.get = function (key) {
    if (this.name === "koleksi" && key === "chessCom:sintetisbaca") {
      const request = { onerror: null };
      queueMicrotask(() => request.onerror?.());
      return request;
    }
    return get.call(this, key);
  };
  IDBObjectStore.prototype.put = function (...args) { panggilanPut++; return put.apply(this, args); };
  t.after(() => { IDBObjectStore.prototype.get = get; IDBObjectStore.prototype.put = put; berhenti(); });
  const hasil = await basis.pastikanKoleksi({ platform: "chessCom", username: "SintetisBaca" });
  assert.equal(hasil, null);
  assert.equal(panggilanPut, 0);
  assert.deepEqual(revisi, []);
  assert.equal(basis.bacaRevisiBasis(), awal);
  IDBObjectStore.prototype.get = get;
  assert.equal(await readCollection(db, "chessCom:sintetisbaca"), null);
});

test("galat kuota sinkron pada put membatalkan transaksi dan mengembalikan null", async (t) => {
  const db = await bukaDB();
  const awal = basis.bacaRevisiBasis();
  const revisi = [];
  const berhenti = basis.langgananRevisi((value) => revisi.push(value));
  const put = IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put = function (...args) {
    if (this.name === "koleksi" && args[0]?.id === "chessCom:sintetiskuota") throw new DOMException("full", "QuotaExceededError");
    return put.apply(this, args);
  };
  t.after(() => { IDBObjectStore.prototype.put = put; berhenti(); });
  assert.equal(await basis.pastikanKoleksi({ platform: "chessCom", username: "SintetisKuota" }), null);
  assert.equal(basis.bacaRevisiBasis(), awal);
  assert.deepEqual(revisi, []);
  assert.equal(await readCollection(db, "chessCom:sintetiskuota"), null);
});

test("koleksi yang sudah ada tidak ditulis ulang atau menaikkan revisi", async () => {
  const awal = basis.bacaRevisiBasis();
  const hasil = await basis.pastikanKoleksi({ platform: "chessCom", username: "SintetisCommit" });
  assert.equal(hasil.id, "chessCom:sintetiscommit");
  assert.equal(basis.bacaRevisiBasis(), awal);
});

test("abort setelah membaca koleksi yang ada tidak melaporkan sukses", async (t) => {
  const awal = basis.bacaRevisiBasis();
  const get = IDBObjectStore.prototype.get;
  IDBObjectStore.prototype.get = function (key) {
    const request = get.call(this, key);
    if (this.name === "koleksi" && key === "chessCom:sintetiscommit") {
      const tx = this.transaction;
      request.addEventListener("success", () => queueMicrotask(() => tx.abort()), { once: true });
    }
    return request;
  };
  t.after(() => { IDBObjectStore.prototype.get = get; });
  assert.equal(await basis.pastikanKoleksi({ platform: "chessCom", username: "SintetisCommit" }), null);
  assert.equal(basis.bacaRevisiBasis(), awal);
});

test("setelah gagal operasi berikutnya tetap dapat commit dan fallback tetap tersedia", async (t) => {
  const db = await bukaDB();
  const hasil = await basis.pastikanKoleksi({ platform: "lichessOrg", username: "SintetisPulih" });
  assert.equal((await readCollection(db, hasil.id)).id, "lichessOrg:sintetispulih");
  const sebelumnya = globalThis.window.indexedDB;
  const storage = globalThis.localStorage;
  const awal = basis.bacaRevisiBasis();
  globalThis.window.indexedDB = undefined;
  storage.gagalTulis = true;
  t.after(() => { globalThis.window.indexedDB = sebelumnya; storage.gagalTulis = false; });
  const fallback = await basis.pastikanKoleksi({ platform: "lichessOrg", username: "SintetisFallback" });
  assert.equal(fallback.id, "lichessOrg:sintetisfallback");
  assert.equal(basis.bacaRevisiBasis(), awal + 1);
  // Kontrak lama: fallback dapat hanya berada di memori jika storage ditolak;
  // objek ini bukan bukti penyimpanan permanen.
  assert.ok((await basis.ambilSemuaKoleksi()).some((item) => item.id === fallback.id));
});
