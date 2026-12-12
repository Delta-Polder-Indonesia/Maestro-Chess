import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const muat = buatPemuatJsx({ "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children } });
const implementasi = muat("src/components/svg/ikon/IkonResetPapan.jsx");
const barrel = muat("src/components/svg/index.js");
const PATH = "M5,21q-0.83,0-1.41-0.59T3,19V5Q3,4.17 3.59,3.59T5,3h7V5H5V19H19V12h2v7q0,0.82-0.59,1.41T19,21H5Zm4.7-5.3L8.3,14.3L17.6,5H14V3h7v7H19V6.4L9.7,15.7Z";

test("ikon Reset papan memakai SVG yang diminta dan diekspor dari barrel pusat", () => {
  assert.strictEqual(barrel.IkonResetPapan, implementasi.default);
  const view = TestRenderer.create(React.createElement(barrel.IkonResetPapan));
  const svg = view.root.findByType("svg");
  assert.equal(svg.props.viewBox, "0 0 24 24");
  assert.equal(svg.props.width, 24);
  assert.equal(svg.props.height, 24);
  assert.equal(svg.props.fill, "#e3e3e3");
  assert.equal(svg.props.xmlns, "http://www.w3.org/2000/svg");
  assert.equal(svg.props["aria-hidden"], "true");
  assert.equal(svg.findByType("path").props.d, PATH);
  view.unmount();
});
