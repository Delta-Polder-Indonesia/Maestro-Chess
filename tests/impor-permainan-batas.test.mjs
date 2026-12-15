import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import * as legacy from "../src/halaman/Analisa/komponen/nav/validasiImpor.js";
import * as api from "../src/halaman/ImporPermainan/validasi.js";
import * as impl from "../src/halaman/ImporPermainan/logika/validasiImpor.js";

const names = ["BATAS_IMPOR", "KODE_GALAT", "ambilPgn", "galatImpor", "susunPgnDariTcn", "uraikanTautanPartai", "validasiFen", "validasiPgn"];
test("impor API dan shim lama meneruskan identitas ekspor yang sama", () => {
  assert.deepEqual(Object.keys(api).sort(), names.sort());
  assert.deepEqual(Object.keys(legacy).sort(), names.sort());
  for (const name of names) assert.equal(legacy[name], api[name], name);
  for (const name of names) assert.equal(impl[name], api[name], name);
});
test("layar lama meneruskan ke satu implementasi dan shell memakai fasad fitur", () => {
  const old = readFileSync(new URL("../src/halaman/Analisa/komponen/nav/layarImpor.jsx", import.meta.url), "utf8");
  const area = readFileSync(new URL("../src/halaman/Analisa/komponen/areaKerja.jsx", import.meta.url), "utf8");
  assert.match(old, /export\s*\{\s*default\s*\}\s*from\s*["']\.\.\/\.\.\/\.\.\/ImporPermainan\/ImporPermainan\.jsx["']/);
  assert.ok(area.includes('from "../../ImporPermainan/validasi.js"'));
  assert.ok(area.includes('import("../../ImporPermainan/ImporPermainan.jsx")'));
});
