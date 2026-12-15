import test from "node:test";
import assert from "node:assert/strict";
import { storageMemori } from "./bantuStorage.mjs";

test("IndexedDB diam time out, upgrade terlambat dibatalkan, dan koneksi terlambat ditutup", async (t) => {
  const windowLama = globalThis.window;
  const storageLama = globalThis.localStorage;
  const timerLama = globalThis.setTimeout;
  t.after(() => { globalThis.window = windowLama; globalThis.localStorage = storageLama; globalThis.setTimeout = timerLama; });
  const request = {};
  globalThis.localStorage = storageMemori();
  globalThis.window = { indexedDB: { open: () => request } };
  globalThis.setTimeout = (callback, ms, ...args) => timerLama(callback, ms === 8000 ? 5 : ms, ...args);
  const repo = await import("../src/modul/koleksi/repository/migrasi.js");
  assert.equal(await repo.bukaDB({ terkunci: true }), null);
  assert.equal(repo.indexedDBGagalDibuka(), true);
  let upgradeBatal = false;
  request.onupgradeneeded({ target: { transaction: { abort: () => { upgradeBatal = true; } } } });
  assert.equal(upgradeBatal, true);
  let ditutup = false;
  request.onsuccess({ target: { result: { close: () => { ditutup = true; } } } });
  assert.equal(ditutup, true);
});
