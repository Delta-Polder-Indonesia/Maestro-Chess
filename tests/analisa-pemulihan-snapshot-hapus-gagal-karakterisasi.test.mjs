import assert from "node:assert/strict";
import test from "node:test";
import { indexedDB, IDBDatabase, IDBKeyRange, IDBObjectStore } from "fake-indexeddb";
import { storageMemori } from "./bantuStorage.mjs";

// Storage dan IndexedDB tiruan; bukan browser, restart, atau lintas tab nyata.
const snapshotKey = "maestro-analisa-db-snapshot-v2";
const storage = storageMemori();
globalThis.localStorage = storage;
globalThis.window = { indexedDB };
globalThis.IDBKeyRange = IDBKeyRange;
Object.defineProperty(globalThis, "navigator", { configurable: true, value: { locks: { request: async (_name, _opts, fn) => fn() } } });
const basis = await import("../src/halaman/Analisa/basisData.js");
const migrasi = await import("../src/halaman/Analisa/database/migrasi.js");
const marker = await import("../src/halaman/Analisa/database/penandaPemulihan.js");
const koordinasi = await import("../src/halaman/Analisa/akun/koordinasiAkun.js");
const akun = "chessCom:snapshot";
const buat = (id) => ({ id, koleksiId: akun, platform: "chessCom", username: "Snapshot", timestamp: 100, disimpanPada: 1000, pgn: "1. e4 e5 *", whiteName: "Alice", blackName: "Bob" });
function tulisSnapshot(id) {
  const raw = JSON.stringify({ koleksi: [{ id: akun, platform: "chessCom", username: "Snapshot" }], partai: [buat(id)] });
  storage.setItem(snapshotKey, raw);
  return raw;
}
function bacaMentah(db, store, id) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction([store], "readonly");
    const req = tx.objectStore(store).get(id);
    req.onsuccess = () => resolve(req.result ?? null);
    req.onerror = () => reject(req.error);
    tx.onabort = () => reject(tx.error);
  });
}

test("a cleaned snapshot does not restore a deleted game", async () => {
  tulisSnapshot("snapshot-kontrol");
  const db = await migrasi.bukaDB();
  assert.ok(db);
  assert.equal(storage.getItem(snapshotKey), null);
  assert.equal(await basis.hapusPartai("snapshot-kontrol"), true);
  assert.equal(await bacaMentah(db, "partai", "snapshot-kontrol"), null);
  assert.equal(await basis.ambilPartai("snapshot-kontrol"), null);
});

test("failed cleanup retains marker and blocks every mutation, including supplied db; retry is idempotent", async (t) => {
  const db = await migrasi.bukaDB();
  const raw = tulisSnapshot("snapshot-tertunda");
  const asli = storage.removeItem;
  storage.removeItem = function (key) {
    if (key === snapshotKey) throw new DOMException("cleanup blocked", "SecurityError");
    return asli.call(this, key);
  };
  t.after(() => { storage.removeItem = asli; });
  assert.ok(await migrasi.bukaDB());
  assert.equal(migrasi.statusPemulihan(), "tertunda");
  assert.equal(migrasi.indexedDBGagalDibuka(), false);
  assert.equal(marker.bacaPenandaPemulihan(), "tertunda");
  assert.equal((await basis.ambilPartai("snapshot-tertunda")).id, "snapshot-tertunda");
  const revisi = basis.bacaRevisiBasis();
  assert.equal(await basis.hapusPartai("snapshot-tertunda"), false);
  assert.equal(await basis.hapusKoleksi(akun, { terkunci: true, dbTerbuka: db }), false);
  assert.equal(await basis.pastikanKoleksi({ platform: "chessCom", username: "Baru" }), null);
  assert.deepEqual(await basis.gabungkanPemain(akun, "Alice", "Baru"), { diubah: 0, nama: "" });
  assert.equal(await basis.bersihkanBasisData(), false);
  await assert.rejects(basis.simpanBanyakPartai([{ id: "dilarang", pgn: "1. d4 *" }], { platform: "chessCom", username: "Snapshot" }), /Pemulihan snapshot tertunda/);
  assert.equal(storage.getItem(snapshotKey), raw);
  assert.equal(basis.bacaRevisiBasis(), revisi);
  assert.ok(await bacaMentah(db, "partai", "snapshot-tertunda"));
  const baru = await import("../src/halaman/Analisa/database/migrasi.js?instance-penanda");
  assert.ok(await baru.bukaDB());
  assert.equal(baru.statusPemulihan(), "tertunda");
  storage.removeItem = asli;
  assert.equal(await migrasi.cobaPemulihan(), "siap");
  assert.equal(await migrasi.cobaPemulihan(), "siap");
  assert.equal(marker.bacaPenandaPemulihan(), "bersih");
  assert.equal(await basis.hapusPartai("snapshot-tertunda"), true);
  assert.equal(await basis.ambilPartai("snapshot-tertunda"), null);
});

