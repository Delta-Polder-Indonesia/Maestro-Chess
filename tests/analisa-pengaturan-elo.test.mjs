import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { runInThisContext } from "node:vm";
import React from "react";
import TestRenderer from "react-test-renderer";
import ts from "typescript";
import { AnalyzeContext } from "../src/halaman/Analisa/konteks/analyzeKonteks.js";

const require = createRequire(import.meta.url);
const { act } = TestRenderer;
const noop = () => {};

function kompilasi(path, dependencies) {
  const filename = new URL(path, import.meta.url);
  const compiled = ts.transpileModule(readFileSync(filename, "utf8"), {
    fileName: filename.pathname,
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const factory = runInThisContext(`(function (require, module, exports) {\n${compiled}\n})`);
  const hasil = { exports: {} };
  factory((id) => {
    if (id === "react" || id === "react/jsx-runtime") return require(id);
    if (id in dependencies) return dependencies[id];
    throw new Error(`Unexpected dependency: ${id}`);
  }, hasil, hasil.exports);
  return hasil.exports;
}

function muatKomponen(mesinSaatIni) {
  return kompilasi("../src/halaman/Analisa/komponen/pengaturan/mesin.jsx", {
    "../../../../lib/i18n.jsx": { useI18n: () => ({ t: (kunci) => kunci }) },
    "../../../../modul/analisis/mesin.js": { cariEngine: () => ({ id: "lite", label: "Lite", url: "/engine/lite.js" }) },
    "../../mesin/rentangElo.js": { RENTANG_ELO: { min: 1320, max: 3190, bawaan: 2000 } },
    "../../../../lib/asets.js": { gambar: (path) => path },
    "../../../../modul/sesi/mesin.js": { useMesin: () => mesinSaatIni() },
    "../../../../modul/sesi/analisa.js": { AnalyzeContext },
    "../../../../modul/sesi/preferensi.js": { tulis: noop },
    "../Gambar.jsx": { default: () => null },
    "./pilihRingkas.jsx": { default: () => null },
  }).default;
}

async function render(opsiAwal) {
  const PengaturanMesin = muatKomponen(() => mesin);
  let mesin;
  let renderer;
  function Harness() {
    const [opsi, setOpsi] = React.useState(opsiAwal);
    mesin = {
      idEngine: "lite", status: "mati", galat: "", didukung: true,
      siapkan: noop, setop: noop, gantiEngine: noop,
      opsi, opsiBawaan: { hash: 32, nodes: 250000 },
      ubahOpsi: (patch) => setOpsi((lama) => ({ ...lama, ...patch })),
    };
    return React.createElement(AnalyzeContext.Provider, {
      value: { depth: [8, noop], analyzeController: [new AbortController(), noop] },
    }, React.createElement(PengaturanMesin));
  }
  await act(async () => { renderer = TestRenderer.create(React.createElement(Harness)); });
  const input = () => renderer.root.findAllByType("input").find((node) => node.props.min === 1320);
  const kotakCentang = () => renderer.root.findAllByType("input").find((node) => node.props.type === "checkbox");
  const tombol = (kunci) => renderer.root
    .findAllByProps({ "data-stepper": "true" })
    .find((node) => node.props["aria-label"] === kunci);
  return { renderer, input, kotakCentang, tombol };
}

test("Elo chevrons step by 10 and clamp to the UCI_Elo range", async () => {
  const { renderer, input, kotakCentang, tombol } = await render({ limitStrength: true, elo: 2000, hash: 32, mode: "kedalaman" });
  assert.equal(kotakCentang().props.checked, true);
  assert.equal(input().props.value, "2000");
  await act(async () => { tombol("analisa.pengaturan.naikkan").props.onClick(); });
  assert.equal(input().props.value, "2010");
  await act(async () => { tombol("analisa.pengaturan.turunkan").props.onClick(); });
  assert.equal(input().props.value, "2000");

  const atas = await render({ limitStrength: true, elo: 3190, hash: 32, mode: "kedalaman" });
  await act(async () => { atas.tombol("analisa.pengaturan.naikkan").props.onClick(); });
  assert.equal(atas.input().props.value, "3190");
  await act(async () => { renderer.unmount(); atas.renderer.unmount(); });
});

test("Elo checkbox enables the input and chevrons when turned on", async () => {
  const { renderer, input, kotakCentang, tombol } = await render({ limitStrength: false, elo: 2000, hash: 32, mode: "kedalaman" });
  assert.equal(kotakCentang().props.checked, false);
  assert.equal(input().props.disabled, true);
  assert.equal(tombol("analisa.pengaturan.naikkan").props.disabled, true);
  assert.equal(tombol("analisa.pengaturan.turunkan").props.disabled, true);

  await act(async () => { kotakCentang().props.onChange({ target: { checked: true } }); });
  assert.equal(kotakCentang().props.checked, true);
  assert.equal(input().props.disabled, false);
  assert.equal(tombol("analisa.pengaturan.naikkan").props.disabled, false);
  assert.equal(tombol("analisa.pengaturan.turunkan").props.disabled, false);
  await act(async () => { renderer.unmount(); });
});
