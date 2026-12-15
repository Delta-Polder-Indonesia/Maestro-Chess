import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import * as icons from "lucide-react";
import { riwayatDariPgn } from "../src/halaman/PapanAnalisis/posisi.js";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const kosong = () => null;
const muatIkon = buatPemuatJsx({ "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children } });
const IkonBalikPapan = muatIkon("src/components/svg/ikon/IkonBalikPapan.jsx").default;
const IkonMagnifierChecker = muatIkon("src/components/svg/ikon/IkonMagnifierChecker.jsx").default;
const barrel = muatIkon("src/components/svg/index.js");
const PATH = "m18 8.13c0-1.6-.53-2.13-2.13-2.13h-2.43c-1.03 0-1.43-.4-1.43-1.43v-.13c0-1.03.4-1.43 1.43-1.43h2.23c4 0 5.33 1.33 5.33 5.33v8.83h-3zm-7.43 12.87h-2.23c-4 0-5.33-1.33-5.33-5.33v-8.83h3v9.03c0 1.6.53 2.13 2.13 2.13h2.43c1.03 0 1.43.4 1.43 1.43v.13c0 1.03-.4 1.43-1.43 1.43zm-10.14-15.17 3.2-4.07c.67-.83 1.13-.83 1.8 0l3.2 4.1c.57.7.33 1.13-.57 1.13h-7.07c-.93 0-1.13-.43-.57-1.17zm23.14 12.34-3.2 4.07c-.67.83-1.13.83-1.8 0l-3.2-4.1c-.57-.7-.33-1.13.57-1.13h7.07c.93 0 1.13-.43.57-1.17zm0 0";

test("ikon Balik papan memakai glyph SVG yang diminta dan diekspor dari barrel pusat", () => {
  assert.strictEqual(barrel.IkonBalikPapan, IkonBalikPapan);
  const view = TestRenderer.create(React.createElement(barrel.IkonBalikPapan));
  const svg = view.root.findByType("svg");
  assert.equal(svg.props.viewBox, "0 0 24 24");
  assert.equal(svg.props.width, 16);
  assert.equal(svg.props.height, 16);
  assert.equal(svg.props["data-glyph"], "arrow-triangle-flip-vertical");
  assert.equal(svg.props.fill, "currentColor");
  assert.equal(svg.props.xmlns, "http://www.w3.org/2000/svg");
  assert.equal(svg.props["aria-hidden"], "true");
  assert.equal(svg.findByType("path").props.d, PATH);
  view.unmount();
});

test("toolbar Papan Analisis menggunakan Ikon Balik papan 16 px dan mempertahankan aksinya", () => {
  let jumlahBalik = 0;
  const muatPanel = buatPemuatJsx({
    "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children },
    "src/components/svg/index.js": {
      PieceSVG: kosong,
      IkonAwalPartai: kosong,
      IkonLangkahMundur: kosong,
      IkonLangkahMaju: kosong,
      IkonAkhirPartai: kosong,
      IkonResetPapan: IkonMagnifierChecker,
      IkonMagnifierChecker,
      IkonBalikPapan,
      IkonHandPawn: kosong,
      IkonClipboard: buatPemuatJsx()("src/components/svg/ikon/IkonClipboard.jsx").default, IkonDocumentBookPawn: kosong,
    },
  }, { "react-dom": { createPortal: (node) => node }, "lucide-react": icons });
  const PanelNotasi = muatPanel("src/halaman/PapanAnalisis/komponen/notasi/PanelNotasi.jsx").default;
  const view = TestRenderer.create(React.createElement(PanelNotasi, {
    riwayat: riwayatDariPgn("1. e4 *"),
    indeks: 1,
    navigasi() {},
    balik: () => { jumlahBalik++; },
    label: (kunci) => kunci,
    labelPenilaian: (kunci) => kunci,
    gaya: { ikon: "tombol-ikon", navTombol: "tombol-nav" },
  }));
  const tombol = view.root.findByProps({ "aria-label": "balik" });
  assert.equal(tombol.findByType("svg").props["data-glyph"], "arrow-triangle-flip-vertical");
  assert.equal(tombol.findByType("svg").props.width, 16);
  assert.equal(tombol.findByType("svg").props.height, 16);
  tombol.props.onClick();
  assert.equal(jumlahBalik, 1);
  view.unmount();
});
