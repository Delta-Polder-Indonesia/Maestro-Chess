import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

function TooltipTiruan({ children }) { return children; }
const muat = buatPemuatJsx({ "src/components/ui/tooltip.jsx": { TooltipLabel: TooltipTiruan } });
const implementasi = muat("src/components/svg/catur/result.jsx");
const barrel = muat("src/components/svg/index.js");
const adaptor = muat("src/halaman/Analisa/komponen/svg/result.jsx");

test("implementasi, barrel dan adaptor ResultSVG beridentitas sama", () => {
  assert.deepEqual(Object.keys(implementasi), ["default"]);
  assert.deepEqual(Object.keys(adaptor), ["default"]);
  assert.strictEqual(barrel.ResultSVG, implementasi.default);
  assert.strictEqual(adaptor.default, implementasi.default);
});

test("empat bentuk hasil serta props dataset dan tooltip dipertahankan", () => {
  const bentuk = {
    victory: "6eb15ec98dc32f8336ab46ce0ad1c9ad8e56bad7b7530ec24ad66ff539c0c6b6",
    draw: "90f6fa1e2bb5f2f661d1d479ea61e5afa9679a2c27eeda0e6564247fb1f0a3d5",
    defeat: "2ae22a70dfc55ef8bee9e60197855e59f2bb91d3495fd41c24570349e22e9e79",
    resign: "773ac5bad6547ee001d2ddf927beb4de99736bff65ee7d20b0945f70f46da140",
  };
  const style = { transform: "rotate(-90deg)" };
  for (const [result, hash] of Object.entries(bentuk)) {
    const view = TestRenderer.create(React.createElement(barrel.ResultSVG, { result, size: 20, title: "Hasil", draggable: true, className: "posisi", style, dataset: { uji: "nilai", "result-icon": "lain" } }));
    assert.equal(view.root.findByType(TooltipTiruan).props.label, "Hasil");
    const div = view.root.findByType("div");
    assert.equal(div.props["data-uji"], "nilai");
    assert.equal(div.props["data-result-icon"], result);
    assert.equal(div.props.draggable, true);
    assert.equal(div.props.className, "posisi");
    assert.strictEqual(div.props.style, style);
    const svg = div.findByType("svg");
    assert.equal(svg.props.width, 20);
    assert.equal(svg.props.height, 20);
    assert.equal(createHash("sha256").update(JSON.stringify(view.toJSON().children[0])).digest("hex"), hash);
    view.unmount();
  }
});
