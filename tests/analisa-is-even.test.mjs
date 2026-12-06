import assert from "node:assert/strict";
import test from "node:test";
import { isEven as langsung } from "../src/halaman/Analisa/komponen/game/util/isEven.js";
import { isEven as barrel } from "../src/halaman/Analisa/komponen/game/util/index.js";

test("barrel meneruskan identitas isEven dan perilaku genap ganjil", () => {
  assert.strictEqual(barrel, langsung);
  for (const angka of [-8, -2, 0, 2, 8]) assert.equal(barrel(angka), true);
  for (const angka of [-7, -1, 1, 7, 0.5]) assert.equal(barrel(angka), false);
});

test("isEven mempertahankan konversi dan galat input", () => {
  assert.equal(barrel("2"), true);
  assert.equal(barrel("3"), false);
  assert.equal(barrel(""), true);
  assert.equal(barrel(null), true);
  assert.equal(barrel(undefined), false);
  assert.equal(barrel(NaN), false);
  assert.equal(barrel(Infinity), false);
  assert.equal(barrel(true), false);
  assert.throws(() => barrel(2n), TypeError);
  assert.throws(() => barrel(Symbol()), TypeError);
});
