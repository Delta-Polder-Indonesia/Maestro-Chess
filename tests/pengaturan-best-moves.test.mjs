// Pengunci penyatuan "Panah Berantai" (Consecutive Arrows) dan "Tujuan Bidak"
// (Piece Destinations) ke tab Pengaturan → Langkah: baris tampil, sakelar
// menulis localStorage lewat tulis() dan mengubah konteks preferensi.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { runInThisContext } from "node:vm";
import React from "react";
import TestRenderer from "react-test-renderer";
import ts from "typescript";
import { ConfigContext } from "../src/modul/sesi/configKonteks.js";

const require = createRequire(import.meta.url);
const { act } = TestRenderer;
const noop = () => {};

function kompilasi(path, dependencies) {
  const filename = new URL(path, import.meta.url);
  const out = ts.transpileModule(readFileSync(filename, "utf8"), {
    fileName: filename.pathname,
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const factory = runInThisContext(`(function (require, module, exports) {\n${out}\n})`);
  const result = { exports: {} };
  factory((id) => {
    if (id === "react" || id === "react/jsx-runtime") return require(id);
    if (id in dependencies) return dependencies[id];
    throw new Error(`Unexpected dependency: ${id}`);
  }, result, result.exports);
  return result.exports;
}

const BarisPengaturan = kompilasi("../src/halaman/Pengaturan/komponen/barisPengaturan.jsx", {}).default;
const SakelarPengaturan = kompilasi("../src/halaman/Pengaturan/komponen/sakelarPengaturan.jsx", {}).default;

test("tab Langkah menampilkan Panah Berantai & Tujuan Bidak dengan sakelar tersimpan", async () => {
  const tulisan = [];
  let ubahPanahBerantai, ubahTujuanBidak;
  const BestMoves = kompilasi("../src/halaman/Pengaturan/komponen/bestMoves.jsx", {
    "../../../components/svg/index.js": { PieceSVG: () => null },
    "../../../modul/sesi/preferensi.js": {
      ConfigContext,
      boardThemes: [{ kunci: "uji", white: "#ffffff", black: "#000000", highlight: "#ff0000" }],
      bacaTeks: () => "",
      tulis: (k, v) => tulisan.push([k, v]),
    },
    "../../../components/chess/index.js": { Arrow: () => null },
    "chess.js": { QUEEN: "q", WHITE: "w" },
    "../../../lib/i18n.jsx": { useI18n: () => ({ t: (k) => k }) },
    "./index.js": { BarisPengaturan, SakelarPengaturan },
    "../../../components/ui/index.js": { PilihRingkas: () => null },
  }).default;
  const nilai = {
    boardTheme: [0, noop],
    showArrows: [true, noop],
    arrowAfterMove: [true, noop],
    eraseArrowsOnClick: [true, noop],
    moveNotation: ["letters", noop],
    panahBerantai: [false, (v) => { ubahPanahBerantai = v; }],
    tujuanBidak: [true, (v) => { ubahTujuanBidak = v; }],
  };
  let renderer;
  await act(async () => {
    renderer = TestRenderer.create(React.createElement(ConfigContext.Provider, { value: nilai }, React.createElement(BestMoves, {})));
  });
  const sakelar = (label) => renderer.root.findAllByProps({ role: "switch", "aria-label": label });
  const panah = sakelar("analisa.pengaturan.panahBerantai");
  const tujuan = sakelar("analisa.pengaturan.tujuanBidak");
  assert.equal(panah.length, 1);
  assert.equal(tujuan.length, 1);
  assert.equal(panah[0].props["aria-checked"], false);
  assert.equal(tujuan[0].props["aria-checked"], true);
  await act(async () => { panah[0].props.onClick(); });
  assert.deepEqual(tulisan.at(-1), ["panahBerantai", "1"]);
  assert.equal(ubahPanahBerantai, true);
  await act(async () => { tujuan[0].props.onClick(); });
  assert.deepEqual(tulisan.at(-1), ["tujuanBidak", "0"]);
  assert.equal(ubahTujuanBidak, false);
  await act(async () => { renderer.unmount(); });
});
