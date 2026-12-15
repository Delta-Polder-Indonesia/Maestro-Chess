import assert from "node:assert/strict";
import test from "node:test";
import { indexedDB, IDBKeyRange } from "fake-indexeddb";
import { storageMemori } from "./bantuStorage.mjs";

// Tanpa IndexedDB: storage sintetis dan instance modul baru, bukan browser nyata.
const storage = storageMemori();
globalThis.localStorage = storage;
const basis = await import("../src/halaman/Analisa/basisData.js");
const snapshotKey = "maestro-analisa-db-snapshot-v2";
const pgnPutih = '[White "Lama"]\n[Black "Lawan"]\n\n1. e4 e5 *';
const pgnHitam = '[White "Lawan"]\n[Black "Lama"]\n\n1. d4 d5 *';
const akun = { platform: "chessCom", username: "Synthetic" };
const koleksi = "chessCom:synthetic";
const muatUlang = (nama) => import(`../src/modul/koleksi/repository/migrasi.js?gabung=${nama}`);

test("failed fallback merge rolls back and retries without a later unrelated write persisting it", async (t) => {
  const disimpan = await basis.simpanBanyakPartai([
    { id: "gabung-putih", pgn: pgnPutih, whiteName: "Lama", blackName: "Lawan", timestamp: 1 },
    { id: "gabung-hitam", pgn: pgnHitam, whiteName: "Lawan", blackName: "Lama", timestamp: 2 },
  ], akun);
  assert.equal(disimpan.tersimpan, 2);
  assert.equal(disimpan.media, "localStorage");
  assert.equal((await basis.simpanBanyakPartai([
    { id: "gabung-lain", pgn: pgnPutih, whiteName: "Lama", blackName: "Lawan", timestamp: 3 },
  ], { platform: "chessCom", username: "Other" })).tersimpan, 1);
  const sebelum = storage.getItem(snapshotKey);
  const revisi = basis.bacaRevisiBasis();
  const revisiTerdengar = [];
  const berhenti = basis.langgananRevisi((nilai) => revisiTerdengar.push(nilai));
  t.after(() => { berhenti(); storage.gagalTulis = false; });

  storage.gagalTulis = true;
  for (let i = 0; i < 2; i++) {
    assert.deepEqual(await basis.gabungkanPemain(koleksi, "Lama", "Baru"), { diubah: 0, nama: "" });
    assert.equal(basis.bacaRevisiBasis(), revisi);
    assert.equal(storage.getItem(snapshotKey), sebelum);
    assert.equal((await basis.ambilPartai("gabung-putih")).whiteName, "Lama");
    assert.equal((await basis.ambilPartai("gabung-hitam")).pgn, pgnHitam);
  }
  assert.deepEqual(revisiTerdengar, []);
  const dibukaUlang = await muatUlang("gagal");
  assert.equal(dibukaUlang.memoriPartai.get("gabung-putih").whiteName, "Lama");
  assert.equal(dibukaUlang.memoriPartai.get("gabung-hitam").pgn, pgnHitam);

  storage.gagalTulis = false;
  assert.equal((await basis.simpanBanyakPartai([
    { id: "gabung-berhasil", pgn: pgnPutih, whiteName: "Lama", blackName: "Lawan", timestamp: 4 },
  ], { platform: "chessCom", username: "Control" })).tersimpan, 1);
  const setelahSimpanLain = await muatUlang("setelah-simpan-lain");
  assert.equal(setelahSimpanLain.memoriPartai.get("gabung-putih").whiteName, "Lama");
  assert.equal(setelahSimpanLain.memoriPartai.get("gabung-hitam").blackName, "Lama");
  assert.deepEqual(await basis.gabungkanPemain(koleksi, "Lama", "Baru"), { diubah: 2, nama: "Baru" });
  assert.equal(basis.bacaRevisiBasis(), revisi + 2);
  const setelahRetry = await muatUlang("sesudah-retry");
  assert.equal(setelahRetry.memoriPartai.get("gabung-putih").whiteName, "Baru");
  assert.match(setelahRetry.memoriPartai.get("gabung-putih").pgn, /\[White "Baru"\]/);
  assert.equal(setelahRetry.memoriPartai.get("gabung-hitam").blackName, "Baru");
  assert.match(setelahRetry.memoriPartai.get("gabung-hitam").pgn, /\[Black "Baru"\]/);
  assert.equal(setelahRetry.memoriPartai.get("gabung-lain").whiteName, "Lama");
  const revisiAkhir = basis.bacaRevisiBasis();
  assert.deepEqual(await basis.gabungkanPemain(koleksi, "Lama", "Baru"), { diubah: 0, nama: "Baru" });
  assert.equal(basis.bacaRevisiBasis(), revisiAkhir);
});

