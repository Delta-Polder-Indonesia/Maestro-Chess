import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { runInThisContext } from "node:vm";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import ts from "typescript";
import { indexedDB, IDBKeyRange } from "fake-indexeddb";
import { storageMemori } from "./bantuStorage.mjs";

// Satu proses dan dua komponen; bukan dua tab/browser yang sebenarnya.
const storage = storageMemori();
globalThis.localStorage = storage;
globalThis.window = { indexedDB, addEventListener() {}, removeEventListener() {} };
globalThis.IDBKeyRange = IDBKeyRange;
const migrasi = await import("../src/halaman/Analisa/database/migrasi.js");
const require = createRequire(import.meta.url);
const file = new URL("../src/components/koleksi/StatusPemulihan.jsx", import.meta.url);
const js = ts.transpileModule(readFileSync(file, "utf8"), { fileName: file.pathname, compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const modul = { exports: {} };
runInThisContext(`(function(require, module, exports) {\n${js}\n})`)((id) => {
  if (["react", "react/jsx-runtime"].includes(id)) return require(id);
  if (id === "../../lib/i18n.jsx") return { useI18n: () => ({ t: (key) => key }) };
  if (id === "../../modul/koleksi/pemulihan.js") return migrasi;
  throw new Error(`Unexpected dependency: ${id}`);
}, modul, modul.exports);
const Status = modul.exports.default;
const { act } = TestRenderer;

test("both status panels show pending recovery and one retry clears both", async (t) => {
  let renderer;
  await act(async () => { renderer = TestRenderer.create(React.createElement(React.Fragment, null, React.createElement(Status), React.createElement(Status))); });
  t.after(() => act(() => renderer.unmount()));
  const key = "maestro-analisa-db-snapshot-v2";
  const game = { id: "ui-status-game", koleksiId: "chessCom:ui", platform: "chessCom", username: "UI", pgn: "1. e4 *", timestamp: 1 };
  storage.setItem(key, JSON.stringify({ koleksi: [{ id: game.koleksiId }], partai: [game] }));
  const asli = storage.removeItem;
  storage.removeItem = function (k) { if (k === key) throw new DOMException("blocked", "SecurityError"); return asli.call(this, k); };
  t.after(() => { storage.removeItem = asli; });
  await act(async () => { assert.ok(await migrasi.bukaDB()); });
  const panels = () => renderer.root.findAllByProps({ "data-uji": "pemulihan-snapshot-tertunda" });
  assert.equal(panels().length, 2);
  assert.equal(panels()[0].props.role, "alert");
  assert.match(panels()[0].props.className, /border/);
  assert.equal(panels()[0].findByType("button").children[0], "analisa.basisData.cobaPemulihan");
  storage.removeItem = asli;
  await act(async () => { await panels()[0].findByType("button").props.onClick(); });
  assert.equal(panels().length, 0);
  assert.equal(await migrasi.cobaPemulihan(), "siap");
});
