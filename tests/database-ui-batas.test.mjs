import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInThisContext } from "node:vm";
import ts from "typescript";

test("adaptor Database meneruskan entry yang sama tanpa cache duplikat", () => {
  const teks = readFileSync(new URL("../src/halaman/Analisa/komponen/nav/layarDatabase.jsx", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  assert.match(teks, /^\/\*[^\n]*\*\/\nexport \{ default \} from "\.\.\/\.\.\/\.\.\/Database\/Database\.jsx";\n$/);
  const asli = { default: () => {} };
  const hasil = { exports: {} };
  const kode = ts.transpileModule(teks, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  runInThisContext(`(function(require, module, exports) {${kode}\n})`)((id) => {
    assert.equal(id, "../../../Database/Database.jsx");
    return asli;
  }, hasil, hasil.exports);
  assert.deepEqual(Object.keys(hasil.exports), ["default"]);
  assert.equal(hasil.exports.default, asli.default);
  const shell = readFileSync(new URL("../src/halaman/Analisa/komponen/areaKerja.jsx", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  assert.ok(shell.includes('import("../../Database/Database.jsx")'));
  const entry = readFileSync(new URL("../src/halaman/Database/Database.jsx", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  for (const nama of ["cacheRingkasan", "modeTersimpan", "tampilanTersimpan", "rekapPemainCache", "rekapEventCache", "cacheTabelPartai"]) {
    assert.match(entry, new RegExp(`(?:let|const) ${nama}\\b`), nama);
    assert.ok(!teks.includes(nama), nama);
  }
});

test("adaptor komponen Database meneruskan ekspor dan identitas tanpa implementasi salinan", async () => {
  const lama = await import("../src/halaman/Analisa/komponen/nav/database/formatDatabase.js");
  const baru = await import("../src/halaman/Database/komponen/formatDatabase.js");
  const namaFormat = ["BARIS_PER_HALAMAN", "BIRU", "JUMLAH_BARIS_SKELETON", "LEBAR_JENDELA_HALAMAN", "TINGGI_BARIS", "daftarHalaman", "formatTanggal", "formatUkuran", "statusHasil"];
  assert.deepEqual(Object.keys(lama).sort(), namaFormat.sort());
  for (const nama of namaFormat) assert.equal(lama[nama], baru[nama], nama);
  const entries = {
    "dialogDatabase.jsx": ["default"],
    "kolomKoleksi.jsx": ["default"],
    "panelRingkasanDatabase.jsx": ["default"],
    "panelTabelData.jsx": ["default"],
    "toolbarTabel.jsx": ["default"],
    "ikonDatabase.jsx": ["IkonSearch", "IkonSort"],
    "tabelRingkasan.jsx": ["TabelRingkasan"],
    "tabelPartai.jsx": ["DropdownPilih", "BarisSkeleton", "HeaderTabel", "BarisPartai", "HeaderKolom", "MenuKolom"],
  };
  for (const [file, names] of Object.entries(entries)) {
    const teks = readFileSync(new URL(`../src/halaman/Analisa/komponen/nav/database/${file}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
    const tujuan = `../../../../Database/komponen/${file}`;
    const bentuk = names[0] === "default" ? "export { default }" : "export *";
    assert.equal(teks, `/* Adaptor kompatibilitas komponen Database. */\n${bentuk} from "${tujuan}";\n`);
    const asli = Object.fromEntries(names.map((name) => [name, () => {}]));
    const hasil = { exports: {} };
    const js = ts.transpileModule(teks, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
    runInThisContext(`(function(require, module, exports) {${js}\n})`)((id) => { assert.equal(id, tujuan); return asli; }, hasil, hasil.exports);
    assert.deepEqual(Object.keys(hasil.exports).sort(), [...names].sort(), file);
    for (const name of names) assert.equal(hasil.exports[name], asli[name], `${file}: ${name}`);
  }
});
