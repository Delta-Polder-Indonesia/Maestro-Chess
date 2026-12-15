import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInThisContext } from "node:vm";
import ts from "typescript";

test("path lama Deteksi Engine meneruskan identitas default ke implementasi tunggal", () => {
  const daftar = [
    ["layarDeteksiEngine.jsx", "../../../DeteksiEngine/DeteksiEngine.jsx"],
    ["ringkasanAntiCheat.jsx", "../../../DeteksiEngine/komponen/ringkasanAntiCheat.jsx"],
    ["ringkasanSidikAlat.jsx", "../../../DeteksiEngine/komponen/ringkasanSidikAlat.jsx"],
  ];
  for (const [nama, tujuan] of daftar) {
    const teks = readFileSync(new URL(`../src/halaman/Analisa/komponen/nav/${nama}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
    assert.match(teks, /^\/\*[^\n]*\*\/\nexport \{ default \} from "[^"\n]+";\n$/);
    const hasil = { exports: {} };
    const asli = { default: () => {} };
    const js = ts.transpileModule(teks, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
    runInThisContext(`(function(require, module, exports) {${js}\n})`)((id) => { assert.equal(id, tujuan); return asli; }, hasil, hasil.exports);
    assert.deepEqual(Object.keys(hasil.exports), ["default"]);
    assert.equal(hasil.exports.default, asli.default);
  }
  const area = readFileSync(new URL("../src/halaman/Analisa/komponen/areaKerja.jsx", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  assert.ok(area.includes('import("../../DeteksiEngine/DeteksiEngine.jsx")'));
});
