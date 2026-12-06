import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const muat = buatPemuatJsx();
const implementasi = muat("src/halaman/Analisa/komponen/menu/ikon/BoardIcon.jsx");
const barrel = muat("src/halaman/Analisa/komponen/menu/ikon/index.js");
const adaptor = muat("src/halaman/Analisa/komponen/svg/boardIcon.jsx");

test("barrel lokal dan adaptor lama mempertahankan identitas BoardIcon", () => {
  assert.deepEqual(Object.keys(implementasi), ["default"]);
  assert.deepEqual(Object.keys(barrel).sort(), ["BoardIcon", "Files", "Star"]);
  assert.deepEqual(Object.keys(adaptor), ["default"]);
  assert.strictEqual(barrel.BoardIcon, implementasi.default);
  assert.strictEqual(adaptor.default, implementasi.default);
});

test("BoardIcon mempertahankan bentuk, kelas dan kontrak ukuran", () => {
  for (const [props, kelas, ukuran] of [
    [{}, undefined, "undefinedpx"],
    [{ class: "uji", className: "diabaikan", size: 20 }, "uji", "20px"],
    [{ class: "", size: 0 }, "", "0px"],
    [{ className: "diabaikan", size: null }, undefined, "nullpx"],
  ]) {
    const renderer = TestRenderer.create(React.createElement(barrel.BoardIcon, props));
    const svg = renderer.root.findByType("svg");
    assert.equal(svg.props.className, kelas);
    assert.equal(svg.props.width, ukuran);
    assert.equal(svg.props.height, ukuran);
    assert.equal(svg.props.viewBox, "0 0 20 20");
    if (Object.keys(props).length === 0) {
      const hash = createHash("sha256").update(JSON.stringify(renderer.toJSON())).digest("hex");
      assert.equal(hash, "32afa6d1badc43d27898ce7bfcad7ed28163b51cb587dcab5d7ee76c625cc1ec");
    }
    renderer.unmount();
  }
});
