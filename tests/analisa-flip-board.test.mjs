import assert from "node:assert/strict";
import test from "node:test";
import { flipBoard as langsung } from "../src/halaman/Analisa/komponen/game/util/flipBoard.js";
import { flipBoard as barrel } from "../src/halaman/Analisa/komponen/game/util/index.js";

test("flipBoard memakai identitas ekspor sama dan membalik baris serta papan di tempat", () => {
  assert.strictEqual(barrel, langsung);
  const pertama = ["a", "b", "c"];
  const kedua = ["d", "e", "f"];
  const papan = [pertama, kedua];
  assert.equal(barrel(papan), undefined);
  assert.strictEqual(papan[0], kedua);
  assert.strictEqual(papan[1], pertama);
  assert.deepEqual(pertama, ["c", "b", "a"]);
  assert.deepEqual(kedua, ["f", "e", "d"]);
  assert.equal(barrel(papan), undefined);
  assert.strictEqual(papan[0], pertama);
  assert.strictEqual(papan[1], kedua);
  assert.deepEqual(papan, [["a", "b", "c"], ["d", "e", "f"]]);
});

test("flipBoard mempertahankan perilaku input yang ada", () => {
  const kosong = [];
  assert.equal(barrel(kosong), undefined);
  assert.deepEqual(kosong, []);
  assert.throws(() => barrel(null), TypeError);
  assert.throws(() => barrel(undefined), TypeError);
  const awal = [1, 2];
  const tidakValid = [awal, null];
  assert.throws(() => barrel(tidakValid), TypeError);
  assert.deepEqual(awal, [2, 1]);
  assert.strictEqual(tidakValid[0], awal);
  assert.throws(() => barrel([Object.freeze([1, 2])]), TypeError);
});
