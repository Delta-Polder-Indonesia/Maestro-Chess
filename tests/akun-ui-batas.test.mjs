import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInThisContext } from "node:vm";
import ts from "typescript";

test("adaptor layar Akun meneruskan default langsung ke satu implementasi", () => {
  const teks = readFileSync(new URL("../src/halaman/Analisa/komponen/nav/layarAkun.jsx", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  assert.match(teks, /^\/\*[^\n]*\*\/\nexport \{ default \} from "\.\.\/\.\.\/\.\.\/Akun\/Akun\.jsx";\n$/);
  const asli = { default: () => {} };
  const hasil = { exports: {} };
  const kode = ts.transpileModule(teks, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  runInThisContext(`(function(require, module, exports) {${kode}\n})`)((id) => {
    assert.equal(id, "../../../Akun/Akun.jsx");
    return asli;
  }, hasil, hasil.exports);
  assert.deepEqual(Object.keys(hasil.exports), ["default"]);
  assert.equal(hasil.exports.default, asli.default);
  const shell = readFileSync(new URL("../src/halaman/Analisa/komponen/areaKerja.jsx", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  assert.ok(shell.includes('import("../../Akun/Akun.jsx")'));
});

test("adaptor komponen Akun meneruskan default tanpa menduplikasi implementasi", () => {
  for (const nama of ["DaftarAkun", "FormulirAkun", "KartuAkun", "PanelTarikPartai", "PemilihRentang"]) {
    const teks = readFileSync(new URL(`../src/halaman/Analisa/akun/${nama}.jsx`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
    const tujuan = `../../Akun/komponen/${nama}.jsx`;
    assert.equal(teks, `/* Adaptor kompatibilitas komponen Akun. */\nexport { default } from "${tujuan}";\n`);
    const asli = { default: () => {} };
    const hasil = { exports: {} };
    const kode = ts.transpileModule(teks, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
    runInThisContext(`(function(require, module, exports) {${kode}\n})`)((id) => { assert.equal(id, tujuan); return asli; }, hasil, hasil.exports);
    assert.deepEqual(Object.keys(hasil.exports), ["default"]);
    assert.equal(hasil.exports.default, asli.default, nama);
  }
  const entry = readFileSync(new URL("../src/halaman/Akun/Akun.jsx", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  assert.ok(entry.includes('from "./komponen/DaftarAkun.jsx"'));
  assert.ok(entry.includes('from "./komponen/PanelTarikPartai.jsx"'));
});
