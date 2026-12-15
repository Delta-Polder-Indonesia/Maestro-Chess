import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const muat = buatPemuatJsx({ "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children } });
const implementasi = muat("src/components/svg/ikon/profile.jsx");
const barrel = muat("src/components/svg/index.js");
const adaptor = muat("src/halaman/Analisa/komponen/svg/profile.jsx");

test("implementasi, barrel dan adaptor Profile identik", () => {
  assert.deepEqual(Object.keys(implementasi), ["default"]);
  assert.deepEqual(Object.keys(adaptor), ["default"]);
  assert.strictEqual(barrel.Profile, implementasi.default);
  assert.strictEqual(adaptor.default, implementasi.default);
});

test("Profile mempertahankan SVG, ukuran dan prioritas kelas path", () => {
  const kasus = [
    [{}, undefined],
    [{ width: 25, height: 30, className: "cadangan" }, "cadangan"],
    [{ class: "utama", className: "cadangan" }, "utama"],
    [{ class: "", className: "cadangan" }, ""],
    [{ class: null, className: "cadangan" }, "cadangan"],
  ];
  let jalur;
  for (const [props, kelas] of kasus) {
    const view = TestRenderer.create(React.createElement(barrel.Profile, props));
    const svg = view.root.findByType("svg");
    assert.equal(svg.props.className, "scale-x-[1.15]");
    assert.equal(svg.props.width, props.width);
    assert.equal(svg.props.height, props.height);
    assert.equal(svg.props.version, "1.1");
    assert.equal(svg.props.id, "_x32_");
    assert.equal(svg.props.xmlns, "http://www.w3.org/2000/svg");
    assert.equal(svg.props.viewBox, "0 0 512 512");
    const path = svg.findByType("path");
    assert.equal(path.props.className, kelas);
    assert.match(path.props.d, /^M359\.51,367\.614/);
    assert.match(path.props.d, /359\.51,367\.614z$/);
    if (jalur === undefined) jalur = path.props.d;
    else assert.equal(path.props.d, jalur);
    view.unmount();
  }
});
