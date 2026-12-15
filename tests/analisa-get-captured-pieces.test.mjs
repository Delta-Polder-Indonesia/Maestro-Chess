import assert from "node:assert/strict";
import test from "node:test";
import { getCapturedPieces } from "../src/halaman/Analisa/komponen/game/getMoves.js";

import { getCapturedPieces as implementasi } from "../src/halaman/Analisa/komponen/game/util/getCapturedPieces.js";
import { getCapturedPieces as barrel } from "../src/halaman/Analisa/komponen/game/util/index.js";

test("implementasi, barrel dan re-export lama identik", () => {
  assert.strictEqual(barrel, implementasi);
  assert.strictEqual(getCapturedPieces, implementasi);
});

test("tangkapan normal dan kustom mempertahankan warna, urutan, serta batas indeks", () => {
  const game = [{ color: "w", capture: "p" }, { color: "b", capture: "n" }, { color: "w", capture: "r" }, { color: "b" }];
  const moves = [{ color: "b", capture: "q" }, { color: "w", capture: "b" }, { color: "b", capture: "p" }];
  const line = { moveNumber: -1, moves };
  assert.deepEqual(getCapturedPieces(game, -1, line), { white: [], black: [] });
  assert.deepEqual(getCapturedPieces(game, 1, line), { white: ["n"], black: ["p"] });
  assert.deepEqual(getCapturedPieces(game, 99, line), { white: ["n"], black: ["p", "r"] });
  assert.deepEqual(getCapturedPieces(game, 1, { ...line, moveNumber: 0 }), { white: ["n", "q"], black: ["p"] });
  assert.deepEqual(getCapturedPieces(game, 2, { ...line, moveNumber: 2 }), { white: ["n", "q", "p"], black: ["p", "r", "b"] });
  assert.throws(() => getCapturedPieces(game, 1, { ...line, moveNumber: 3 }), TypeError);
});
