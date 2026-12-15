import assert from "node:assert/strict";
import test from "node:test";
import { getCastleRookFromSquare as dari, getCastleRookToSquare as ke } from "../src/halaman/Analisa/komponen/game/util/castleRookSquares.js";
import { getCastleRookFromSquare, getCastleRookToSquare } from "../src/halaman/Analisa/komponen/game/util/index.js";

test("barrel meneruskan identitas helper dan koordinat rokade kedua sisi dan warna", () => {
  assert.strictEqual(getCastleRookFromSquare, dari);
  assert.strictEqual(getCastleRookToSquare, ke);
  for (const [castle, from, to] of [["k", 7, 5], ["q", 0, 3]]) {
    for (const [white, row] of [[true, 7], [false, 0]]) {
      assert.deepEqual(dari(castle, white), { col: from, row });
      assert.deepEqual(ke(castle, white), { col: to, row });
      assert.notStrictEqual(dari(castle, white), dari(castle, white));
    }
  }
});

test("helper mempertahankan perlakuan falsy dan nilai truthy selain k", () => {
  for (const castle of [undefined, null, false, 0, "", NaN]) {
    assert.equal(dari(castle, true), undefined);
    assert.equal(ke(castle, false), undefined);
  }
  for (const castle of [true, "K", "lain", 1]) {
    assert.deepEqual(dari(castle, true), { col: 0, row: 7 });
    assert.deepEqual(ke(castle, false), { col: 3, row: 0 });
  }
  assert.deepEqual(dari("k", "false"), { col: 7, row: 7 });
  assert.deepEqual(ke("k", null), { col: 5, row: 0 });
});
