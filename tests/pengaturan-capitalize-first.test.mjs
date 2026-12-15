import test from "node:test";
import assert from "node:assert/strict";
import { capitalizeFirst as langsung } from "../src/halaman/Pengaturan/komponen/util/capitalizeFirst.js";
import { capitalizeFirst as barrel } from "../src/halaman/Pengaturan/komponen/util/index.js";
import { capitalizeFirst as kompatibilitas } from "../src/halaman/Analisa/komponen/menu/analyze/selectChessComData.js";

test("barrel dan ekspor kompatibilitas merujuk fungsi yang sama", () => {
  assert.strictEqual(barrel, langsung);
  assert.strictEqual(kompatibilitas, langsung);
});

test("capitalizeFirst mempertahankan kapitalisasi dan perilaku input kosong", () => {
  assert.equal(langsung("bRILLIANT"), "Brilliant");
  assert.equal(langsung("GREAT"), "Great");
  assert.equal(langsung("x"), "X");
  assert.throws(() => langsung(""), TypeError);
});
