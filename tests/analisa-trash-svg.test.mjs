import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const muat = buatPemuatJsx({ "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children } });
const implementasi = muat("src/components/svg/ikon/trash.jsx");
const barrel = muat("src/components/svg/index.js");
const adaptor = muat("src/halaman/Analisa/komponen/svg/trash.jsx");

test("implementasi, barrel dan adaptor Trash identik; IkonSampah terpisah", () => {
  assert.deepEqual(Object.keys(implementasi), ["default"]);
  assert.deepEqual(Object.keys(adaptor), ["default"]);
  assert.strictEqual(barrel.Trash, implementasi.default);
  assert.strictEqual(adaptor.default, implementasi.default);
  assert.notStrictEqual(barrel.Trash, barrel.IkonSampah);
});

test("Trash mempertahankan bentuk, atribut dan kelas SVG", () => {
  for (const [props, kelas] of [[{}, "h-3.5 w-3.5"], [{ className: "kelas-uji" }, "kelas-uji"]]) {
    const view = TestRenderer.create(React.createElement(barrel.Trash, props));
    const svg = view.root.findByType("svg");
    assert.equal(svg.props.viewBox, "0 0 24 24");
    assert.equal(svg.props.fill, "none");
    assert.equal(svg.props.stroke, "currentColor");
    assert.equal(svg.props.strokeWidth, "2");
    assert.equal(svg.props.strokeLinecap, "round");
    assert.equal(svg.props.strokeLinejoin, "round");
    assert.equal(svg.props.className, kelas);
    assert.equal(svg.props.xmlns, "http://www.w3.org/2000/svg");
    assert.equal(svg.props["aria-hidden"], "true");
    assert.equal(svg.findByType("polyline").props.points, "3 6 5 6 21 6");
    assert.equal(svg.findByType("path").props.d, "M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2");
    assert.deepEqual(svg.findAllByType("line").map(({ props: p }) => [p.x1, p.y1, p.x2, p.y2]), [["10", "11", "10", "17"], ["14", "11", "14", "17"]]);
    view.unmount();
  }
});
