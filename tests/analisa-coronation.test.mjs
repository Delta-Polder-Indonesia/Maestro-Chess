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
const dialogBersama = muat("src/components/chess/DialogPromosi.jsx").default;

test("barrel lokal meneruskan identitas Coronation", () => {
  assert.deepEqual(Object.keys(implementasi), ["default"]);
  assert.deepEqual(Object.keys(barrel), ["Coronation", "Clock", "Evaluation", "CapturedPieces"]);
  assert.strictEqual(barrel.Coronation, implementasi.default);
});

test("Coronation mempertahankan posisi, pilihan, fokus dan pembersihan listener", (t) => {
  const lama = globalThis.document;
  const listeners = new Map();
  const pemicu = { focus() { fokusKembali++; } };
  let fokusAwal = 0, fokusKembali = 0;
  globalThis.document = {
    activeElement: pemicu,
    contains: (el) => el === pemicu,
    addEventListener: (nama, fn) => listeners.set(nama, fn),
    removeEventListener: (nama) => listeners.delete(nama),
  };
  t.after(() => { if (lama === undefined) delete globalThis.document; else globalThis.document = lama; });
  const node = { querySelectorAll: () => [{ focus: () => { fokusAwal++; } }], contains: () => false };
  for (const white of [true, false]) for (const coroningWhite of [true, false]) {
    for (const pilihan of ["q", "n", "r", "b", "batal", "escape"]) {
      const hasil = [];
      const props = { white, coroningWhite, tujuan: coroningWhite ? "d8" : "d1", pieceSet: "set-uji", t: (key) => key,
        clearCoronation: () => hasil.push("batal"), coronate: (piece) => hasil.push(piece) };
      let view;
      act(() => { view = TestRenderer.create(React.createElement(barrel.Coronation, props), { createNodeMock: () => node }); });
      assert.equal(view.root.findAllByType(dialogBersama).length, 1, "Analisa memakai dialog bersama");
      const dialog = view.root.findByProps({ role: "dialog" });
      assert.equal(dialog.props.style.transform, `translateX(${(white ? 3 : 4) * 100}%)`);
      assert.match(dialog.props.className, white === coroningWhite ? /top-0 flex-col/ : /bottom-0 flex-col-reverse/);
      const pieces = dialog.findAllByType(Bidak);
      assert.deepEqual(pieces.map((item) => item.props.piece), ["q", "n", "r", "b"]);
      assert.ok(pieces.every((item) => item.props.color === (coroningWhite ? "w" : "b") && item.props.set === "set-uji"));
      assert.equal(dialog.findAllByType("button").length, 5);
      if (pilihan === "escape") act(() => listeners.get("keydown")({ key: "Escape", preventDefault() {}, stopPropagation() {} }));
      else {
        const indeks = ["q", "n", "r", "b", "batal"].indexOf(pilihan);
        act(() => dialog.findAllByType("button")[indeks].props.onClick({ stopPropagation() {} }));
      }
      assert.deepEqual(hasil, [pilihan === "escape" ? "batal" : pilihan]);
      act(() => view.unmount());
      assert.equal(listeners.size, 0);
    }
  }
  assert.equal(fokusAwal, 24);
  assert.equal(fokusKembali, 24);
});
