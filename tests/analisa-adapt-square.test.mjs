import assert from "node:assert/strict";
import test from "node:test";
import { adaptSquare as langsung } from "../src/halaman/Analisa/komponen/game/util/adaptSquare.js";
import { adaptSquare as barrel } from "../src/halaman/Analisa/komponen/game/util/index.js";

test("barrel ringan mengekspor adaptSquare yang sama dan mentransformasi 64 kotak", () => {
  assert.strictEqual(barrel, langsung);
  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      const masukan = { col, row, ekstra: true };
      assert.deepEqual(barrel(masukan), { col, row: 7 - row });
      assert.deepEqual(masukan, { col, row, ekstra: true });
    }
  }
});

test("adaptSquare mempertahankan perilaku input tanpa validasi", () => {
  assert.deepEqual(barrel({ col: "x", row: "2" }), { col: "x", row: 5 });
  assert.deepEqual(barrel({ col: null, row: null }), { col: null, row: 7 });
  assert.deepEqual(barrel({ col: 8, row: -1 }), { col: 8, row: 8 });
  const kosong = barrel({});
  assert.equal(kosong.col, undefined);
  assert.ok(Number.isNaN(kosong.row));
  assert.throws(() => barrel(null), TypeError);
  assert.throws(() => barrel(undefined), TypeError);
  assert.throws(() => barrel({ row: Symbol() }), TypeError);
});