test("marker write precedes recovery transaction and failure starts no recovery transaction", async (t) => {
  const raw = tulisSnapshot("snapshot-penanda");
  const tulisAsli = storage.setItem;
  const txAsli = IDBDatabase.prototype.transaction;
  let txPemulihan = 0;
  storage.setItem = function (key, value) {
    if (key === marker.KUNCI_PENANDA_PEMULIHAN) throw new DOMException("marker full", "QuotaExceededError");
    return tulisAsli.call(this, key, value);
  };
  IDBDatabase.prototype.transaction = function (stores, mode, ...args) {
    if (mode === "readwrite" && Array.from(stores).includes("koleksi")) { txPemulihan++; assert.equal(marker.bacaPenandaPemulihan(), "tertunda"); }
    return txAsli.call(this, stores, mode, ...args);
  };
  t.after(() => { storage.setItem = tulisAsli; IDBDatabase.prototype.transaction = txAsli; });
  assert.equal(await migrasi.bukaDB(), null);
  assert.equal(txPemulihan, 0);
  assert.equal(storage.getItem(snapshotKey), raw);
  assert.equal(migrasi.statusPemulihan(), "tertunda");
  storage.setItem = tulisAsli;
  assert.equal(await migrasi.cobaPemulihan(), "siap");
  assert.equal(txPemulihan, 1);
});

test("failed post-commit comparison retains snapshot and marker until retry", async (t) => {
  const raw = tulisSnapshot("snapshot-banding");
  const txAsli = IDBDatabase.prototype.transaction;
  const bacaAsli = storage.getItem;
  let tolak = false;
  storage.getItem = function (key) { if (tolak && key === snapshotKey) throw new DOMException("blocked", "SecurityError"); return bacaAsli.call(this, key); };
  IDBDatabase.prototype.transaction = function (stores, mode, ...args) {
    const tx = txAsli.call(this, stores, mode, ...args);
    if (mode === "readwrite" && Array.from(stores).includes("koleksi")) tx.addEventListener("complete", () => { tolak = true; }, { once: true });
    return tx;
  };
  t.after(() => { storage.getItem = bacaAsli; IDBDatabase.prototype.transaction = txAsli; });
  assert.ok(await migrasi.bukaDB());
  assert.equal(storage.values.get(snapshotKey), raw);
  assert.equal(marker.bacaPenandaPemulihan(), "tertunda");
  assert.equal(migrasi.statusPemulihan(), "tertunda");
  tolak = false;
  IDBDatabase.prototype.transaction = txAsli;
  assert.equal(await migrasi.cobaPemulihan(), "siap");
});

test("changed snapshot remains intact and retry merges the newer data", async (t) => {
  tulisSnapshot("snapshot-lama");
  const getAsli = IDBObjectStore.prototype.get;
  let berubah = false;
  IDBObjectStore.prototype.get = function (...args) {
    if (!berubah && this.name === "partai") {
      berubah = true;
      const data = JSON.parse(storage.getItem(snapshotKey));
      data.partai.push(buat("snapshot-baru"));
      storage.setItem(snapshotKey, JSON.stringify(data));
    }
    return getAsli.apply(this, args);
  };
  t.after(() => { IDBObjectStore.prototype.get = getAsli; });
  assert.ok(await migrasi.bukaDB());
  assert.deepEqual(JSON.parse(storage.getItem(snapshotKey)).partai.map((p) => p.id), ["snapshot-lama", "snapshot-baru"]);
  assert.equal(marker.bacaPenandaPemulihan(), "tertunda");
  IDBObjectStore.prototype.get = getAsli;
  assert.equal(await migrasi.cobaPemulihan(), "siap");
  assert.ok(await basis.ambilPartai("snapshot-lama"));
  assert.ok(await basis.ambilPartai("snapshot-baru"));
});

