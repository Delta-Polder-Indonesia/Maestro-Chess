import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

function TooltipTiruan({ children }) { return children; }
const muat = buatPemuatJsx({ "src/components/ui/tooltip.jsx": { TooltipLabel: TooltipTiruan } });
const implementasi = muat("src/components/svg/catur/rating.jsx");
const barrel = muat("src/components/svg/index.js");
const adaptor = muat("src/halaman/Analisa/komponen/svg/rating.jsx");

test("implementasi, barrel dan adaptor RatingSVG beridentitas sama", () => {
  assert.deepEqual(Object.keys(implementasi), ["default"]);
  assert.deepEqual(Object.keys(adaptor), ["default"]);
  assert.strictEqual(barrel.RatingSVG, implementasi.default);
  assert.strictEqual(adaptor.default, implementasi.default);
});

test("semua bentuk rating, props dan tooltip dipertahankan; critical memakai best", () => {
  const bentuk = {
    brilliant: "8a68b3082d6b28d5a98f8dd3c8cf7cb10a705bf29965a5d6f7709dd04dcd79ea",
    great: "6921c5b67a1c4295a429910b7c128e2169d0f5611c512af19c14e4a335a53b1d",
    best: "1ee296bd39d15ca198ab8d882442ac0be92a7fb8ba2af6b3e8ca0aa92b5cc133",
    critical: "1ee296bd39d15ca198ab8d882442ac0be92a7fb8ba2af6b3e8ca0aa92b5cc133",
    excellent: "89f9e605fe08ac922a5b12d49127451e7b1f1fbc14d142edc61007e4d9b8b9ae",
    good: "9a29611b5193d0959ecc5f46f6e8f2625c4cea50d79da664e8baf19028f0080f",
    book: "d984c0d9b854fdde3d37555371c9cfe356ddf2b3e1bbe03f7dad425ae18811fd",
    inaccuracy: "2c38b9b83c4d95033426e8200f1927d9a92ffcf600c45a4ab39473f30d5c33f6",
    mistake: "80fbe00948fe61a7c12b8807d1223eca29fe24b7f999d9852c051468cd9110d1",
    miss: "033f0af92a0e26888ca7ce58cad8684ed506e3ff839cb53ad8c6ab3dc011f1be",
    blunder: "545a09ce9a4276f898bd10b1ee19c3aa05c2773dd37f28bad853237be5f51896",
    forced: "07ce1cabe417963942aae1bc38b24d3ffa8470f555f77375cafee1fe865c5684",
  };
  const style = { transform: "rotate(-90deg)" };
  for (const [rating, hash] of Object.entries(bentuk)) {
    const view = TestRenderer.create(React.createElement(barrel.RatingSVG, { rating, size: 20, title: "Penilaian", draggable: true, className: "posisi", style, dataset: { uji: "nilai", "rating-icon": "lain" } }));
    assert.equal(view.root.findByType(TooltipTiruan).props.label, "Penilaian");
    const div = view.root.findByType("div");
    assert.equal(div.props["data-uji"], "nilai");
    assert.equal(div.props["data-rating-icon"], rating === "critical" ? "best" : rating);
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
