import assert from "node:assert/strict";
import test from "node:test";
import { formatPlayerLabel } from "../src/halaman/Analisa/komponen/game/getMoves.js";

import { formatPlayerLabel as implementasi } from "../src/halaman/Analisa/komponen/game/util/formatPlayerLabel.js";
import { formatPlayerLabel as barrel } from "../src/halaman/Analisa/komponen/game/util/index.js";

test("implementasi, barrel dan re-export lama identik", () => {
  assert.strictEqual(barrel, implementasi);
  assert.strictEqual(formatPlayerLabel, implementasi);
});

test("format label mempertahankan nama, fallback, elo dan konversi", () => {
  const cases = [
    [{ name: "  Lina  ", elo: " 1500 " }, "cadangan", "Lina (1500)"],
    [{ name: " ", elo: "NOELO" }, "  Pemain  ", "  Pemain  "],
    [{ name: "A", elo: "noelo" }, "lain", "A (noelo)"],
    [{ name: "A", elo: 0 }, "lain", "A (0)"],
    [{ name: 42, elo: false }, "lain", "42 (false)"],
    [{ name: null, elo: null }, 15, "15"],
    [null, undefined, ""],
    [{ name: "A", elo: "  " }, "lain", "A"],
    [{ name: false, elo: "NOELO " }, "lain", "false"],
  ];
  for (const [player, fallback, expected] of cases) assert.equal(formatPlayerLabel(player, fallback), expected);
});
