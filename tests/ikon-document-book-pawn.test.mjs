import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const muat = buatPemuatJsx({ "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children } });
const implementasi = muat("src/components/svg/ikon/IkonDocumentBookPawn.jsx");
const barrel = muat("src/components/svg/index.js");
const PATH = "m18.57 22h-12.57c-2.47 0-4-1.53-4-4v-12.6c0-1.83.93-3.4 4-3.4h11.07c.6 0 .93.33.93.93v.13c0 .6-.33.93-.93.93h-11.97c-1.6 0-1.6 2 0 2h13.47c1.03 0 1.43.4 1.43 1.43v13.13c0 1.03-.4 1.43-1.43 1.43zm-11.14-3h7.2c0-1.23-.73-1.87-1.43-2.47-.67-.57-1.27-1.07-1.27-2.1v-.43h1c.1-.23.17-.47.17-.73l-1.17-.7c.57-.4.83-.93.83-1.5 0-.97-.77-1.73-1.73-1.73-.97 0-1.73.77-1.73 1.73 0 .57.3 1.1.83 1.5l-1.17.7c0 .27.07.5.17.73h1v.43c0 1.03-.6 1.53-1.27 2.1-.7.6-1.43 1.23-1.43 2.47zm0 0";

test("ikon opening book memakai SVG document-book-pawn dan diekspor dari barrel pusat", () => {
  assert.strictEqual(barrel.IkonDocumentBookPawn, implementasi.default);
  const view = TestRenderer.create(React.createElement(barrel.IkonDocumentBookPawn));
  const svg = view.root.findByType("svg");
  assert.equal(svg.props["data-glyph"], "document-book-pawn");
  assert.equal(svg.props["aria-hidden"], "true");
  assert.equal(svg.props.viewBox, "0 0 24 24");
  assert.equal(svg.props.xmlns, "http://www.w3.org/2000/svg");
  assert.equal(svg.props.width, 20);
  assert.equal(svg.props.height, 20);
  assert.deepEqual(svg.props.style, { width: 20, height: 20, display: "block", flexShrink: 0, fill: "currentColor" });
  assert.equal(svg.findByType("path").props.d, PATH);
  view.unmount();
});
