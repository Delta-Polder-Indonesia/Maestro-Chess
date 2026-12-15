import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const muat = buatPemuatJsx({ "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children } });
const implementasi = muat("src/components/svg/catur/LencanaGelar.jsx");
const barrel = muat("src/components/svg/index.js");
const adaptor = muat("src/halaman/Analisa/komponen/LencanaGelar.jsx");

test("barrel SVG dan adaptor lama mengekspor lencana identik", () => {
  assert.deepEqual(Object.keys(implementasi), ["default"]);
  assert.deepEqual(Object.keys(adaptor), ["default"]);
  assert.strictEqual(barrel.LencanaGelar, implementasi.default);
  assert.strictEqual(adaptor.default, implementasi.default);
});

test("lencana menormalkan gelar, mempertahankan ARIA, ukuran dan warna", () => {
  for (const [gelar, label, fontSize] of [[" gm ", "GM", 140], ["wgm", "WGM", 112], ["abcd", "ABCD", 92]]) {
    const renderer = TestRenderer.create(React.createElement(barrel.LencanaGelar, { gelar, className: "kelas-uji" }));
    const svg = renderer.root.findByType("svg");
    assert.equal(svg.props.role, "img");
    assert.equal(svg.props["aria-label"], label);
    assert.equal(svg.props["data-gelar"], label);
    assert.equal(svg.props.className, "kelas-uji");
    assert.equal(svg.props.viewBox, "0 0 400 250");
    assert.equal(svg.findByType("title").children[0], label);
    assert.equal(svg.findByType("rect").props.fill, "#A62424");
    assert.equal(svg.findByType("text").props.fill, "#FFFFFF");
    assert.equal(svg.findByType("text").props.fontSize, fontSize);
    renderer.unmount();
  }
  for (const gelar of [null, undefined, "  "]) {
    const renderer = TestRenderer.create(React.createElement(barrel.LencanaGelar, { gelar }));
    assert.equal(renderer.toJSON(), null);
    renderer.unmount();
  }
  const renderer = TestRenderer.create(React.createElement(barrel.LencanaGelar, { gelar: "GM" }));
  assert.equal(renderer.root.findByType("svg").props.className, "h-[1.05rem] w-auto shrink-0");
  renderer.unmount();
});

test("nama papan Analisa dan kartu Wawasan memakai lencana nyata dari barrel", () => {
  const nol = () => null;
  const pemuat = buatPemuatJsx({
    "src/modul/profil/index.js": {
      urlBendera: () => null,
      useKartuPemain: () => ({ name: "Pemain", title: " wgm ", ratings: {} }),
      segarkanKartuPemain: async () => null,
    },
    "src/components/svg/ikon/profile.jsx": { default: nol },
    "src/halaman/Analisa/komponen/game/komponen/index.js": { CapturedPieces: nol },
    "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children },
  });
  const Nama = pemuat("src/halaman/Analisa/komponen/game/name.jsx").default;
  const Kartu = pemuat("src/halaman/Wawasan/komponen/kartuProfil.jsx").default;
  let nama;
  let kartu;
  TestRenderer.act(() => {
    nama = TestRenderer.create(React.createElement(Nama, { title: " gm ", white: true }, "Pemain"));
    kartu = TestRenderer.create(React.createElement(Kartu, { username: "pemain", platform: "chessCom", t: (k) => k, locale: "id" }));
  });
  assert.equal(nama.root.findByProps({ "data-uji": "lencana-gelar" }).props["aria-label"], "GM");
  assert.equal(kartu.root.findByProps({ "data-uji": "lencana-gelar" }).props["aria-label"], "WGM");
  TestRenderer.act(() => { nama.unmount(); kartu.unmount(); });
});
