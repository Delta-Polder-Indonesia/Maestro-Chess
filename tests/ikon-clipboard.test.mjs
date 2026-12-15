import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const muat = buatPemuatJsx({ "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children } });
test("ikon clipboard diekspor bersama, responsif ukuran dan mengikuti warna tombol", () => {
  const Ikon = muat("src/components/svg/ikon/IkonClipboard.jsx").default;
  assert.strictEqual(muat("src/components/svg/index.js").IkonClipboard, Ikon);
  const view = TestRenderer.create(React.createElement(Ikon));
  const svg = view.root.findByType("svg");
  assert.equal(svg.props.viewBox, "0 0 24 24");
  assert.equal(svg.props.fill, "currentColor");
  assert.equal(svg.props.width, 16);
  assert.equal(svg.props["aria-hidden"], "true");
  assert.match(svg.findByType("path").props.d, /^M5,21q-0.83/);
  view.update(React.createElement(Ikon, { size: 24 }));
  assert.equal(view.root.findByType("svg").props.width, 24);
  view.unmount();
});