test("marker blocks fallback when IndexedDB is unavailable", async (t) => {
  const asal = window.indexedDB;
  t.after(() => { window.indexedDB = asal; marker.hapusPenandaPemulihan(); });
  assert.equal(marker.mulaiPenandaPemulihan(), true);
  assert.equal(koordinasi.aktifkanKembaliAkun("chessCom", "Snapshot"), false);
  window.indexedDB = undefined;
  await assert.rejects(basis.simpanBanyakPartai([{ id: "fallback-dilarang", pgn: "1. c4 *" }], { platform: "chessCom", username: "Snapshot" }), /Pemulihan snapshot tertunda/);
  assert.equal(storage.getItem(snapshotKey), null);
  assert.equal(migrasi.statusPemulihan(), "tertunda");
  window.indexedDB = asal;
  assert.equal(await migrasi.cobaPemulihan(), "siap");
});

test("journal path requires a deleting account and preserves other backup data", async () => {
  const alice = "chessCom:journalheld";
  const bob = "chessCom:journalother";
  const partai = [{ ...buat("held"), koleksiId: alice }, { ...buat("other"), koleksiId: bob }];
  storage.setItem(snapshotKey, JSON.stringify({ koleksi: [{ id: alice }, { id: bob }], partai }));
  assert.equal(await migrasi.denganJurnalPenghapusan("chessCom", "JournalHeld", (hapus) => hapus()), false);
  assert.equal(koordinasi.catatHapusTertunda("chessCom", "JournalHeld"), true);
  const penanda = koordinasi.tandaiPenghapusanAkun("chessCom", "JournalHeld");
  assert.ok(penanda);
  assert.equal(await migrasi.denganJurnalPenghapusan("chessCom", "JournalHeld", (hapus) => hapus()), true);
  assert.deepEqual(JSON.parse(storage.getItem(snapshotKey)).partai.map((p) => p.id), ["other"]);
  assert.equal(penanda.selesai(true), true);
  assert.equal(koordinasi.hapusCatatanTertunda("chessCom", "JournalHeld"), true);
  assert.equal(await migrasi.cobaPemulihan(), "siap");
  assert.equal(await basis.ambilPartai("held"), null);
  assert.equal((await basis.ambilPartai("other")).id, "other");
});

test("transaction failure retains marker, is distinct from open failure and blocks fallback", async (t) => {
  const raw = tulisSnapshot("transaksi-gagal");
  const asli = IDBDatabase.prototype.transaction;
  IDBDatabase.prototype.transaction = function (stores, mode, ...args) {
    if (mode === "readwrite" && Array.from(stores).includes("koleksi")) throw new DOMException("full", "QuotaExceededError");
    return asli.call(this, stores, mode, ...args);
  };
  t.after(() => { IDBDatabase.prototype.transaction = asli; });
  assert.equal(await migrasi.bukaDB(), null);
  assert.equal(migrasi.indexedDBGagalDibuka(), false);
  assert.equal(migrasi.statusPemulihan(), "tertunda");
  assert.equal(marker.bacaPenandaPemulihan(), "tertunda");
  await assert.rejects(basis.simpanBanyakPartai([{ id: "dilarang-2", pgn: "1. e4 *" }], { platform: "chessCom", username: "Snapshot" }), /tertunda/);
  assert.equal(storage.getItem(snapshotKey), raw);
  IDBDatabase.prototype.transaction = asli;
  assert.equal(await migrasi.cobaPemulihan(), "siap");
});

