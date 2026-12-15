import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInThisContext } from "node:vm";
import ts from "typescript";
import * as lama from "../src/halaman/Analisa/komponen/nav/wawasan/opsiWawasan.js";
import * as baru from "../src/halaman/Wawasan/komponen/opsiWawasan.js";

test("adaptor opsi Wawasan mempertahankan seluruh identitas ekspor", () => {
  assert.deepEqual(Object.keys(lama).sort(), Object.keys(baru).sort());
  for (const key of Object.keys(baru)) assert.equal(lama[key], baru[key], key);
});
test("adaptor JSX meneruskan ekspor langsung ke satu implementasi", () => {
  const nama = ["layarWawasan", "distribusiHasil", "filterBar", "grafikTrenRating", "kartuAkurasi", "kartuPembukaan", "kartuProfil", "kpiGrid"];
  for (const n of nama) {
    const path = n === "layarWawasan" ? `../src/halaman/Analisa/komponen/nav/${n}.jsx` : `../src/halaman/Analisa/komponen/nav/wawasan/${n}.jsx`;
    const sumber = readFileSync(new URL(path, import.meta.url), "utf8").replace(/\r\n/g, "\n");
    const target = n === "layarWawasan" ? "../../../Wawasan/Wawasan.jsx" : `../../../../Wawasan/komponen/${n}.jsx`;
    assert.ok(sumber.includes(`from "${target}"`), n);
    const dummy = { default: () => {}, KartuPembukaanTeratas: () => {} };
    const output = ts.transpileModule(sumber, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
    const result = { exports: {} };
    runInThisContext(`(function(require, module, exports) {${output}\n})`)((id) => { assert.equal(id, target); return dummy; }, result, result.exports);
    assert.equal(result.exports.default, dummy.default, n);
    assert.deepEqual(Object.keys(result.exports).sort(), n === "kartuPembukaan" ? ["KartuPembukaanTeratas", "default"] : ["default"]);
    if (n === "kartuPembukaan") assert.equal(result.exports.KartuPembukaanTeratas, dummy.KartuPembukaanTeratas);
  }
  const area = readFileSync(new URL("../src/halaman/Analisa/komponen/areaKerja.jsx", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  assert.ok(area.includes('import("../../Wawasan/Wawasan.jsx")'));
});
