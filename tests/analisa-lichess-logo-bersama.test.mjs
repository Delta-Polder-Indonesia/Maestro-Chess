import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const muat = buatPemuatJsx({ "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children } });
const implementasi = muat("src/components/svg/ikon/LichessLogo.jsx");
const barrel = muat("src/components/svg/index.js");
const adaptor = muat("src/halaman/Analisa/komponen/svg/LichessLogo.jsx");

test("implementasi, barrel dan adaptor LichessLogo identik", () => {
  assert.deepEqual(Object.keys(implementasi), ["default"]);
  assert.deepEqual(Object.keys(adaptor), ["default"]);
  assert.strictEqual(barrel.LichessLogo, implementasi.default);
  assert.strictEqual(adaptor.default, implementasi.default);
});

test("logo mempertahankan bentuk, teks, kelas dan ARIA", () => {
  for (const [props, kelas] of [[{}, "h-[30px] w-auto"], [{ className: "kelas-uji" }, "kelas-uji"]]) {
    const view = TestRenderer.create(React.createElement(barrel.LichessLogo, props));
    const svg = view.root.findByType("svg");
    assert.equal(svg.props.viewBox, "0 0 152 48");
    assert.equal(svg.props.xmlns, "http://www.w3.org/2000/svg");
    assert.equal(svg.props["aria-hidden"], "true");
    assert.equal(svg.props.className, kelas);
    assert.deepEqual(svg.findByType("title").children, ["Lichess"]);
    assert.deepEqual(svg.findByType("text").children, ["lichess.org"]);
    assert.equal(svg.findByType("path").props.fill, "currentColor");
    assert.equal(svg.findByType("text").props.fill, "currentColor");
    if (!props.className) assert.equal(createHash("sha256").update(JSON.stringify(view.toJSON())).digest("hex"), "7ca26738dbf35e005d633945b9e6a56dc867bc47827c7affca789eda736b3a06");
    view.unmount();
  }
});
