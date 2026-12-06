import assert from "node:assert/strict";
import test from "node:test";
import { PIECES_VALUES as langsung } from "../src/halaman/Analisa/komponen/game/data/piecesValues.js";
import { PIECES_VALUES as barrel } from "../src/halaman/Analisa/komponen/game/data/index.js";

test("barrel mempertahankan identitas, urutan dan seluruh nilai material", () => {
  assert.strictEqual(barrel, langsung);
  assert.deepEqual(Object.entries(barrel), [["p", 1], ["n", 3], ["b", 3], ["r", 5], ["q", 9], ["k", 0]]);
  assert.equal(Object.isFrozen(barrel), false);
});
