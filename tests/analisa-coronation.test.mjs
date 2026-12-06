import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const { act } = TestRenderer;
const Bidak = (props) => React.createElement("i", { "data-piece": props.piece, "data-color": props.color, "data-set": props.set });
const Gambar = (props) => React.createElement("img", props);
const muat = buatPemuatJsx({
  "src/components/svg/index.js": { PieceSVG: Bidak },
  "src/components/ui/index.js": { Gambar },
  "src/lib/asets.js": { berkasPublik: (path) => `/prefix/${path}` },
});
const implementasi = muat("src/halaman/Analisa/komponen/game/komponen/Coronation.jsx");
const barrel = muat("src/halaman/Analisa/komponen/game/komponen/index.js");

test("barrel lokal meneruskan identitas Coronation", () => {
  assert.deepEqual(Object.keys(implementasi), ["default"]);
  assert.deepEqual(Object.keys(barrel), ["Coronation", "Clock", "Evaluation", "CapturedPieces"]);
  assert.strictEqual(barrel.Coronation, implementasi.default);
});

test("Coronation mempertahankan posisi, pilihan, fokus dan pembersihan listener", (t) => {
  const lama = globalThis.document;
  const listeners = new Set();
  globalThis.document = {
    addEventListener: (nama, fn) => { assert.equal(nama, "mousedown"); listeners.add(fn); },
    removeEventListener: (nama, fn) => { assert.equal(nama, "mousedown"); listeners.delete(fn); },
  };
  t.after(() => { if (lama === undefined) delete globalThis.document; else globalThis.document = lama; });
  for (const white of [true, false]) {
    for (const coroningWhite of [true, false]) {
      let fokusAwal = 0, fokusKembali = 0, batal = 0;
      const pilihan = [];
      const dalam = {};
      const node = { querySelector: (selector) => { assert.equal(selector, "button"); return { focus: () => { fokusAwal++; } }; }, contains: (target) => target === dalam };
      const props = { white, coroningWhite, column: 3, squareSize: 40, pieceSet: "set-uji", t: (key, args) => args ? `${key}:${args.bidak}` : key, clearCoronation: () => { batal++; }, coronate: (piece) => pilihan.push(piece), fokusKembali: () => { fokusKembali++; } };
      let view;
      act(() => { view = TestRenderer.create(React.createElement(barrel.Coronation, props), { createNodeMock: () => node }); });
      const group = view.root.findByProps({ role: "group" });
      const top = white === coroningWhite;
      assert.deepEqual(group.props.style, { flexDirection: top ? "column" : "column-reverse", top: top ? 0 : undefined, bottom: top ? undefined : 0, left: white ? 120 : undefined, right: white ? undefined : 120 });
      assert.equal(fokusAwal, 1);
      assert.equal(listeners.size, 1);
      const pieces = group.findAllByType(Bidak);
      assert.deepEqual(pieces.map((item) => item.props.piece), ["q", "n", "r", "b"]);
      assert.ok(pieces.every((item) => item.props.color === (coroningWhite ? "w" : "b") && item.props.set === "set-uji"));
      const buttons = group.findAllByType("button");
      assert.equal(buttons.length, 5);
      for (const button of buttons.slice(0, 4)) act(() => button.props.onClick());
      assert.deepEqual(pilihan, ["q", "n", "r", "b"]);
      assert.equal(fokusKembali, 4);
      act(() => buttons[4].props.onClick());
      assert.equal(batal, 1);
      assert.equal(fokusKembali, 5);
      let dicegah = 0, dihentikan = 0;
      act(() => group.props.onKeyDown({ key: "Escape", preventDefault: () => { dicegah++; }, stopPropagation: () => { dihentikan++; } }));
      assert.equal(dicegah, 1); assert.equal(dihentikan, 1); assert.equal(batal, 2); assert.equal(fokusKembali, 6);
      act(() => { for (const fn of listeners) fn({ target: dalam }); });
      assert.equal(batal, 2);
      act(() => { for (const fn of listeners) fn({ target: {} }); });
      assert.equal(batal, 3);
      assert.equal(fokusKembali, 6);
      act(() => view.unmount());
      assert.equal(listeners.size, 0);
    }
  }
});
