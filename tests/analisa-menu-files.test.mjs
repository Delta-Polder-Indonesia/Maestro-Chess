import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const muat = buatPemuatJsx();
const implementasi = muat("src/halaman/Analisa/komponen/menu/ikon/Files.jsx");
const barrel = muat("src/halaman/Analisa/komponen/menu/ikon/index.js");
const adaptor = muat("src/halaman/Analisa/komponen/svg/files.jsx");

test("barrel lokal dan adaptor lama mempertahankan identitas Files", () => {
  assert.deepEqual(Object.keys(implementasi), ["default"]);
  assert.deepEqual(Object.keys(barrel).sort(), ["BoardIcon", "Files", "Star"]);
  assert.deepEqual(Object.keys(adaptor), ["default"]);
  assert.strictEqual(barrel.Files, implementasi.default);
  assert.strictEqual(adaptor.default, implementasi.default);
});

test("Files mempertahankan bentuk, warna, kelas dan ukuran", () => {
  for (const [props, kelas, ukuran] of [
    [{}, "icon undefined", undefined],
    [{ className: "uji", size: 32 }, "icon uji", 32],
    [{ className: "", size: 0 }, "icon ", 0],
    [{ className: null, size: null }, "icon null", null],
  ]) {
    const renderer = TestRenderer.create(React.createElement(barrel.Files, props));
    const svg = renderer.root.findByType("svg");
    assert.equal(svg.props.className, kelas);
    assert.equal(svg.props.width, ukuran);
    assert.equal(svg.props.height, ukuran);
    assert.equal(svg.props.viewBox, "0 0 1024 1024");
    assert.deepEqual(svg.findAllByType("path").map((path) => path.props.fill), ["#FFEA00", "#FFFF8D", "#3D5AFE", "#536DFE"]);
    if (Object.keys(props).length === 0) {
      const hash = createHash("sha256").update(JSON.stringify(renderer.toJSON())).digest("hex");
      assert.equal(hash, "0de4ea7717ffd9f80f78293c57612b94ff18ac9501cd068513c3592913577578");
    }
    renderer.unmount();
  }
});
