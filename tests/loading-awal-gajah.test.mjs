import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { runInThisContext } from "node:vm";
import test from "node:test";
import TestRenderer from "react-test-renderer";
import ts from "typescript";
import { berkasPublik } from "../src/lib/asets.js";

const require = createRequire(import.meta.url);
const kode = ts.transpileModule(readFileSync(new URL("../src/app/page.tsx", import.meta.url), "utf8"), {
  compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS },
}).outputText;
let loading;
const modul = { exports: {} };
runInThisContext(`(function(require, module, exports) { ${kode}\n})`)((id) => {
  if (id === "react/jsx-runtime") return require(id);
  if (id === "next/dynamic") return { __esModule: true, default: (_fn, opsi) => { loading = opsi.loading; return () => null; } };
  if (id === "../lib/asets.js") return { berkasPublik };
  throw new Error(`Dependensi tidak dikenal: ${id}`);
}, modul, modul.exports);

test("gambar gajah dekoratif berada di atas teks pemuatan pada root dan subpath", () => {
  const sebelumnya = process.env.NEXT_PUBLIC_BASE_PATH;
  try {
    for (const basis of ["", "/Maestro-Chess"]) {
      process.env.NEXT_PUBLIC_BASE_PATH = basis;
      const view = TestRenderer.create(loading());
      const main = view.toJSON();
      assert.equal(main.type, "main");
      assert.equal(main.children[0].type, "img");
      assert.equal(main.children[0].props.src, `${basis}/images/ikon-gajah.svg`);
      assert.equal(main.children[0].props.fetchPriority, "high");
      assert.equal(main.children[0].props.loading, "eager");
      assert.equal(main.children[0].props.width, 218);
      assert.equal(main.children[0].props.height, 218);
      assert.equal(main.children[0].props.alt, "");
      assert.equal(main.children[0].props["aria-hidden"], "true");
      assert.equal(main.children[1].type, "h1");
      assert.deepEqual(main.children[1].children, ["Memuat Maestro Chess…"]);
      view.unmount();
    }
  } finally {
    if (sebelumnya === undefined) delete process.env.NEXT_PUBLIC_BASE_PATH;
    else process.env.NEXT_PUBLIC_BASE_PATH = sebelumnya;
  }
  assert.match(readFileSync(new URL("../public/images/ikon-gajah.svg", import.meta.url), "utf8"), /<svg\b/);
});
