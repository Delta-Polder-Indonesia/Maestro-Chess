import assert from "node:assert/strict";
import test from "node:test";
import { getSquareId as langsung } from "../src/halaman/Analisa/komponen/game/util/getSquareId.js";
import { getSquareId as barrel } from "../src/halaman/Analisa/komponen/game/util/index.js";

test("barrel ringan mengekspor fungsi yang sama untuk 64 kotak", () => {
  assert.strictEqual(barrel, langsung);
  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      assert.equal(barrel(col, row), `${"abcdefgh"[col]}${8 - row}`);
    }
  }
});

test("getSquareId mempertahankan konversi input dan batas yang ada", () => {
  assert.equal(barrel(-1, 8), "`0");
  assert.equal(barrel(8, -1), "i9");
  assert.equal(barrel(undefined, undefined), "\u0000NaN");
  assert.equal(barrel(null, null), "a8");
  assert.equal(barrel("1", "2"), "ϋ6");
  assert.equal(barrel(0.5, 1.5), "a6.5");
  assert.throws(() => barrel(Symbol(), 0), TypeError);
});
