import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { existsSync, readFileSync } from "node:fs";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";
const muat = buatPemuatJsx({ "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children } });

test("empat ikon navigasi bersama diekspor terpisah dengan props SVG yang dapat dipakai ulang", () => {
  const publik = muat("src/components/svg/index.js");
  for (const [arah, nama] of [["start", "IkonAwalPartai"], ["left", "IkonLangkahMundur"], ["right", "IkonLangkahMaju"], ["end", "IkonAkhirPartai"]]) {
    const Ikon = muat(`src/components/svg/navigasi/${nama}.jsx`).default;
    assert.strictEqual(publik[nama], Ikon);
    const view = TestRenderer.create(React.createElement(Ikon));
    const svg = () => view.root.findByType("svg");
    assert.equal(svg().props["data-glyph"], `arrow-chevron-${arah}`);
    assert.equal(svg().props.viewBox, "0 0 24 24");
    assert.equal(svg().props["aria-hidden"], true);
    assert.equal(svg().props.id, undefined);
    assert.equal(svg().props.className, "h-6 w-6");
    assert.equal(svg().props.fill, "currentColor");
    assert.ok(view.root.findByType("path").props.d.length > 100);
    let klik = 0;
    view.update(React.createElement(Ikon, { className: "h-4 w-4", ariaLabel: "Navigasi", width: 16, onClick: () => { klik++; } }));
    assert.equal(svg().props.className, "h-4 w-4");
    assert.equal(svg().props.width, 16);
    assert.equal(svg().props["aria-label"], "Navigasi");
    assert.equal(svg().props["aria-hidden"], undefined);
    svg().props.onClick();
    assert.equal(klik, 1);
    view.unmount();
  }
});


test("ikon navigasi lama beserta adaptor dan ekspornya telah dihapus", () => {
  for (const file of [
    "src/components/svg/navigasi/IkonNavigasiLangkah.jsx",
    "src/halaman/Analisa/komponen/menu/analysis/ikon/NextMove.jsx",
    "src/halaman/Analisa/komponen/menu/analysis/ikon/SkipGame.jsx",
    "src/halaman/Analisa/komponen/svg/nextMove.jsx",
    "src/halaman/Analisa/komponen/svg/skipGame.jsx",
  ]) assert.equal(existsSync(new URL(`../${file}`, import.meta.url)), false, file);
  const publik = muat("src/components/svg/index.js");
  assert.equal("IkonNavigasiLangkah" in publik, false);
  assert.deepEqual(Object.keys(muat("src/halaman/Analisa/komponen/menu/analysis/ikon/index.js")).sort(), ["Pause", "Play"]);
});

test("Analisa, Papan Analisis dan Teka-Teki memakai keempat ikon pusat", () => {
  for (const file of [
    "src/halaman/Analisa/komponen/menu/analysis/gameButtons.jsx",
    "src/halaman/PapanAnalisis/komponen/notasi/PanelNotasi.jsx",
    "src/halaman/TekaTeki/komponen/riwayatLangkah.jsx",
  ]) {
    const isi = readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
    assert.match(isi, /components\/svg\/index\.js/);
    for (const nama of ["IkonAwalPartai", "IkonLangkahMundur", "IkonLangkahMaju", "IkonAkhirPartai"]) assert.ok(isi.includes(nama), `${file}: ${nama}`);
    assert.doesNotMatch(isi, /Chevrons?Left|Chevrons?Right|IkonNavigasiLangkah|NextMove|SkipGame/);
  }
});

test("navigasi Teka-Teki mempertahankan urutan ikon, handler dan batas langkah", () => {
  const Riwayat = muat("src/halaman/TekaTeki/komponen/riwayatLangkah.jsx").default;
  const calls = [];
  const jejak = [{}, { san: "e4", nomor: 1, warna: "w" }, { san: "e5", nomor: 1, warna: "b" }];
  const props = { t: (k) => k, jejak, tinjau: 0, onNavigasi: (k) => calls.push(k), onTinjau() {} };
  const view = TestRenderer.create(React.createElement(Riwayat, props));
  const keys = ["awal", "sebelum", "berikut", "akhir"];
  const glyphs = ["start", "left", "right", "end"];
  for (const tinjau of [0, 1, 2]) {
    view.update(React.createElement(Riwayat, { ...props, tinjau }));
    for (let i = 0; i < keys.length; i++) {
      const button = view.root.findByProps({ "aria-label": `tekaTeki.langkah.${keys[i]}` });
      assert.equal(button.findByType("svg").props["data-glyph"], `arrow-chevron-${glyphs[i]}`);
      assert.equal(button.props.disabled, i < 2 ? tinjau === 0 : tinjau === 2);
      if (!button.props.disabled) { button.props.onClick(); assert.equal(calls.at(-1), keys[i]); }
    }
  }
  view.unmount();
});
