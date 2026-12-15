import assert from "node:assert/strict";
import test from "node:test";
import { persenProgres } from "../src/halaman/Analisa/komponen/menu/loading/persenProgres.js";

import { persenProgres as implementasi } from "../src/halaman/Analisa/komponen/menu/loading/util/persenProgres.js";
import { persenProgres as barrel } from "../src/halaman/Analisa/komponen/menu/loading/util/index.js";

test("implementasi, barrel dan adaptor named beridentitas sama", () => {
  assert.strictEqual(barrel, implementasi);
  assert.strictEqual(persenProgres, implementasi);
});

test("persenProgres mempertahankan konversi, batas dan pembulatan", () => {
  for (const [input, hasil] of [[0, "0.0"], [100, "100.0"], [-4, "0.0"], [120, "100.0"], [42.25, "42.3"], [12.34, "12.3"], [" 18.75 ", "18.8"], ["", "0.0"], [null, "0.0"], [true, "1.0"], [undefined, "0.0"], [NaN, "0.0"], [Infinity, "0.0"], [-Infinity, "0.0"], ["bukan angka", "0.0"]]) {
    assert.equal(persenProgres(input), hasil, String(input));
  }
  assert.throws(() => persenProgres(Symbol("nilai")), TypeError);
});
