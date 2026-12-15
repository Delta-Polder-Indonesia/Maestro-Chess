import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const muat = buatPemuatJsx({ "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children } });
const implementasi = muat("src/components/svg/ikon/sound-mute.jsx");
const barrel = muat("src/components/svg/index.js");
const adaptor = muat("src/halaman/Analisa/komponen/svg/sound-mute.jsx");

test("implementasi, barrel dan adaptor SoundMute identik", () => {
  assert.deepEqual(Object.keys(implementasi), ["default"]);
  assert.deepEqual(Object.keys(adaptor), ["default"]);
  assert.strictEqual(barrel.SoundMute, implementasi.default);
  assert.strictEqual(adaptor.default, implementasi.default);
});

test("SoundMute mempertahankan bentuk, ukuran dan display", () => {
  for (const [props, tampilan] of [[{ size: 35, display: true }, ""], [{ size: 20, display: false }, "none"], [{}, "none"]]) {
    const view = TestRenderer.create(React.createElement(barrel.SoundMute, props));
    const svg = view.root.findByType("svg");
    assert.equal(svg.props.width, props.size);
    assert.equal(svg.props.height, props.size);
    assert.equal(svg.props.style.display, tampilan);
    assert.equal(svg.props.viewBox, "0 0 24 24");
    assert.equal(svg.props.fill, "none");
    assert.equal(svg.props.xmlns, "http://www.w3.org/2000/svg");
    assert.deepEqual(svg.findAllByType("path").map((p) => p.props.fill), ["#ffffff", "#ffffff"]);
    if (props.size === 35) assert.equal(createHash("sha256").update(JSON.stringify(view.toJSON())).digest("hex"), "c18b77206e6c76f65f01ec2afcbdb21fea0db2ee453aec1556d5c8e8559ff169");
    view.unmount();
  }
});
