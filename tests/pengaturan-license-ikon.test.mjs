import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const muat = buatPemuatJsx();
const implementasi = muat("src/halaman/Pengaturan/komponen/ikon/License.jsx");
const barrel = muat("src/halaman/Pengaturan/komponen/ikon/index.js");
const adaptor = muat("src/halaman/Analisa/komponen/svg/license.jsx");

test("implementasi, barrel Pengaturan dan adaptor License beridentitas sama", () => {
  assert.deepEqual(Object.keys(implementasi), ["default"]);
  assert.deepEqual(Object.keys(barrel).sort(), ["GitHub", "License"]);
  assert.deepEqual(Object.keys(adaptor), ["default"]);
  assert.strictEqual(barrel.License, implementasi.default);
  assert.strictEqual(adaptor.default, implementasi.default);
});

test("bentuk, ukuran, draggable dan prioritas class dipertahankan", () => {
  const kasus = [
    [{}, "18px", undefined],
    [{ size: 24, draggable: true, class: "utama", className: "cadangan" }, "24px", "utama"],
    [{ size: 0, draggable: false, class: "", className: "cadangan" }, "0px", ""],
    [{ class: null, className: "cadangan" }, "18px", "cadangan"],
  ];
  for (const [props, ukuran, kelas] of kasus) {
    const view = TestRenderer.create(React.createElement(barrel.License, props));
    assert.equal(view.root.findByType("div").props.draggable, props.draggable);
    const svg = view.root.findByType("svg");
    assert.equal(svg.props.viewBox, "0 0 512 512");
    assert.equal(svg.props.width, ukuran);
    assert.equal(svg.props.height, ukuran);
    assert.equal(svg.findByType("path").props.className, kelas);
    if (Object.keys(props).length === 0) assert.equal(createHash("sha256").update(JSON.stringify(view.toJSON())).digest("hex"), "af4e0ae0ccb9e36fc70679a194170aa24132c2bc04065a8c758bc627fb12ac80");
    view.unmount();
  }
});