test("marker cleanup failure remains pending even after snapshot removal", async (t) => {
  tulisSnapshot("penanda-tertinggal");
  const asli = storage.removeItem;
  storage.removeItem = function (key) {
    if (key === marker.KUNCI_PENANDA_PEMULIHAN) throw new DOMException("blocked", "SecurityError");
    return asli.call(this, key);
  };
  t.after(() => { storage.removeItem = asli; });
  assert.ok(await migrasi.bukaDB());
  assert.equal(storage.getItem(snapshotKey), null);
  assert.equal(migrasi.statusPemulihan(), "tertunda");
  assert.equal(await basis.hapusPartai("penanda-tertinggal"), false);
  storage.removeItem = asli;
  const revisi = basis.bacaRevisiBasis();
  assert.equal(await migrasi.cobaPemulihan(), "siap");
  assert.equal(basis.bacaRevisiBasis(), revisi + 1);
  assert.equal(await migrasi.cobaPemulihan(), "siap");
  assert.equal(basis.bacaRevisiBasis(), revisi + 1);
  assert.equal(await basis.hapusPartai("penanda-tertinggal"), true);
});

test("the journal cleanup capability cannot be used after its lock callback finishes", async () => {
  let tertinggal;
  await migrasi.denganJurnalPenghapusan("chessCom", "TidakAda", async (hapus) => { tertinggal = hapus; });
  assert.equal(await tertinggal(), false);
});

test("a snapshot changed during the initial sync is not committed or deleted", async (t) => {
  tulisSnapshot("sinkron-lama");
  const asli = storage.getItem;
  let dibaca = 0;
  let baru;
  storage.getItem = function (key) {
    if (key === snapshotKey && ++dibaca === 2) {
      baru = JSON.stringify({ koleksi: [{ id: akun, platform: "chessCom", username: "Snapshot" }], partai: [buat("sinkron-baru")] });
      this.setItem(snapshotKey, baru);
    }
    return asli.call(this, key);
  };
  t.after(() => { storage.getItem = asli; });
  assert.equal(await migrasi.bukaDB(), null);
  assert.equal(storage.getItem(snapshotKey), baru);
  assert.equal(migrasi.statusPemulihan(), "tertunda");
  storage.getItem = asli;
  assert.equal(await migrasi.cobaPemulihan(), "siap");
  assert.equal((await basis.ambilPartai("sinkron-baru")).id, "sinkron-baru");
});

test("an IndexedDB open failure without a pending marker is a separate status", async (t) => {
  const asli = window.indexedDB;
  window.indexedDB = { open() { throw new DOMException("blocked", "SecurityError"); } };
  t.after(() => { window.indexedDB = asli; });
  const baru = await import("../src/halaman/Analisa/database/migrasi.js?buka-gagal-terpisah");
  assert.equal(await baru.bukaDB(), null);
  assert.equal(baru.indexedDBGagalDibuka(), true);
  assert.equal(baru.statusPemulihan(), "siap");
  assert.equal(marker.bacaPenandaPemulihan(), "bersih");
});

test("recovery needing a cross-tab lock is held when Web Locks are unavailable", async (t) => {
  const navigatorAsli = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  const documentAsli = Object.getOwnPropertyDescriptor(globalThis, "document");
  const txAsli = IDBDatabase.prototype.transaction;
  Object.defineProperty(globalThis, "navigator", { configurable: true, value: {} });
  Object.defineProperty(globalThis, "document", { configurable: true, value: {} });
  let transaksi = 0;
  IDBDatabase.prototype.transaction = function (stores, mode, ...args) {
    if (mode === "readwrite" && Array.from(stores).includes("koleksi")) transaksi++;
    return txAsli.call(this, stores, mode, ...args);
  };
  t.after(() => {
    Object.defineProperty(globalThis, "navigator", navigatorAsli);
    if (documentAsli) Object.defineProperty(globalThis, "document", documentAsli); else delete globalThis.document;
    IDBDatabase.prototype.transaction = txAsli;
  });
  const raw = tulisSnapshot("tanpa-web-locks");
  assert.equal(await migrasi.bukaDB(), null);
  assert.equal(transaksi, 0);
  assert.equal(storage.getItem(snapshotKey), raw);
  assert.equal(migrasi.statusPemulihan(), "tertunda");
  Object.defineProperty(globalThis, "navigator", navigatorAsli);
  assert.equal(await migrasi.cobaPemulihan(), "siap");
});
