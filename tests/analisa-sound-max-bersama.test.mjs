import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const muat = buatPemuatJsx({ "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children } });
const implementasi = muat("src/components/svg/ikon/soundMax.jsx");
const barrel = muat("src/components/svg/index.js");
const adaptor = muat("src/halaman/Analisa/komponen/svg/soundMax.jsx");

test("implementasi, barrel dan adaptor SoundMax identik", () => {
  assert.deepEqual(Object.keys(implementasi), ["default"]);
  assert.deepEqual(Object.keys(adaptor), ["default"]);
  assert.strictEqual(barrel.SoundMax, implementasi.default);
  assert.strictEqual(adaptor.default, implementasi.default);
});

test("SoundMax mempertahankan bentuk, ukuran dan display", () => {
  for (const [props, tampilan] of [[{ size: 35, display: true }, ""], [{ size: 20, display: false }, "none"], [{}, "none"]]) {
    const view = TestRenderer.create(React.createElement(barrel.SoundMax, props));
    const svg = view.root.findByType("svg");
    assert.equal(svg.props.width, props.size);
    assert.equal(svg.props.height, props.size);
    assert.equal(svg.props.style.display, tampilan);
    assert.equal(svg.props.viewBox, "0 0 24 24");
    assert.equal(svg.props.fill, "none");
    assert.equal(svg.props.xmlns, "http://www.w3.org/2000/svg");
    assert.deepEqual(svg.findAllByType("path").map((p) => p.props.fill), ["#ffffff", "#ffffff", "#ffffff"]);
    if (props.size === 35) assert.equal(createHash("sha256").update(JSON.stringify(view.toJSON())).digest("hex"), "f00446b03e82468d63f7ddc9b1a0968dc93510f4fdc0c0af4a00048c2b224a3b");
    view.unmount();
  }
});
