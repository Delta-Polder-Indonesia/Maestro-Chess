import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInThisContext } from "node:vm";
import ts from "typescript";

test("adaptor layar Pengaturan meneruskan default tanpa duplikasi", () => {
  const isi = readFileSync(new URL("../src/halaman/Analisa/komponen/nav/layarPengaturan.jsx", import.meta.url), "utf8");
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
  const shell = readFileSync(new URL("../src/halaman/Analisa/komponen/areaKerja.jsx", import.meta.url), "utf8");
  assert.ok(shell.includes('import("../../Pengaturan/Pengaturan.jsx")'));
});
