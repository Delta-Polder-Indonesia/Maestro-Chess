import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const muat = buatPemuatJsx();
const implementasi = muat("src/halaman/Pengaturan/komponen/ikon/GitHub.jsx");
const barrel = muat("src/halaman/Pengaturan/komponen/ikon/index.js");
const adaptor = muat("src/halaman/Analisa/komponen/svg/github.jsx");

test("implementasi, barrel Pengaturan dan adaptor GitHub beridentitas sama", () => {
  assert.deepEqual(Object.keys(implementasi), ["default"]);
  assert.deepEqual(Object.keys(barrel).sort(), ["GitHub", "License"]);
  assert.deepEqual(Object.keys(adaptor), ["default"]);
  assert.strictEqual(barrel.GitHub, implementasi.default);
  assert.strictEqual(adaptor.default, implementasi.default);
});

test("bentuk, ukuran dan penerusan props.class dipertahankan", () => {
  for (const props of [{}, { class: "kelas-uji" }]) {
    const view = TestRenderer.create(React.createElement(barrel.GitHub, props));
    const svg = view.root.findByType("svg");
    assert.equal(svg.props.viewBox, "0 0 20 20");
    assert.equal(svg.props.width, "18px");
    assert.equal(svg.props.height, "18px");
    assert.equal(svg.findByProps({ id: "Dribbble-Light-Preview" }).props.className, props.class);
    assert.equal(svg.findAllByType("path").length, 1);
    if (!props.class) assert.equal(createHash("sha256").update(JSON.stringify(view.toJSON())).digest("hex"), "b9a3006358fe5a6eaf189a2f6ff5f891a58219de8d04b2a862640cd7ce1d4f65");
    view.unmount();
  }
});
