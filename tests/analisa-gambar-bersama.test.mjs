import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const TooltipLabel = ({ label, children }) => React.createElement("span", { "data-label": label }, children);
const muat = buatPemuatJsx({ "src/components/ui/tooltip.jsx": { TooltipLabel }, "src/components/ui/SelectDaftar.jsx": { default: () => null } });
const implementasi = muat("src/components/ui/Gambar.jsx");
const barrel = muat("src/components/ui/index.js");
const adaptor = muat("src/halaman/Analisa/komponen/Gambar.jsx");

test("implementasi, barrel dan adaptor gambar beridentitas sama", () => {
  assert.deepEqual(Object.keys(implementasi), ["default"]);
  assert.deepEqual(Object.keys(adaptor), ["default"]);
  assert.strictEqual(barrel.Gambar, implementasi.default);
  assert.strictEqual(adaptor.default, implementasi.default);
});

test("gambar meneruskan props, tooltip dan label serta default loading", () => {
  let renderer = TestRenderer.create(React.createElement(barrel.Gambar, { src: "/contoh.png", title: "Contoh", width: 32, height: 24, className: "kelas", draggable: false, priority: true, "data-uji": "gambar" }));
  const img = renderer.root.findByType("img");
  assert.equal(img.props.src, "/contoh.png");
  assert.equal(img.props.alt, "");
  assert.equal(img.props.width, 32);
  assert.equal(img.props.height, 24);
  assert.equal(img.props.className, "kelas");
  assert.equal(img.props.draggable, false);
  assert.equal(img.props.tabIndex, 0);
  assert.equal(img.props["aria-label"], "Contoh");
  assert.equal(img.props.loading, "lazy");
  assert.equal(img.props.decoding, "async");
  assert.equal(img.props["data-uji"], "gambar");
  assert.equal(img.props.priority, undefined);
  assert.equal(renderer.root.findByType("span").props["data-label"], "Contoh");
  renderer.unmount();
  renderer = TestRenderer.create(React.createElement(barrel.Gambar, { src: "/x", alt: "Alternatif" }));
  const tanpaJudul = renderer.root.findByType("img");
  assert.equal(tanpaJudul.props.alt, "Alternatif");
  assert.equal(tanpaJudul.props.draggable, true);
  assert.equal(tanpaJudul.props.tabIndex, undefined);
  assert.equal(tanpaJudul.props["aria-label"], undefined);
  renderer.unmount();
});
