import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";
import { createRequire } from "node:module";

const tooltip = ({ children }) => children;
const muat = buatPemuatJsx({
  "src/components/ui/tooltip.jsx": { TooltipLabel: tooltip },
  "src/halaman/PapanAnalisis/komponen/grafikLaporan.jsx": { default: () => null },
  "src/halaman/Analisa/mesin/engine.js": {},
}, { "lucide-react": createRequire(import.meta.url)("lucide-react") });
const { KATEGORI_REPORT } = muat("src/halaman/PapanAnalisis/logika/penilaianReport.js");
const Ikon = muat("src/components/svg/ikon/IkonKlasifikasiLangkah.jsx").default;
const Panel = muat("src/halaman/PapanAnalisis/komponen/analisis/PanelReport.jsx").default;
const berkas = ["Brilliant", "GreatMove", "BastMove", "Excellent", "Good", "BookMove", "Forced", "Inaccuracy", "Mistake", "Miss", "Blunder"];

test("setiap kategori report memakai aset unggahan yang sesuai dan tersedia", () => {
  assert.equal(KATEGORI_REPORT.length, berkas.length);
  for (const [i, kategori] of KATEGORI_REPORT.entries()) {
    const view = TestRenderer.create(React.createElement(Ikon, { kategori, label: `Label ${kategori}` }));
    const img = view.root.findByType("image");
    const svg = view.root.findByType("svg");
    assert.equal(img.props.href, `/images/Move_Classifications/${berkas[i]}.svg`);
    assert.equal(svg.props["aria-label"], `Label ${kategori}`);
    assert.equal(svg.props.width, 20);
    assert.equal(svg.props.height, 20);
    assert.ok(existsSync(`public${img.props.href}`));
    view.unmount();
  }
});

test("URL aset mendukung base path dan kategori tidak dikenal mempertahankan teks", () => {
  const sebelumnya = process.env.NEXT_PUBLIC_BASE_PATH;
  try {
    process.env.NEXT_PUBLIC_BASE_PATH = "/Maestro-Chess";
    const view = TestRenderer.create(React.createElement(Ikon, { kategori: "brilliant", label: "Brilian" }));
    assert.equal(view.root.findByType("image").props.href, "/Maestro-Chess/images/Move_Classifications/Brilliant.svg");
    view.update(React.createElement(Ikon, { kategori: "baru", label: "Kategori baru" }));
    assert.equal(view.root.findByType("span").children.join(""), "Kategori baru");
    view.unmount();
  } finally {
    if (sebelumnya === undefined) delete process.env.NEXT_PUBLIC_BASE_PATH;
    else process.env.NEXT_PUBLIC_BASE_PATH = sebelumnya;
  }
});

for (const tersedia of [false, true]) {
  test(`statistik mempertahankan angka, kategori, tooltip dan label aksesibel (${tersedia ? "hasil" : "kosong"})`, () => {
    const w = Object.fromEntries(KATEGORI_REPORT.map((k, i) => [k, i]));
    const b = Object.fromEntries(KATEGORI_REPORT.map((k, i) => [k, i + 1]));
    const view = TestRenderer.create(React.createElement(Panel, {
      laporanJalan: false, laporan: null, engineSiap: false, riwayat: [{}],
      label: (k) => k, keadaanLaporan: {}, akurasiLive: {}, setGrafik() {}, grafik: "cp", grafikLive: [],
      dataLaporan: tersedia ? { penilaian: [] } : null, indeks: 0, navigasi() {},
      statistikReport: { w, b }, labelPenilaian: (k) => `Label ${k}`, gaya: { tombol: "", kartu: "" },
    }));
    const tabel = view.root.findByProps({ "data-uji": "statistik-nag" });
    for (const [i, kategori] of KATEGORI_REPORT.entries()) {
      const row = tabel.findByProps({ "data-kategori": kategori });
      assert.match(row.props.className, /grid-cols-3/);
      assert.equal(row.children[0].children[0], tersedia ? String(i) : "—");
      assert.equal(row.children[2].children[0], tersedia ? String(i + 1) : "—");
      assert.equal(row.findByType("svg").props["aria-label"], `Label ${kategori}`);
      assert.equal(row.findByType(tooltip).props.label, `Label ${kategori}`);
      assert.equal(row.findByProps({ tabIndex: 0 }).type, "span");
    }
    view.unmount();
  });
}
