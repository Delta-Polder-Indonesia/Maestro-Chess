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
  await assert.rejects(siap, /batas waktu/);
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
  await assert.rejects(engine.cari({ fen: "contoh" }), /tidak merespons/);
  assert.equal(worker.terminated, true);
  assert.equal(engine.worker, null);
});
