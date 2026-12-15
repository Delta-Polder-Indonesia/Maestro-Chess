import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const muat = buatPemuatJsx({ "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children } });
const implementasi = muat("src/components/svg/ikon/back.jsx");
const barrel = muat("src/components/svg/index.js");
const adaptor = muat("src/halaman/Analisa/komponen/svg/back.jsx");

test("barrel SVG dan adaptor lama mengekspor Back identik", () => {
  assert.deepEqual(Object.keys(implementasi), ["default"]);
  assert.deepEqual(Object.keys(adaptor), ["default"]);
  assert.strictEqual(barrel.Back, implementasi.default);
  assert.strictEqual(adaptor.default, implementasi.default);
});

test("Back mempertahankan bentuk, atribut, kelas dan ukuran", () => {
  for (const [props, kelas, ukuran] of [
    [{}, "h-6 w-10", undefined],
    [{ className: "kelas-uji", size: 24 }, "kelas-uji", 24],
    [{ size: 0 }, "h-6 w-10", undefined],
  ]) {
    const renderer = TestRenderer.create(React.createElement(barrel.Back, props));
    const svg = renderer.root.findByType("svg");
    assert.equal(svg.props.viewBox, "0 0 120 72");
    assert.equal(svg.props.fill, "currentColor");
    assert.equal(svg.props.xmlns, "http://www.w3.org/2000/svg");
    assert.equal(svg.props["aria-hidden"], "true");
    assert.equal(svg.props.className, kelas);
    assert.equal(svg.props.width, ukuran);
    assert.equal(svg.props.height, ukuran);
    assert.equal(svg.findByType("path").props.d, "M 41 11 L 54 11 L 37 24.5 L 78 24.5 A 19.5 19.5 0 0 1 78 63.5 L 39 63.5 L 51.5 53 L 78 53 A 9 9 0 0 0 78 35 L 37 35 L 54 48.5 L 41 48.5 L 18 29.75 Z");
    renderer.unmount();
  }
});
