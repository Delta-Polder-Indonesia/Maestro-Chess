import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import TestRenderer from "react-test-renderer";
import useUkuranPapan from "../src/components/chess/useUkuranPapan.js";
import useUkuranTekaTeki from "../src/halaman/TekaTeki/logika/useUkuranPapan.js";

const { act } = TestRenderer;

test("ukuran papan Teka-Teki dan Papan Analisis memakai implementasi yang sama", () => {
  assert.strictEqual(useUkuranTekaTeki, useUkuranPapan);
});

test("ukuran papan dibatasi tinggi dan lebar wadah dan mengikuti resize", (t) => {
  const asli = globalThis.ResizeObserver;
  const observers = [];
  globalThis.ResizeObserver = class {
    constructor(cb) { this.cb = cb; observers.push(this); }
    observe(el) { this.el = el; }
    disconnect() { this.disconnected = true; }
  };
  t.after(() => { if (asli === undefined) delete globalThis.ResizeObserver; else globalThis.ResizeObserver = asli; });
  let dimensi = { width: 640, height: 480 };
  const elemen = { getBoundingClientRect: () => dimensi };
  let sisi;
  function Harness({ aktif = true, minimum = 0 }) {
    const ref = React.useRef(null);
    sisi = useUkuranPapan(ref, aktif, minimum);
    return React.createElement("div", { ref });
  }
  let view;
  act(() => { view = TestRenderer.create(React.createElement(Harness), { createNodeMock: () => elemen }); });
  assert.equal(sisi, 480, "papan tidak melampaui tinggi yang tersedia");
  dimensi = { width: 280, height: 700 };
  act(() => observers.at(-1).cb());
  assert.equal(sisi, 280, "papan tidak melampaui layar sempit");
  dimensi = { width: 1500, height: 1400 };
  act(() => observers.at(-1).cb());
  assert.equal(sisi, 800, "batas maksimum sama dengan Teka-Teki");
  act(() => view.update(React.createElement(Harness, { aktif: false })));
  assert.equal(observers.at(-1).disconnected, true);
  dimensi = { width: 450, height: 520 };
  act(() => view.update(React.createElement(Harness, { aktif: true })));
  assert.equal(sisi, 450, "panel yang aktif kembali diukur ulang");
  act(() => view.unmount());
});
