import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const muat = buatPemuatJsx();
const implementasi = muat("src/halaman/Analisa/komponen/menu/ikon/Star.jsx");
const barrel = muat("src/halaman/Analisa/komponen/menu/ikon/index.js");
const adaptor = muat("src/halaman/Analisa/komponen/svg/star.jsx");

test("barrel lokal dan adaptor lama mempertahankan identitas Star", () => {
  assert.deepEqual(Object.keys(implementasi), ["default"]);
  assert.deepEqual(Object.keys(barrel).sort(), ["BoardIcon", "Files", "Star"]);
  assert.deepEqual(Object.keys(adaptor), ["default"]);
  assert.strictEqual(barrel.Star, implementasi.default);
  assert.strictEqual(adaptor.default, implementasi.default);
});

test("Star mempertahankan bentuk, kelas dan ukuran", () => {
  for (const [props, kelas, ukuran] of [
    [{}, undefined, undefined],
    [{ class: "uji", className: "diabaikan", size: 20 }, "uji", 20],
    [{ class: "", size: 0 }, "", 0],
    [{ className: "diabaikan", size: null }, undefined, null],
  ]) {
    const renderer = TestRenderer.create(React.createElement(barrel.Star, props));
    const svg = renderer.root.findByType("svg");
    assert.equal(svg.props.className, kelas);
    assert.equal(svg.props.width, ukuran);
    assert.equal(svg.props.height, ukuran);
    assert.equal(svg.props.viewBox, "0 0 512 512");
    if (Object.keys(props).length === 0) {
      const hash = createHash("sha256").update(JSON.stringify(renderer.toJSON())).digest("hex");
      assert.equal(hash, "07e508fcfdf185be2163fffdbd232a2053ada43e6355fe1a195c780cfa216b3c");
    }
    renderer.unmount();
  }
});
