import assert from "node:assert/strict";
import test from "node:test";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const muat = buatPemuatJsx({
  "src/halaman/Analisa/komponen/game/komponen/Coronation.jsx": { default: () => null },
  "src/components/chess/ChessPiece.jsx": { ChessPiece: () => null },
});

test("CapturedPieces implementasi, barrel named dan adaptor default identik", () => {
  const implementasi = muat("src/halaman/Analisa/komponen/game/komponen/CapturedPieces.jsx");
  const barrel = muat("src/halaman/Analisa/komponen/game/komponen/index.js");
  const adaptor = muat("src/halaman/Analisa/komponen/game/capturedPieces.jsx");
  assert.deepEqual(Object.keys(implementasi), ["default"]);
  assert.deepEqual(Object.keys(adaptor), ["default"]);
  assert.strictEqual(barrel.CapturedPieces, implementasi.default);
  assert.strictEqual(adaptor.default, implementasi.default);
});
