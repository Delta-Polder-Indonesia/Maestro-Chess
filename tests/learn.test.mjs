import assert from "node:assert/strict";
import test from "node:test";
import { Chess } from "chess.js";
import {
  KATEGORI,
  PELAJARAN,
  TOTAL_LANGKAH,
  cariPelajaran,
  pelajaranBerikutnya,
} from "../src/halaman/Learn/data.js";
import {
  balasanPractice,
  balasanPuzzle,
  buatSesi,
  hintPuzzle,
  jawabPractice,
  jawabPuzzle,
  retryPuzzle,
  solusiPuzzle,
  uciDariLangkah,
} from "../src/halaman/Learn/logika.js";

function input(uci) {
  return [uci.slice(0, 2), uci.slice(2, 4), uci[4]];
}

test("kurikulum Learn mempunyai 16 pelajaran, 32 langkah, dan 4 kategori", () => {
  assert.equal(PELAJARAN.length, 16);
  assert.equal(TOTAL_LANGKAH, 32);
  assert.equal(KATEGORI.length, 4);
  assert.equal(new Set(PELAJARAN.map((item) => item.id)).size, 16);
  assert.deepEqual([...new Set(PELAJARAN.map((item) => item.category))].sort(), [...KATEGORI].sort());
  for (const category of KATEGORI) assert.equal(PELAJARAN.filter((item) => item.category === category).length, 4);
  assert.equal(cariPelajaran("tidak-ada"), null);
  assert.equal(pelajaranBerikutnya(PELAJARAN[0].id).id, PELAJARAN[1].id);
  assert.equal(pelajaranBerikutnya(PELAJARAN.at(-1).id), null);
});

test("semua FEN dan seluruh urutan puzzle dapat dimainkan oleh chess.js", () => {
  for (const lesson of PELAJARAN) {
    for (const [index, step] of lesson.steps.entries()) {
      assert.doesNotThrow(() => new Chess(step.fen), `${lesson.id} step ${index}`);
      if (step.kind !== "puzzle") continue;
      let state = buatSesi(step);
      for (let moveIndex = 0; moveIndex < step.moves.length; moveIndex += 2) {
        state = jawabPuzzle(state, ...input(step.moves[moveIndex]));
        assert.notEqual(state.status, "wrong", `${lesson.id} rejected ${step.moves[moveIndex]}`);
        assert.notEqual(state.status, "failed", `${lesson.id} failed ${step.moves[moveIndex]}`);
        if (state.status === "thinking") state = balasanPuzzle(state);
      }
      assert.equal(state.status, "stepDone", `${lesson.id} step ${index}`);
      assert.equal(state.indeks, step.moves.length);
    }
  }
});

test("langkah legal tetapi salah memberi umpan balik dan retry mengembalikan posisi awal", () => {
  const step = PELAJARAN[0].steps[0];
  let state = buatSesi(step);
  state = jawabPuzzle(state, "e2", "e3");
  assert.equal(state.status, "wrong");
  assert.deepEqual(state.kesalahan, { from: "e2", to: "e3" });
  const trial = new Chess(step.fen);
  trial.move({ from: "e2", to: "e3" });
  assert.equal(state.fen, trial.fen());
  state = retryPuzzle(state);
  assert.equal(state.status, "playing");
  assert.equal(state.fen, step.fen);
  assert.equal(state.indeks, 0);
});

test("hint menyorot asal dan solusi memutar sisa langkah serta menandai bantuan", () => {
  const step = PELAJARAN[0].steps[0];
  let state = buatSesi(step);
  state = hintPuzzle(state);
  assert.deepEqual(state.petunjuk, { from: "e2", to: "e4" });
  assert.equal(state.digunakanHint, true);
  state = solusiPuzzle(state);
  assert.equal(state.status, "stepDone");
  assert.equal(state.digunakanSolusi, true);
  const expected = new Chess(step.fen);
  expected.move({ from: "e2", to: "e4" });
  assert.equal(state.fen, expected.fen());
  assert.equal(state.indeks, step.moves.length);
});

test("practice mengenali skakmat, promosi aman, dan balasan engine", () => {
  const mate = buatSesi({ kind: "practice", fen: "7k/8/5K2/6Q1/8/8/8/8 w - - 0 1", goal: "win" });
  assert.equal(jawabPractice(mate, "g5", "g7").status, "stepDone");

  const promotionStep = PELAJARAN[3].steps[1];
  const promotion = jawabPractice(buatSesi(promotionStep), "a7", "a8", "q");
  assert.equal(promotion.status, "stepDone");

  const practiceStep = { kind: "practice", fen: "7k/8/5K2/8/8/8/8/6Q1 w - - 0 1", goal: "win" };
  let state = jawabPractice(buatSesi(practiceStep), "g1", "g2");
  assert.equal(state.status, "thinking");
  const before = state.fen;
  state = balasanPractice(state, "h8h7");
  assert.equal(state.status, "playing");
  assert.notEqual(state.fen, before);
  assert.equal(state.lastMove.from, "h8");
  assert.equal(state.lastMove.to, "h7");
});

test("input ilegal tidak mengubah posisi atau status", () => {
  const step = PELAJARAN[0].steps[0];
  const state = buatSesi(step);
  const result = jawabPuzzle(state, "e2", "e5");
  assert.equal(result.ilegal, true);
  assert.equal(result.fen, step.fen);
  assert.equal(result.status, "playing");
  assert.equal(uciDariLangkah(new Chess(step.fen).move({ from: "e2", to: "e4" })), "e2e4");
});