test("rollback preserves previously unsaved records and a later retry can persist them", async (t) => {
  storage.gagalTulis = true;
  t.after(() => { storage.gagalTulis = false; });
  const hasil = await basis.simpanBanyakPartai([
    { id: "gabung-sementara", pgn: pgnPutih, whiteName: "Lama", blackName: "Lawan", timestamp: 5 },
  ], { platform: "chessCom", username: "Temporary" });
  assert.equal(hasil.sementara, 1);
  const revisi = basis.bacaRevisiBasis();
  assert.deepEqual(await basis.gabungkanPemain("chessCom:temporary", "Lama", "Baru"), { diubah: 0, nama: "" });
  assert.equal(basis.bacaRevisiBasis(), revisi);
  assert.equal((await basis.ambilPartai("gabung-sementara")).whiteName, "Lama");
  assert.equal((await muatUlang("sementara-gagal")).memoriPartai.has("gabung-sementara"), false);
  storage.gagalTulis = false;
  assert.deepEqual(await basis.gabungkanPemain("chessCom:temporary", "Lama", "Baru"), { diubah: 1, nama: "Baru" });
  const pulih = await muatUlang("sementara-berhasil");
  assert.equal(pulih.memoriPartai.get("gabung-sementara").whiteName, "Baru");
  assert.match(pulih.memoriPartai.get("gabung-sementara").pgn, /\[White "Baru"\]/);
});

test("failed merge does not turn unchanged records into dirty writes over a newer snapshot", async (t) => {
  storage.gagalTulis = true;
  t.after(() => { storage.gagalTulis = false; });
  assert.deepEqual(await basis.gabungkanPemain("chessCom:control", "Lama", "Baru"), { diubah: 0, nama: "" });
  storage.gagalTulis = false;
  const snapshot = JSON.parse(storage.getItem(snapshotKey));
  const game = snapshot.partai.find((p) => p.id === "gabung-berhasil");
  game.whiteName = "DariStorage";
  game.pgn = pgnPutih.replace('White "Lama"', 'White "DariStorage"');
  storage.setItem(snapshotKey, JSON.stringify(snapshot));
  assert.equal((await basis.ambilPartai("gabung-berhasil")).whiteName, "DariStorage");
  assert.equal((await basis.simpanBanyakPartai([
    { id: "gabung-keempat", pgn: pgnHitam, whiteName: "Lawan", blackName: "Lama", timestamp: 6 },
  ], { platform: "chessCom", username: "Another" })).tersimpan, 1);
  assert.equal((await muatUlang("snapshot-lebih-baru")).memoriPartai.get("gabung-berhasil").whiteName, "DariStorage");
});

test("unreadable snapshot or missing cross-tab lock leaves the attempted merge unchanged", async (t) => {
  const windowLama = Object.getOwnPropertyDescriptor(globalThis, "window");
  const documentLama = Object.getOwnPropertyDescriptor(globalThis, "document");
  const navigatorLama = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  Object.defineProperty(globalThis, "navigator", { configurable: true, value: {} });
  const snapshot = storage.getItem(snapshotKey);
  t.after(() => {
    if (navigatorLama) Object.defineProperty(globalThis, "navigator", navigatorLama); else delete globalThis.navigator;
    storage.gagalTulis = false;
    storage.setItem(snapshotKey, snapshot);
    if (windowLama) Object.defineProperty(globalThis, "window", windowLama); else delete globalThis.window;
    if (documentLama) Object.defineProperty(globalThis, "document", documentLama); else delete globalThis.document;
  });
  storage.setItem(snapshotKey, "{rusak");
  const revisi = basis.bacaRevisiBasis();
  assert.deepEqual(await basis.gabungkanPemain("chessCom:control", "DariStorage", "Baru"), { diubah: 0, nama: "" });
  assert.equal(storage.getItem(snapshotKey), "{rusak");
  assert.equal((await basis.ambilPartai("gabung-berhasil")).whiteName, "DariStorage");
  assert.equal(basis.bacaRevisiBasis(), revisi);
  storage.setItem(snapshotKey, snapshot);
  globalThis.window = {};
  globalThis.document = {};
  assert.deepEqual(await basis.gabungkanPemain("chessCom:control", "DariStorage", "Baru"), { diubah: 0, nama: "" });
  assert.equal((await basis.ambilPartai("gabung-berhasil")).whiteName, "DariStorage");
  assert.equal(storage.getItem(snapshotKey), snapshot);
  assert.equal(basis.bacaRevisiBasis(), revisi);
  delete globalThis.window;
  delete globalThis.document;
  assert.deepEqual(await basis.gabungkanPemain("chessCom:control", "DariStorage", "Baru"), { diubah: 1, nama: "Baru" });
});

test("retry can use IndexedDB after fallback failure and recovery", async (t) => {
  storage.gagalTulis = true;
  t.after(() => { storage.gagalTulis = false; delete globalThis.window; delete globalThis.IDBKeyRange; });
  assert.deepEqual(await basis.gabungkanPemain("chessCom:another", "Lama", "Baru"), { diubah: 0, nama: "" });
  assert.equal((await basis.ambilPartai("gabung-keempat")).blackName, "Lama");
  storage.gagalTulis = false;
  globalThis.window = { indexedDB };
  globalThis.IDBKeyRange = IDBKeyRange;
  assert.deepEqual(await basis.gabungkanPemain("chessCom:another", "Lama", "Baru"), { diubah: 1, nama: "Baru" });
  const partai = await basis.ambilPartai("gabung-keempat");
  assert.equal(partai.blackName, "Baru");
  assert.match(partai.pgn, /\[Black "Baru"\]/);
  assert.equal(storage.getItem(snapshotKey), null);
});
