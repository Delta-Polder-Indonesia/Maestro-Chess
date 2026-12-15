import test from "node:test";
import assert from "node:assert/strict";
import { gridKePetak, petakKeGrid, titikKePetak } from "../src/modul/papan/index.js";
import { daftarPetak, pusatPetak } from "../src/halaman/TekaTeki/papan/geometriPapan.js";
import { posisiLayar } from "../src/halaman/TekaTeki/papan/animasiBidak.js";
import { getSquareId } from "../src/halaman/Analisa/komponen/game/util/getSquareId.js";

test("64 petak round-trip, orientasi, adapter lama dan koordinat Report", () => {
  for (const sisi of ["w", "b"]) {
    const daftar = daftarPetak(sisi);
    assert.equal(new Set(daftar).size, 64);
    for (let baris = 0; baris < 8; baris++) for (let kolom = 0; kolom < 8; kolom++) {
      const petak = gridKePetak(kolom, baris, sisi);
      assert.equal(daftar[baris * 8 + kolom], petak);
      assert.deepEqual(petakKeGrid(petak, sisi), { kolom, baris });
      assert.deepEqual(posisiLayar(petak, sisi), { kolom, baris });
      assert.deepEqual(pusatPetak(petak, sisi), { x: (kolom + 0.5) * 12.5, y: (baris + 0.5) * 12.5 });
      assert.equal(petak, sisi === "w" ? getSquareId(kolom, baris) : getSquareId(7 - kolom, 7 - baris));
    }
  }
  assert.equal(gridKePetak(0, 0, "w"), "a8");
  assert.equal(gridKePetak(0, 0, "b"), "h1");
  assert.deepEqual(daftarPetak(undefined), daftarPetak("b"));
});

test("hit test memakai batas eksklusif dan rect yang berubah", () => {
  for (const sisi of ["w", "b"]) for (const rect of [{ left: 10, top: 20, width: 400, height: 400 }, { left: -25, top: 37, width: 240, height: 320 }]) {
    for (let baris = 0; baris < 8; baris++) for (let kolom = 0; kolom < 8; kolom++) {
      assert.equal(titikKePetak(rect.left + (kolom + 0.5) * rect.width / 8, rect.top + (baris + 0.5) * rect.height / 8, rect, sisi), gridKePetak(kolom, baris, sisi));
    }
    assert.equal(titikKePetak(rect.left, rect.top, rect, sisi), gridKePetak(0, 0, sisi));
    assert.equal(titikKePetak(rect.left + rect.width / 8, rect.top, rect, sisi), gridKePetak(1, 0, sisi));
    assert.equal(titikKePetak(rect.left - 0.01, rect.top, rect, sisi), null);
    assert.equal(titikKePetak(rect.left, rect.top - 0.01, rect, sisi), null);
    assert.equal(titikKePetak(rect.left + rect.width, rect.top, rect, sisi), null);
    assert.equal(titikKePetak(rect.left, rect.top + rect.height, rect, sisi), null);
  }
});

test("geometri menolak input invalid alih-alih menjepit", () => {
  for (const petak of ["a0", "i1", "a10", "A1", "", null]) assert.equal(petakKeGrid(petak, "w"), null);
  for (const n of [-1, 8, 0.5, NaN, Infinity]) {
    assert.equal(gridKePetak(n, 0, "w"), null);
    assert.equal(gridKePetak(0, n, "w"), null);
  }
  assert.equal(petakKeGrid("a1", "white"), null);
  assert.equal(gridKePetak(0, 0, undefined), null);
  for (const rect of [null, { left: 0, top: 0, width: 0, height: 1 }, { left: 0, top: 0, width: 1, height: Infinity }]) assert.equal(titikKePetak(0, 0, rect, "w"), null);
  assert.equal(titikKePetak(NaN, 0, { left: 0, top: 0, width: 8, height: 8 }, "w"), null);
});

test("adapter geometri panah memakai implementasi bersama pada kedua orientasi", async () => {
  const bersama = await import("../src/modul/papan/index.js");
  const lama = await import("../src/halaman/TekaTeki/papan/geometriPapan.js");
  for (const nama of ["pusatPetak", "langkahKotak", "titikPanah", "titikPanahLurus", "titikPanahKuda", "titikKePoints"]) assert.strictEqual(lama[nama], bersama[nama]);
  for (const sisi of ["w", "b"]) for (const [from, to] of [["a1", "h8"], ["e2", "e4"], ["b1", "c3"], ["g8", "f6"]]) {
    const points = bersama.titikPanah(from, to, sisi);
    assert.equal(points.length, bersama.gerakKuda(...Object.values(bersama.langkahKotak(from, to))) ? 9 : 7);
    const tujuan = bersama.pusatPetak(to, sisi);
    const ujung = bersama.gerakKuda(...Object.values(bersama.langkahKotak(from, to))) ? points[4] : points[3];
    assert.ok(Math.abs(ujung.x - tujuan.x) < 1e-9 && Math.abs(ujung.y - tujuan.y) < 1e-9);
  }
});
