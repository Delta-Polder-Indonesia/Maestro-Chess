import assert from "node:assert/strict";
import test from "node:test";
import { formatAdvantage as langsung } from "../src/halaman/Analisa/komponen/game/util/formatAdvantage.js";
import { formatAdvantage as barrel } from "../src/halaman/Analisa/komponen/game/util/index.js";

test("barrel meneruskan identitas formatAdvantage", () => {
  assert.strictEqual(barrel, langsung);
});

test("formatAdvantage mempertahankan tanda, nilai dan konversi JavaScript", () => {
  for (const [input, expected] of [[1, "+1"], [2.5, "+2.5"], [Infinity, "+Infinity"], [0, ""], [-0, ""], [-2, ""], [-Infinity, ""], [NaN, ""], [undefined, ""], [null, ""], ["02", "+02"], ["-3", ""], ["tidak-angka", ""], [true, "+true"], [false, ""], [1n, "+1"]]) {
    assert.equal(barrel(input), expected, String(input));
  }
  assert.throws(() => barrel(Symbol("nilai")), TypeError);
});
