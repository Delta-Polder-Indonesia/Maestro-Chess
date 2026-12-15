import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const muat = buatPemuatJsx({ "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children } });
const implementasi = muat("src/components/svg/ikon/square-fill-plus.jsx");
const barrel = muat("src/components/svg/index.js");
const adaptor = muat("src/halaman/Analisa/komponen/svg/square-fill-plus.jsx");

test("implementasi, barrel dan adaptor SquareFillPlus identik", () => {
  assert.deepEqual(Object.keys(implementasi), ["default"]);
  assert.deepEqual(Object.keys(adaptor), ["default"]);
  assert.strictEqual(barrel.SquareFillPlus, implementasi.default);
  assert.strictEqual(adaptor.default, implementasi.default);
});

test("ikon menang mempertahankan bentuk, ukuran, warna, ARIA dan prioritas kelas", () => {
  const kasus = [[{}, 12, 12, ""], [{ width: 20, height: 30, className: "cadangan" }, 20, 30, "cadangan"], [{ width: 0, height: 0, class: "utama", className: "cadangan" }, 12, 12, "utama"], [{ class: "", className: "cadangan" }, 12, 12, "cadangan"]];
  for (const [props, width, height, kelas] of kasus) {
    const view = TestRenderer.create(React.createElement(barrel.SquareFillPlus, props));
    const svg = view.root.findByType("svg");
    assert.equal(svg.props.width, width);
    assert.equal(svg.props.height, height);
    assert.equal(svg.props.className, kelas);
    assert.equal(svg.props.viewBox, "0 0 24 24");
    assert.equal(svg.props.fill, "currentColor");
    assert.equal(svg.props.xmlns, "http://www.w3.org/2000/svg");
    assert.equal(svg.props["aria-hidden"], "true");
    assert.equal(svg.findAllByType("path").length, 1);
    if (Object.keys(props).length === 0) assert.equal(createHash("sha256").update(JSON.stringify(view.toJSON())).digest("hex"), "7ba9ffd6a1804d15e07786cc378ee5efbda22ce6ae8d99f11c5b40bfb7bf882f");
    view.unmount();
  }
});
