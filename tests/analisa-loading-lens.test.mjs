import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const muat = buatPemuatJsx();
const implementasi = muat("src/halaman/Analisa/komponen/menu/loading/ikon/Lens.jsx");
const barrel = muat("src/halaman/Analisa/komponen/menu/loading/ikon/index.js");
const adaptor = muat("src/halaman/Analisa/komponen/svg/lens.jsx");

test("barrel lokal dan adaptor lama mempertahankan identitas Lens", () => {
  assert.deepEqual(Object.keys(implementasi), ["default"]);
  assert.deepEqual(Object.keys(barrel), ["Lens"]);
  assert.deepEqual(Object.keys(adaptor), ["default"]);
  assert.strictEqual(barrel.Lens, implementasi.default);
  assert.strictEqual(adaptor.default, implementasi.default);
});

test("Lens mempertahankan bentuk, kelas dan ukuran", () => {
  for (const [props, kelas, ukuran] of [
    [{}, undefined, "28px"],
    [{ class: "kelas-uji", className: "diabaikan", size: 30 }, "kelas-uji", "30px"],
    [{ class: "", size: 0 }, "", "0px"],
    [{ className: "diabaikan", size: null }, undefined, "28px"],
  ]) {
    const renderer = TestRenderer.create(React.createElement(barrel.Lens, props));
    const svg = renderer.root.findByType("svg");
    assert.equal(svg.props.className, kelas);
    assert.equal(svg.props.width, ukuran);
    assert.equal(svg.props.height, ukuran);
    assert.equal(svg.props.viewBox, "0 0 1024 1024");
    if (Object.keys(props).length === 0) {
      const hash = createHash("sha256").update(JSON.stringify(renderer.toJSON())).digest("hex");
      assert.equal(hash, "69b55be2679ac4a30f351675912956b3e44161de2e3011c4f917bd1a1e35a9e1");
    }
    renderer.unmount();
  }
});
