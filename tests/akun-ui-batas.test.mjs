import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInThisContext } from "node:vm";
import ts from "typescript";

test("adaptor layar Akun meneruskan default langsung ke satu implementasi", () => {
  const teks = readFileSync(new URL("../src/halaman/Analisa/komponen/nav/layarAkun.jsx", import.meta.url), "utf8");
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
  const shell = readFileSync(new URL("../src/halaman/Analisa/komponen/areaKerja.jsx", import.meta.url), "utf8");
  assert.ok(shell.includes('import("../../Akun/Akun.jsx")'));
});
