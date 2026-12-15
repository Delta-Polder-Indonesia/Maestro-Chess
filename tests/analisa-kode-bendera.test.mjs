import assert from "node:assert/strict";
import test from "node:test";
import { kodeBendera as langsung } from "../src/halaman/Analisa/komponen/game/util/kodeBendera.js";
import { kodeBendera as barrel } from "../src/halaman/Analisa/komponen/game/util/index.js";

test("barrel meneruskan identitas kodeBendera", () => {
  assert.strictEqual(barrel, langsung);
});

test("kode dua huruf, simbol lama, kosong dan input tidak valid tetap sama", () => {
  for (const [nilai, hasil] of [["ID", "id"], ["gB", "gb"], ["zz", "zz"], ["🇮🇩", "id"], ["🇺🇸", "us"], ["🇿🇿", "zz"], ["", null], [null, null], [undefined, null], [false, null], [0, null], [" id ", null], ["gb-eng", null], ["1a", null], ["🇮", null], ["🇮a", null], ["🏳️", null]]) {
    assert.equal(barrel(nilai), hasil, String(nilai));
  }
  assert.throws(() => barrel(42), TypeError);
});
