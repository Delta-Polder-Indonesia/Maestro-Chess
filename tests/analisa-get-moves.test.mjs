import assert from "node:assert/strict";
import test from "node:test";
import { getMoves } from "../src/halaman/Analisa/komponen/game/getMoves.js";

import { getMoves as implementasi } from "../src/halaman/Analisa/komponen/game/util/getMoves.js";
import { getMoves as barrel } from "../src/halaman/Analisa/komponen/game/util/index.js";

test("implementasi, barrel dan re-export lama identik", () => {
  assert.strictEqual(barrel, implementasi);
  assert.strictEqual(getMoves, implementasi);
});

test("getMoves mempertahankan posisi normal, kustom, FEN dan batas", () => {
  const [a, b, c] = [{ fen: "a" }, { fen: "b" }, { fen: "c" }];
  const [x, y] = [{ fen: "x", capture: "p" }, { fen: "y" }];
  const normal = { moveNumber: -1, moves: [] };
  assert.deepEqual(getMoves([a, b, c], 1, normal), { previousMove: a, move: b, nextMove: c });
  assert.deepEqual(getMoves([a, b, c], 0, normal), { previousMove: undefined, move: a, nextMove: b });
  assert.deepEqual(getMoves([a, b, c], 3, normal), { previousMove: c, move: undefined, nextMove: undefined });
  assert.deepEqual(getMoves([a, b, c], -1, normal), { previousMove: undefined, move: undefined, nextMove: a });
  assert.deepEqual(getMoves([a, b, c], 1, { moveNumber: 0, moves: [x, y] }), { previousMove: b, move: x, nextMove: y });
  assert.deepEqual(getMoves([a, b, c], 1, { moveNumber: 1, moves: [x, y] }), { previousMove: x, move: y, nextMove: undefined });
  assert.deepEqual(getMoves([a, b, c], 1, { moveNumber: 2, moves: [x, y] }), { previousMove: y, move: undefined, nextMove: undefined });
  const fenLine = { moveNumber: -1, moves: [x, y] };
  assert.strictEqual(getMoves([a], 0, fenLine, ["abaikan"]).nextMove, x);
  const movement = [{ col: 2, row: 3 }];
  const back = getMoves([a, b, c], 1, normal, movement);
  assert.notStrictEqual(back.nextMove, b);
  assert.strictEqual(back.nextMove.movement, movement);
  assert.deepEqual(back.nextMove, { ...b, movement });
});
