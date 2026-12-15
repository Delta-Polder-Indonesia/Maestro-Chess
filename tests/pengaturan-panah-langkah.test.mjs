// Pengunci tab Pengaturan → Panah & Langkah: baris tampil, sakelar menulis
// localStorage lewat tulis() dan mengubah konteks preferensi.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { runInThisContext } from "node:vm";
import React from "react";
import TestRenderer from "react-test-renderer";
import ts from "typescript";
import { ConfigContext } from "../src/modul/sesi/configKonteks.js";
import { analisa as terjemahanId } from "../src/lib/terjemahan/id/analisa.js";
import { analisa as terjemahanEn } from "../src/lib/terjemahan/en/analisa.js";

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

test("Move Feedback memakai label terjemahan dan deskripsi petak tujuan legal", () => {
  assert.equal(terjemahanEn.pengaturan.tujuanBidak, "Move Feedback");
  assert.equal(terjemahanId.pengaturan.tujuanBidak, "Umpan Balik Langkah");
  assert.equal(terjemahanEn.pengaturan.deskripsi.tujuanBidak, "Show legal destination squares for each piece.");
  assert.equal(terjemahanId.pengaturan.deskripsi.tujuanBidak, "Tampilkan petak tujuan legal untuk setiap bidak.");
});

test("tab Panah menampilkan lima perilaku panah dengan sakelar tersimpan", async () => {
  const tulisan = [];
  let ubahPanahBerantai, ubahPanahBalasan, ubahHapusPanah;
  const Panah = kompilasi("../src/halaman/Pengaturan/komponen/panah.jsx", {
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
  }).default;
  const nilai = {
    boardTheme: [0, noop],
    showArrows: [true, noop],
    arrowAfterMove: [true, noop],
    eraseArrowsOnClick: [true, (v) => { ubahHapusPanah = v; }],
    panahBerantai: [false, (v) => { ubahPanahBerantai = v; }],
    panahBalasan: [true, (v) => { ubahPanahBalasan = v; }],
  };
  let renderer;
  await act(async () => {
    renderer = TestRenderer.create(React.createElement(ConfigContext.Provider, { value: nilai }, React.createElement(Panah, {})));
  });
  const sakelar = (label) => renderer.root.findAllByProps({ role: "switch", "aria-label": label });
  for (const label of ["analisa.pengaturan.tampilPanah", "analisa.pengaturan.panahSetelahLangkah", "analisa.pengaturan.hapusPanahKlik", "analisa.pengaturan.panahBerantai", "analisa.pengaturan.panahBalasan"]) {
    assert.equal(sakelar(label).length, 1, label);
  }
  await act(async () => { sakelar("analisa.pengaturan.hapusPanahKlik")[0].props.onClick(); });
  assert.deepEqual(tulisan.at(-1), ["eraseArrowsOnClick", "0"]);
  assert.equal(ubahHapusPanah, false);
  await act(async () => { sakelar("analisa.pengaturan.panahBerantai")[0].props.onClick(); });
  assert.deepEqual(tulisan.at(-1), ["panahBerantai", "1"]);
  assert.equal(ubahPanahBerantai, true);
  await act(async () => { sakelar("analisa.pengaturan.panahBalasan")[0].props.onClick(); });
  assert.deepEqual(tulisan.at(-1), ["panahBalasan", "0"]);
  assert.equal(ubahPanahBalasan, false);
  await act(async () => { renderer.unmount(); });
});

test("tab Langkah menampilkan notasi & Move Feedback dengan sakelar tersimpan", async () => {
  const tulisan = [];
  let ubahTujuanBidak;
  const Langkah = kompilasi("../src/halaman/Pengaturan/komponen/langkah.jsx", {
    "../../../modul/sesi/preferensi.js": {
      ConfigContext,
      tulis: (k, v) => tulisan.push([k, v]),
    },
    "../../../lib/i18n.jsx": { useI18n: () => ({ t: (k) => k }) },
    "./index.js": { BarisPengaturan, SakelarPengaturan },
    "../../../components/ui/index.js": { PilihRingkas: () => null },
  }).default;
  const nilai = {
    moveNotation: ["letters", noop],
    tujuanBidak: [true, (v) => { ubahTujuanBidak = v; }],
  };
  let renderer;
  await act(async () => {
    renderer = TestRenderer.create(React.createElement(ConfigContext.Provider, { value: nilai }, React.createElement(Langkah, {})));
  });
  const tujuan = renderer.root.findAllByProps({ role: "switch", "aria-label": "analisa.pengaturan.tujuanBidak" });
  assert.equal(tujuan.length, 1);
  assert.equal(tujuan[0].props["aria-checked"], true);
  await act(async () => { tujuan[0].props.onClick(); });
  assert.deepEqual(tulisan.at(-1), ["tujuanBidak", "0"]);
  assert.equal(ubahTujuanBidak, false);
  await act(async () => { renderer.unmount(); });
});
