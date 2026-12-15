import assert from "node:assert/strict";
import test from "node:test";
import { storageMemori } from "./bantuStorage.mjs";
import { bacaPenandaPemulihan, mulaiPenandaPemulihan, hapusPenandaPemulihan, KUNCI_PENANDA_PEMULIHAN } from "../src/halaman/Analisa/database/penandaPemulihan.js";

const storage = storageMemori();
globalThis.localStorage = storage;

test("marker operations are idempotent and a fresh module sees the same persisted marker", async () => {
  assert.equal(bacaPenandaPemulihan(), "bersih");
  assert.equal(mulaiPenandaPemulihan(), true);
  assert.equal(mulaiPenandaPemulihan(), true);
  assert.equal(bacaPenandaPemulihan(), "tertunda");
  const baru = await import("../src/halaman/Analisa/database/penandaPemulihan.js?instance=baru");
  assert.equal(baru.bacaPenandaPemulihan(), "tertunda");
  assert.equal(hapusPenandaPemulihan(), true);
  assert.equal(hapusPenandaPemulihan(), true);
  assert.equal(baru.bacaPenandaPemulihan(), "bersih");
});

test("unknown marker is retained rather than replaced or removed", () => {
  storage.setItem(KUNCI_PENANDA_PEMULIHAN, "unknown");
  assert.equal(bacaPenandaPemulihan(), "tertunda");
  assert.equal(mulaiPenandaPemulihan(), false);
  assert.equal(hapusPenandaPemulihan(), false);
  assert.equal(storage.getItem(KUNCI_PENANDA_PEMULIHAN), "unknown");
  storage.removeItem(KUNCI_PENANDA_PEMULIHAN);
});

test("blocked reads, writes, and removal are never reported as successful", (t) => {
  t.after(() => { storage.gagalBaca = false; storage.gagalTulis = false; storage.gagalHapus = false; storage.removeItem(KUNCI_PENANDA_PEMULIHAN); });
  storage.gagalBaca = true;
  assert.equal(bacaPenandaPemulihan(), "tidakTerbaca");
  assert.equal(mulaiPenandaPemulihan(), false);
  assert.equal(hapusPenandaPemulihan(), false);
  storage.gagalBaca = false;
  storage.gagalTulis = true;
  assert.equal(mulaiPenandaPemulihan(), false);
  assert.equal(bacaPenandaPemulihan(), "bersih");
  storage.gagalTulis = false;
  assert.equal(mulaiPenandaPemulihan(), true);
  storage.gagalHapus = true;
  assert.equal(hapusPenandaPemulihan(), false);
  assert.equal(bacaPenandaPemulihan(), "tertunda");
  storage.gagalHapus = false;
  assert.equal(hapusPenandaPemulihan(), true);
});

test("an unavailable storage object is treated as unreadable", (t) => {
  const lama = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  t.after(() => Object.defineProperty(globalThis, "localStorage", lama));
  Object.defineProperty(globalThis, "localStorage", { configurable: true, get() { throw new DOMException("blocked", "SecurityError"); } });
  assert.equal(bacaPenandaPemulihan(), "tidakTerbaca");
  assert.equal(mulaiPenandaPemulihan(), false);
  assert.equal(hapusPenandaPemulihan(), false);
});
