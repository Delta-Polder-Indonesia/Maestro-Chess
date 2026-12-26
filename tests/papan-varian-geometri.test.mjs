import test from "node:test";
import assert from "node:assert/strict";
import { daftarGridPapan, gridKePetak, petakKeGrid, petakKeyboard, titikKePetak } from "../src/modul/papan/index.js";

const CAPABLANCA = { width: 10, height: 8 };
const SEPULUH = { width: 10, height: 10 };

test("geometri bersama mempertahankan 8x8 dan memperluas papan varian", () => {
  assert.equal(daftarGridPapan("w").length, 64);
  assert.equal(daftarGridPapan("w", CAPABLANCA).length, 80);
  assert.equal(daftarGridPapan("w", SEPULUH).length, 100);
  assert.equal(gridKePetak(0, 0, "w"), "a8");
  assert.equal(gridKePetak(9, 0, "w", CAPABLANCA), "j8");
  assert.equal(gridKePetak(0, 0, "b", CAPABLANCA), "j1");
  assert.deepEqual(petakKeGrid("j8", "w", CAPABLANCA), { kolom: 9, baris: 0 });
  assert.deepEqual(petakKeGrid("j8", "b", CAPABLANCA), { kolom: 0, baris: 7 });
  assert.equal(petakKeGrid("j8", "w"), null);
  assert.equal(petakKeGrid("a10", "w", CAPABLANCA), null);
  assert.deepEqual(petakKeGrid("a10", "w", SEPULUH), { kolom: 0, baris: 0 });
});

test("hit-test dan keyboard memakai dimensi yang sama untuk semua petak varian", () => {
  for (const sisi of ["w", "b"]) {
    const daftar = daftarGridPapan(sisi, CAPABLANCA);
    const rect = { left: 20, top: 30, width: 500, height: 400 };
    for (const { petak, kolom, baris } of daftar) {
      assert.equal(petakKeGrid(petak, sisi, CAPABLANCA).kolom, kolom);
      assert.equal(petakKeGrid(petak, sisi, CAPABLANCA).baris, baris);
      assert.equal(titikKePetak(rect.left + (kolom + 0.5) * rect.width / 10, rect.top + (baris + 0.5) * rect.height / 8, rect, sisi, CAPABLANCA), petak);
      assert.equal(petakKeyboard(petak, sisi, "Home", { homeEnd: true, ...CAPABLANCA }), daftar[baris * 10].petak);
      assert.equal(petakKeyboard(petak, sisi, "End", { homeEnd: true, ...CAPABLANCA }), daftar[baris * 10 + 9].petak);
    }
    assert.equal(titikKePetak(rect.left + rect.width, rect.top, rect, sisi, CAPABLANCA), null);
  }
  assert.equal(petakKeyboard("j8", "w", "ArrowLeft", CAPABLANCA), "i8");
  assert.equal(petakKeyboard("a8", "w", "ArrowLeft", CAPABLANCA), null);
});
