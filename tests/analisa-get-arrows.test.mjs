import assert from "node:assert/strict";
import test from "node:test";
import { getArrows } from "../src/halaman/Analisa/komponen/game/getMoves.js";

import { getArrows as implementasi } from "../src/halaman/Analisa/komponen/game/util/getArrows.js";
import { getArrows as barrel } from "../src/halaman/Analisa/komponen/game/util/index.js";

test("implementasi, barrel dan re-export lama identik", () => {
  assert.strictEqual(barrel, implementasi);
  assert.strictEqual(getArrows, implementasi);
});

test("panah normal dan kustom mempertahankan pemilihan indeks dan identitas", () => {
  const normal0 = [{ id: "normal-0" }], normal1 = [{ id: "normal-1" }];
  const custom0 = [{ id: "custom-0" }], custom1 = [{ id: "custom-1" }];
  const arrows = [normal0, normal1];
  const jalur = { moveNumber: -1, arrows: [custom0, custom1] };
  assert.strictEqual(getArrows(arrows, 0, jalur), normal0);
  assert.strictEqual(getArrows(arrows, 1, jalur), normal1);
  assert.equal(getArrows(arrows, 9, jalur), undefined);
  assert.equal(getArrows(arrows, -1, jalur), undefined);
  jalur.moveNumber = 0;
  assert.strictEqual(getArrows(arrows, 1, jalur), custom0);
  jalur.moveNumber = 1;
  assert.strictEqual(getArrows(arrows, 0, jalur), custom1);
  jalur.moveNumber = 9;
  assert.equal(getArrows(arrows, 0, jalur), undefined);
  assert.throws(() => getArrows(arrows, 0, null), TypeError);
});
