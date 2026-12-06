import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const muat = buatPemuatJsx({ "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children } });
const implementasi = muat("src/components/svg/ikon/check.jsx");
const barrel = muat("src/components/svg/index.js");
const adaptor = muat("src/halaman/Analisa/komponen/svg/check.jsx");

test("check SVG di implementasi, barrel dan adaptor identik", () => {
  assert.deepEqual(Object.keys(implementasi), ["default"]);
  assert.deepEqual(Object.keys(adaptor), ["default"]);
  assert.strictEqual(barrel.Check, implementasi.default);
  assert.strictEqual(adaptor.default, implementasi.default);
});

test("check mempertahankan bentuk, atribut, kelas default dan kelas kustom", () => {
  for (const [props, kelas] of [[{}, "h-3.5 w-3.5"], [{ className: "h-3 w-3" }, "h-3 w-3"]]) {
    const view = TestRenderer.create(React.createElement(barrel.Check, props));
    const svg = view.root.findByType("svg");
    assert.equal(svg.props.viewBox, "0 0 24 24");
    assert.equal(svg.props.fill, "none");
    assert.equal(svg.props.stroke, "currentColor");
    assert.equal(svg.props.strokeWidth, "2");
    assert.equal(svg.props.strokeLinecap, "round");
    assert.equal(svg.props.strokeLinejoin, "round");
    assert.equal(svg.props.xmlns, "http://www.w3.org/2000/svg");
    assert.equal(svg.props["aria-hidden"], "true");
    assert.equal(svg.props.className, kelas);
    assert.equal(svg.findByType("path").props.d, "M20 6 9 17l-5-5");
    view.unmount();
  }
});
