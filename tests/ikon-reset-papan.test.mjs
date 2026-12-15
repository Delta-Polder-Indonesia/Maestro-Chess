import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const muat = buatPemuatJsx({ "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children } });
const implementasi = muat("src/components/svg/ikon/IkonResetPapan.jsx");
const barrel = muat("src/components/svg/index.js");
const PATH = "m11 18.33c4.15 0 7.33-3.19 7.33-7.33 0-4.15-3.19-7.33-7.33-7.33-4.15 0-7.33 3.19-7.33 7.33 0 4.15 3.19 7.33 7.33 7.33zm0 3c-5.79 0-10.33-4.55-10.33-10.33 0-5.79 4.55-10.33 10.33-10.33 5.79 0 10.33 4.55 10.33 10.33 0 5.79-4.55 10.33-10.33 10.33zm10.67 2.24c-.53 0-1.03-.2-1.8-1.07l-3.5-3.67 2.47-2.47 3.6 3.43c.93.8 1.13 1.33 1.13 1.87 0 1.03-.87 1.9-1.9 1.9zm-15.67-12.57c0-2.77 2.27-5 5-5v5zm5 5v-5h5c0 2.73-2.23 5-5 5zm0 0";

test("ikon Reset papan memakai SVG yang diminta dan diekspor dari barrel pusat", () => {
  assert.strictEqual(barrel.IkonResetPapan, implementasi.default);
  assert.strictEqual(barrel.IkonMagnifierChecker, implementasi.default);
  const view = TestRenderer.create(React.createElement(barrel.IkonResetPapan));
  const svg = view.root.findByType("svg");
  assert.equal(svg.props.viewBox, "0 0 24 24");
  assert.equal(svg.props.width, 16);
  assert.equal(svg.props.height, 16);
  assert.equal(svg.props["data-glyph"], "tool-magnifier-checker-1");
  assert.equal(svg.props.fill, "#e3e3e3");
  assert.equal(svg.props.xmlns, "http://www.w3.org/2000/svg");
  assert.equal(svg.props["aria-hidden"], "true");
  assert.equal(svg.findByType("path").props.d, PATH);
  view.unmount();
});
