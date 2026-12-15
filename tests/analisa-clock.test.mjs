import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const muat = buatPemuatJsx({
  "src/components/chess/ChessPiece.jsx": { ChessPiece: () => null },
  "src/halaman/Analisa/komponen/game/komponen/Coronation.jsx": { default: () => null },
});
const Clock = muat("src/halaman/Analisa/komponen/game/komponen/Clock.jsx").default;

test("implementasi, barrel named dan adaptor default beridentitas sama", () => {
  const barrel = muat("src/halaman/Analisa/komponen/game/komponen/index.js");
  const adaptor = muat("src/halaman/Analisa/komponen/game/clock.jsx");
  assert.strictEqual(barrel.Clock, Clock);
  assert.deepEqual(Object.keys(adaptor), ["default"]);
  assert.strictEqual(adaptor.default, Clock);
});

test("jam mempertahankan isi, warna dan opacity kedua sisi dan giliran", () => {
  for (const white of [true, false]) for (const colorMoving of ["w", "b", undefined]) {
    const view = TestRenderer.create(React.createElement(Clock, { white, colorMoving }, "12:34"));
    const node = view.toJSON();
    assert.equal(node.type, "div");
    assert.deepEqual(node.children, ["12:34"]);
    const kelas = node.props.className.split(/\s+/);
    assert.equal(kelas.includes("opacity-50"), colorMoving !== (white ? "w" : "b"));
    assert.ok(kelas.includes(white ? "bg-backgroundWhiteClock" : "bg-backgroundBlackClock"));
    assert.ok(kelas.includes(white ? "text-backgroundBlackClock" : "text-backgroundWhiteClock"));
    assert.ok(kelas.includes("group-data-[panel-sejajar=true]/papan:h-11"));
    assert.ok(kelas.includes("h-7"));
    view.unmount();
  }
});
