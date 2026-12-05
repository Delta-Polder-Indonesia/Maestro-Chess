import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const muat = buatPemuatJsx({ "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children } });
const implementasi = muat("src/components/svg/ikon/ChessComLogo.jsx");
const barrel = muat("src/components/svg/index.js");
const adaptor = muat("src/halaman/Analisa/komponen/svg/ChessComLogo.jsx");

test("implementasi, barrel dan adaptor ChessComLogo identik", () => {
  assert.deepEqual(Object.keys(implementasi), ["default"]);
  assert.deepEqual(Object.keys(adaptor), ["default"]);
  assert.strictEqual(barrel.ChessComLogo, implementasi.default);
  assert.strictEqual(adaptor.default, implementasi.default);
});

test("logo mempertahankan bentuk, warna, kelas, judul dan ARIA", () => {
  for (const [props, kelas] of [[{}, "h-[30px] w-[30px]"], [{ className: "kelas-uji" }, "kelas-uji"]]) {
    const view = TestRenderer.create(React.createElement(barrel.ChessComLogo, props));
    const svg = view.root.findByType("svg");
    assert.equal(svg.props.viewBox, "0 0 379 105");
    assert.equal(svg.props.xmlns, "http://www.w3.org/2000/svg");
    assert.equal(svg.props["aria-hidden"], "true");
    assert.equal(svg.props.className, kelas);
    assert.deepEqual(svg.findByType("title").children, ["Chess.com"]);
    assert.equal(svg.findAllByType("path")[0].props.fill, "#5D9948");
    if (!props.className) assert.equal(createHash("sha256").update(JSON.stringify(view.toJSON())).digest("hex"), "90bb40d0f77b4bce05d5cdc6100df05dd38ec157936147f8009179494e2e56a3");
    view.unmount();
  }
});
