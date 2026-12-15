import assert from "node:assert/strict";
import test from "node:test";
import { HIGHLIGHT_COLORS as langsung } from "../src/halaman/Analisa/komponen/game/data/highlightColors.js";
import { HIGHLIGHT_COLORS as barrel } from "../src/halaman/Analisa/komponen/game/data/index.js";

test("barrel meneruskan objek identik dengan pemetaan dan urutan semula", () => {
  assert.strictEqual(barrel, langsung);
  assert.deepEqual(Object.entries(barrel), [
    ["forced", ""],
    ["brilliant", "var(--highlightBrilliant)"],
    ["great", "var(--highlightGreat)"],
    ["critical", "var(--highlightBest)"],
    ["best", "var(--highlightBest)"],
    ["excellent", "var(--highlightExcellent)"],
    ["good", "var(--highlightGood)"],
    ["book", "var(--highlightBook)"],
    ["inaccuracy", "var(--highlightInaccuracy)"],
    ["mistake", "var(--highlightMistake)"],
    ["miss", "var(--highlightMiss)"],
    ["blunder", "var(--highlightBlunder)"],
  ]);
  assert.equal(Object.isFrozen(barrel), false);
});
