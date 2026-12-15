import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInThisContext } from "node:vm";
import ts from "typescript";

test("adaptor layar Pengaturan meneruskan default tanpa duplikasi", () => {
  const isi = readFileSync(new URL("../src/halaman/Analisa/komponen/nav/layarPengaturan.jsx", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  assert.match(isi, /^\/\*[^\n]*\*\/\nexport \{ default \} from "\.\.\/\.\.\/\.\.\/Pengaturan\/Pengaturan\.jsx";\n$/);
  const instance = { default: () => {} };
  const hasil = { exports: {} };
  const code = ts.transpileModule(isi, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  runInThisContext(`(function(require, module, exports) {${code}\n})`)((id) => {
    assert.equal(id, "../../../Pengaturan/Pengaturan.jsx");
    return instance;
  }, hasil, hasil.exports);
  assert.deepEqual(Object.keys(hasil.exports), ["default"]);
  assert.equal(hasil.exports.default, instance.default);
  const shell = readFileSync(new URL("../src/halaman/Analisa/komponen/areaKerja.jsx", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  assert.ok(shell.includes('import("../../Pengaturan/Pengaturan.jsx")'));
});

test("adaptor kontrol khusus dan katalog mempertahankan identitas ekspor", async () => {
  const lama = await import("../src/halaman/Analisa/komponen/pengaturan/katalogPengaturan.js");
  const baru = await import("../src/halaman/Pengaturan/komponen/katalogPengaturan.js");
  assert.deepEqual(Object.keys(lama).sort(), ["BARIS_STATIS", "GRUP_META", "TAB_META"]);
  for (const name of Object.keys(lama)) assert.equal(lama[name], baru[name], name);
  for (const nama of ["themes", "ratings", "moves", "tampilan", "langkah", "panah"]) {
    const teks = readFileSync(new URL(`../src/halaman/Analisa/komponen/pengaturan/${nama}.jsx`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
    const target = `../../../Pengaturan/komponen/${nama}.jsx`;
    const ekspor = nama === "ratings" ? "default, daftarRating" : "default";
    assert.equal(teks, `/* Adaptor kompatibilitas Pengaturan. */\nexport { ${ekspor} } from "${target}";\n`);
    const asli = { default: () => {}, daftarRating: [] };
    const hasil = { exports: {} };
    const kode = ts.transpileModule(teks, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
    runInThisContext(`(function(require, module, exports) {${kode}\n})`)((id) => { assert.equal(id, target); return asli; }, hasil, hasil.exports);
    assert.equal(hasil.exports.default, asli.default, nama);
    assert.deepEqual(Object.keys(hasil.exports).sort(), nama === "ratings" ? ["daftarRating", "default"] : ["default"]);
    if (nama === "ratings") assert.equal(hasil.exports.daftarRating, asli.daftarRating);
  }
});
