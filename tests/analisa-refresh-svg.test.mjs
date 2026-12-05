import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const muat = buatPemuatJsx({ "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children } });
const implementasi = muat("src/components/svg/ikon/refresh.jsx");
const barrel = muat("src/components/svg/index.js");
const adaptor = muat("src/halaman/Analisa/komponen/svg/refresh.jsx");

test("refresh SVG mempunyai identitas yang sama pada implementasi, barrel, dan adaptor", () => {
  assert.deepEqual(Object.keys(implementasi), ["default"]);
  assert.deepEqual(Object.keys(adaptor), ["default"]);
  assert.strictEqual(barrel.Refresh, implementasi.default);
  assert.strictEqual(adaptor.default, implementasi.default);
});

test("refresh mempertahankan atribut, bentuk dan kelas", () => {
  for (const [props, kelas] of [[{}, "h-3.5 w-3.5"], [{ className: "h-4 w-4 animate-spin" }, "h-4 w-4 animate-spin"]]) {
    const renderer = TestRenderer.create(React.createElement(barrel.Refresh, props));
    const svg = renderer.root.findByType("svg");
    assert.equal(svg.props.viewBox, "0 0 24 24");
    assert.equal(svg.props.fill, "none");
    assert.equal(svg.props.stroke, "currentColor");
    assert.equal(svg.props.strokeWidth, "2");
    assert.equal(svg.props.strokeLinecap, "round");
    assert.equal(svg.props.strokeLinejoin, "round");
    assert.equal(svg.props.xmlns, "http://www.w3.org/2000/svg");
    assert.equal(svg.props["aria-hidden"], "true");
    assert.equal(svg.props.className, kelas);
    assert.deepEqual(svg.findAllByType("polyline").map((n) => n.props.points), ["23 4 23 10 17 10", "1 20 1 14 7 14"]);
    assert.equal(svg.findByType("path").props.d, "M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15");
    renderer.unmount();
  }
});

test("kartu Wawasan mempertahankan ukuran dan animasi selama refresh", async () => {
  let selesai;
  const pending = new Promise((resolve) => { selesai = resolve; });
  const pemuat = buatPemuatJsx({
    "src/modul/profil/index.js": {
      urlBendera: () => null,
      useKartuPemain: () => ({ name: "Pemain", ratings: {} }),
      segarkanKartuPemain: () => pending,
    },
    "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children },
  });
  const Kartu = pemuat("src/halaman/Wawasan/komponen/kartuProfil.jsx").default;
  let renderer;
  await TestRenderer.act(async () => {
    renderer = TestRenderer.create(React.createElement(Kartu, { username: "pemain", platform: "chessCom", t: (k) => k, locale: "id" }));
  });
  const tombol = () => renderer.root.findByProps({ "data-uji": "wawasan-profil-refresh" });
  const ikon = () => tombol().findByType("svg");
  assert.equal(ikon().props.className, "h-4 w-4 ");
  assert.equal(tombol().props["aria-busy"], false);
  let operasi;
  TestRenderer.act(() => { operasi = tombol().props.onClick(); });
  assert.equal(ikon().props.className, "h-4 w-4 animate-spin");
  assert.equal(tombol().props["aria-busy"], true);
  assert.equal(tombol().props.disabled, true);
  await TestRenderer.act(async () => { selesai(null); await operasi; });
  assert.equal(ikon().props.className, "h-4 w-4 ");
  assert.equal(tombol().props["aria-busy"], false);
  TestRenderer.act(() => renderer.unmount());
});
