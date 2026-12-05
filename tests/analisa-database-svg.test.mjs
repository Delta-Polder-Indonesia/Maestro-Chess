import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const muat = buatPemuatJsx({ "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children } });
const implementasi = muat("src/components/svg/ikon/database.jsx");
const barrel = muat("src/components/svg/index.js");
const adaptor = muat("src/halaman/Analisa/komponen/svg/database.jsx");

test("implementasi, barrel dan adaptor ikon Database identik", () => {
  assert.deepEqual(Object.keys(implementasi), ["default"]);
  assert.deepEqual(Object.keys(adaptor), ["default"]);
  assert.strictEqual(barrel.Database, implementasi.default);
  assert.strictEqual(adaptor.default, implementasi.default);
});

test("ikon Database mempertahankan bentuk, atribut dan prioritas props", () => {
  const kasus = [
    [{}, 18, 18, ""],
    [{ width: 24, height: 30, className: "kelas" }, 24, 30, "kelas"],
    [{ width: 0, height: 0, class: "utama", className: "cadangan" }, 18, 18, "utama"],
    [{ class: "", className: "cadangan" }, 18, 18, "cadangan"],
  ];
  for (const [props, width, height, kelas] of kasus) {
    const view = TestRenderer.create(React.createElement(barrel.Database, props));
    const svg = view.root.findByType("svg");
    assert.equal(svg.props.width, width);
    assert.equal(svg.props.height, height);
    assert.equal(svg.props.className, kelas);
    assert.equal(svg.props.viewBox, "0 0 24 24");
    assert.equal(svg.props.fill, "currentColor");
    assert.equal(svg.props.xmlns, "http://www.w3.org/2000/svg");
    assert.equal(svg.props["aria-hidden"], "true");
    assert.equal(svg.findByType("path").props.d, "M12 2C6.48 2 2 3.34 2 5v14c0 1.66 4.48 3 10 3s10-1.34 10-3V5c0-1.66-4.48-3-10-3zm0 2c4.97 0 8 1.12 8 1s-3.03 1-8 1-8-.12-8-1 3.03-1 8-1zm8 5.47C18.67 10.22 15.54 11 12 11s-6.67-.78-8-1.53V7.24C5.54 8.3 8.54 9 12 9s6.46-.7 8-1.76v2.23zm0 4.5c-1.33.75-4.46 1.53-8 1.53s-6.67-.78-8-1.53v-2.23C5.54 12.8 8.54 13.5 12 13.5s6.46-.7 8-1.76v2.23zm0 4.5c-1.33.75-4.46 1.53-8 1.53s-6.67-.78-8-1.53v-2.23C5.54 17.3 8.54 18 12 18s6.46-.7 8-1.76v2.23z");
    view.unmount();
  }
});
