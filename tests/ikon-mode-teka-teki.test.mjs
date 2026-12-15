import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const { IkonModeLatihan } = buatPemuatJsx()("src/components/svg/ikon/IkonModeTekaTeki.jsx");

test("ikon review memakai puzzle terisi 60px, currentColor, tanpa ikon centang lama", () => {
  const view = TestRenderer.create(React.createElement(IkonModeLatihan, { nama: "review" }));
  const svg = view.root.findByType("svg");
  assert.equal(svg.props.viewBox, "0 0 24 24");
  assert.equal(svg.props.width, "60");
  assert.equal(svg.props.height, "60");
  assert.equal(svg.props.fill, "currentColor");
  assert.equal(svg.props.stroke, undefined);
  assert.equal(svg.props["aria-hidden"], "true");
  assert.match(svg.props.className, /shrink-0/);
  assert.match(svg.props.className, /h-\[60px\] w-\[60px\]/);
  assert.equal(view.root.findAllByType("rect").length, 0);
  assert.equal(view.root.findAllByType("path").length, 1);
  assert.match(view.root.findByType("path").props.d, /^M5,19H18V14\.4/);
  assert.ok(view.root.findByType("path").props.d.endsWith("H5Zm7.5-8.5Z"));
  view.unmount();
});

test("ikon review mempertahankan override ukuran CSS dan label aksesibel", () => {
  const view = TestRenderer.create(React.createElement(IkonModeLatihan, { nama: "review", className: "h-5 w-5", ariaLabel: "Teka-Teki" }));
  const svg = view.root.findByType("svg");
  assert.equal(svg.props.className, "shrink-0 h-5 w-5");
  assert.equal(svg.props.role, "img");
  assert.equal(svg.props["aria-label"], "Teka-Teki");
  assert.equal(svg.props["aria-hidden"], undefined);
  view.unmount();
});

test("ikon mode lain tetap memakai viewBox dan stroke sebelumnya", () => {
  const view = TestRenderer.create(React.createElement(IkonModeLatihan, { nama: "rating" }));
  const svg = view.root.findByType("svg");
  assert.equal(svg.props.viewBox, "0 0 24 24");
  assert.equal(svg.props.fill, "none");
  assert.equal(svg.props.stroke, "currentColor");
  view.unmount();
});
