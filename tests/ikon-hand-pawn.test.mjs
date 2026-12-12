import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const muat = buatPemuatJsx({ "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children } });
const implementasi = muat("src/components/svg/ikon/IkonHandPawn.jsx");
const barrel = muat("src/components/svg/index.js");
const PATH = "m10.97 19.13c.83.57 1.33 1.6 1.33 2.87h-9.97c0-1.27.5-2.3 1.37-2.87 2.33-1.43 2.4-3 2.4-3.53v-.6h-1.4c-.17-.3-.23-.67-.23-1l1.63-1.03c-.83-.4-1.2-1.27-1.2-2.07 0-1.33 1.1-2.4 2.43-2.4.66 0 1.27.28 1.71.72-2.03 1.89-1.08 4.63 1.1 5.14-.03.22-.09.44-.21.63h-1.4l.03.6c.03.53.07 2.1 2.4 3.53zm9.63-8.76-9 2.4c-1.7.47-2.9-1.47-1.3-2.43l3-1.83c.9-.57.93-1.03.17-1.73l.8.7c-1.47-1.33-2.6-1.67-4.57-1.2l-3.67.83-1.97 2.1c-.4.47-.93.57-1.47.3l-.17-.07c-.53-.27-.63-.67-.3-1.17l1.47-2.17c.57-.87 1.17-1.37 2.1-1.8l3.47-1.53c1.83-.83 3.1-1 5.07-.67l6.37 1c1 .17 1.4.63 1.4 1.67v3.8c0 1.03-.4 1.53-1.4 1.8zm0 0";

test("ikon Editor posisi memakai glyph hand-pawn dan diekspor dari barrel pusat", () => {
  assert.strictEqual(barrel.IkonHandPawn, implementasi.default);
  const view = TestRenderer.create(React.createElement(barrel.IkonHandPawn));
  const svg = view.root.findByType("svg");
  assert.equal(svg.props["data-glyph"], "hand-pawn");
  assert.equal(svg.props["aria-hidden"], "true");
  assert.equal(svg.props.viewBox, "0 0 24 24");
  assert.equal(svg.props.xmlns, "http://www.w3.org/2000/svg");
  assert.equal(svg.props.width, 16);
  assert.equal(svg.props.height, 16);
  assert.equal(svg.props.fill, "currentColor");
  assert.equal(svg.findByType("path").props.d, PATH);
  view.unmount();
});
