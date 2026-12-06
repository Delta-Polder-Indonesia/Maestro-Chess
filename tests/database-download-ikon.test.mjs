import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const muat = buatPemuatJsx();
const implementasi = muat("src/halaman/Database/komponen/ikon/Download.jsx");
const barrel = muat("src/halaman/Database/komponen/ikon/index.js");
const adaptor = muat("src/halaman/Analisa/komponen/svg/download.jsx");

test("implementasi, barrel Database dan adaptor Download beridentitas sama", () => {
  assert.deepEqual(Object.keys(implementasi), ["default"]);
  assert.deepEqual(Object.keys(barrel), ["Download"]);
  assert.deepEqual(Object.keys(adaptor), ["default"]);
  assert.strictEqual(barrel.Download, implementasi.default);
  assert.strictEqual(adaptor.default, implementasi.default);
});

test("bentuk, kelas default dan kustom, serta aria-hidden dipertahankan", () => {
  for (const [props, kelas] of [[{}, "h-3.5 w-3.5"], [{ className: "kelas-uji" }, "kelas-uji"]]) {
    const view = TestRenderer.create(React.createElement(barrel.Download, props));
    const svg = view.root.findByType("svg");
    assert.equal(svg.props.viewBox, "0 0 24 24");
    assert.equal(svg.props.className, kelas);
    assert.equal(svg.props["aria-hidden"], "true");
    assert.equal(svg.props.stroke, "currentColor");
    assert.equal(svg.findAllByType("path").length, 1);
    assert.equal(svg.findAllByType("polyline").length, 1);
    assert.equal(svg.findAllByType("line").length, 1);
    if (!props.className) assert.equal(createHash("sha256").update(JSON.stringify(view.toJSON())).digest("hex"), "9ebf34a00b4e4ef9fa90ab056dc7dd3d67e052ada20071fb3c5efec1804e8eb9");
    view.unmount();
  }
});
