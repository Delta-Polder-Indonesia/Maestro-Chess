import test from "node:test";
import assert from "node:assert/strict";
import { EngineCatur } from "../src/modul/analisis/engineCatur.js";

class WorkerUji {
  postMessage() {}
  terminate() { this.terminated = true; }
}

test("startup worker diam berakhir dengan galat dan dapat dicoba lagi", async (t) => {
  const lama = globalThis.Worker;
  globalThis.Worker = WorkerUji;
  t.after(() => { globalThis.Worker = lama; });
  const engine = new EngineCatur({ batasSiapMs: 10 });
  const siap = engine.mulai();
  const worker = engine.worker;
  const galatSiap = await siap.then(() => null, (galat) => galat);
  assert.match(galatSiap.message, /batas waktu \(10 ms\)/);
  assert.equal(galatSiap.code, "ENGINE_TIMEOUT_SIAP");
  assert.equal(worker.terminated, true);
  const ulang = engine.mulai();
  engine.terima("readyok");
  await ulang;
  engine.tamat();
});

test("pencarian worker diam berakhir dengan galat dan worker dibersihkan", async (t) => {
  const lama = globalThis.Worker;
  globalThis.Worker = WorkerUji;
  t.after(() => { globalThis.Worker = lama; });
  const engine = new EngineCatur({ batasDiamMs: 10 });
  const siap = engine.mulai();
  engine.terima("readyok");
  await siap;
  const worker = engine.worker;
  const galatCari = await engine.cari({ fen: "contoh" }).then(() => null, (galat) => galat);
  assert.match(galatCari.message, /tidak merespons \(diam 10 ms\)/);
  assert.equal(galatCari.code, "ENGINE_TIMEOUT_CARI");
  assert.equal(worker.terminated, true);
  assert.equal(engine.worker, null);
});

test("NNUE yang gagal dimuat dilaporkan dengan kode dan sebab UCI aslinya", async (t) => {
  const lama = globalThis.Worker;
  globalThis.Worker = WorkerUji;
  t.after(() => { globalThis.Worker = lama; });
  const engine = new EngineCatur();
  const siap = engine.mulai();
  const worker = engine.worker;
  const gagal = siap.then(() => null, (galat) => galat);
  engine.terima("info string ERROR: failed to download eval file");
  const galat = await gagal;
  assert.match(galat.message, /gagal memuat NNUE \(eval file\)/);
  assert.match(galat.message, /failed to download eval file/);
  assert.equal(galat.code, "ENGINE_NNUE_GAGAL");
  assert.equal(worker.terminated, true);
  assert.equal(engine.worker, null);
});
