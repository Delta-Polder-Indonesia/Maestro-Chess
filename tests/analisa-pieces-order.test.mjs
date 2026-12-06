import assert from "node:assert/strict";
import test from "node:test";
import { PAWN, BISHOP, KNIGHT, ROOK, QUEEN } from "chess.js";
import { PIECES_ORDER as langsung } from "../src/halaman/Analisa/komponen/game/data/piecesOrder.js";
import { PIECES_ORDER as barrel } from "../src/halaman/Analisa/komponen/game/data/index.js";

test("barrel mempertahankan identitas, isi, urutan dan mutabilitas", () => {
  assert.strictEqual(barrel, langsung);
  assert.deepEqual(barrel, [PAWN, BISHOP, KNIGHT, ROOK, QUEEN]);
  assert.deepEqual(barrel, ["p", "b", "n", "r", "q"]);
  assert.equal(Object.isFrozen(barrel), false);
  assert.equal(Object.isExtensible(barrel), true);
});
