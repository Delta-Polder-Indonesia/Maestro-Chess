import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const muat = buatPemuatJsx({ "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children }, "src/components/ui/SelectDaftar.jsx": { default: () => null } });
const implementasi = muat("src/components/ui/DualRingSpinner.jsx");
const barrel = muat("src/components/ui/index.js");
const adaptor = muat("src/halaman/Analisa/komponen/loading/DualRingSpinner.jsx");

test("spinner, barrel dan adaptor lama mengekspor komponen yang identik", () => {
  assert.deepEqual(Object.keys(implementasi), ["default"]);
  assert.deepEqual(Object.keys(adaptor), ["default"]);
  assert.strictEqual(barrel.DualRingSpinner, implementasi.default);
  assert.strictEqual(adaptor.default, implementasi.default);
});

test("spinner mempertahankan default dan props warna, skala, durasi dan arah", () => {
  for (const [props, transform, luar, dalam] of [
    [{}, "scale(1)", { borderColor: "#3b82f6 transparent transparent transparent", animationDuration: "1s" }, { borderColor: "transparent transparent #3b82f6 transparent", animationDuration: "0.7s", animationDirection: "reverse" }],
    [{ color: "#123456", scale: 0.5, speed: 2 }, "scale(0.5)", { borderColor: "#123456 transparent transparent transparent", animationDuration: "2s" }, { borderColor: "transparent transparent #123456 transparent", animationDuration: "1.4s", animationDirection: "reverse" }],
  ]) {
    const renderer = TestRenderer.create(React.createElement(barrel.DualRingSpinner, props));
    const [wadah, cincinLuar, cincinDalam] = renderer.root.findAllByType("div");
    assert.equal(wadah.props.style.transform, transform);
    assert.deepEqual(cincinLuar.props.style, luar);
    assert.deepEqual(cincinDalam.props.style, dalam);
    for (const cincin of [cincinLuar, cincinDalam]) {
      assert.match(cincin.props.className, /\banimate-spin\b/);
      assert.match(cincin.props.className, /\bborder-4\b/);
      assert.match(cincin.props.className, /\brounded-full\b/);
    }
    assert.match(cincinLuar.props.className, /\bborder-t-transparent\b/);
    assert.match(cincinDalam.props.className, /\bborder-b-transparent\b/);
    renderer.unmount();
  }
});
