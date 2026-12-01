/**
 * Mode Bertahan (Survival): 3 nyawa, target rating naik tiap soal benar, dan
 * jejak hasil jawaban berurutan untuk ditampilkan sebagai centang/silang.
 */
import assert from "node:assert/strict";
import test from "node:test";

import {
  buatAwalBertahan, catatBenar, catatSalah, daftarHasilBertahan,
  resetBertahan, simpanRekor, bertahanSelesai, sisaNyawa,
  targetRatingBertahan, JUMLAH_NYAWA, RATING_AWAL,
} from "../src/halaman/TekaTeki/Teka-Teki/modeBertahan.js";

const gudang = new Map();
globalThis.localStorage = {
  getItem: (kunci) => (gudang.has(kunci) ? gudang.get(kunci) : null),
  setItem: (kunci, nilai) => { gudang.set(kunci, String(nilai)); },
  removeItem: (kunci) => { gudang.delete(kunci); },
};

test("state awal: tiga nyawa, target 600, jejak hasil kosong", () => {
  gudang.clear();
  const awal = buatAwalBertahan();
  assert.equal(JUMLAH_NYAWA, 3);
  assert.equal(awal.skor, 0);
  assert.equal(awal.nyawa, 0);
  assert.equal(sisaNyawa(awal), 3);
  assert.equal(targetRatingBertahan(awal), RATING_AWAL);
  assert.deepEqual(daftarHasilBertahan(awal), []);
});

test("jejak hasil mengikuti urutan soal: benar, benar, benar, salah", () => {
  gudang.clear();
  let state = buatAwalBertahan();
  for (let i = 0; i < 3; i++) state = catatBenar(state);
  state = catatSalah(state);

  assert.deepEqual(daftarHasilBertahan(state), [true, true, true, false]);
  assert.equal(state.skor, 3);
  assert.equal(state.nyawa, 1);
  assert.equal(state.targetRating, RATING_AWAL + 3 * 70, "target naik 70 tiap jawaban benar");
  assert.equal(bertahanSelesai(state), false);
});

test("dua kesalahan berikutnya tetap tercatat sampai nyawa ketiga mengakhiri sesi", () => {
  gudang.clear();
  let state = buatAwalBertahan();
  state = catatSalah(catatSalah(catatSalah(state)));

  assert.deepEqual(daftarHasilBertahan(state), [false, false, false]);
  assert.equal(sisaNyawa(state), 0);
  assert.equal(bertahanSelesai(state), true);
  assert.deepEqual(catatBenar(state), state, "state selesai tidak berubah lagi");
});

test("reset membersihkan jejak hasil tetapi mempertahankan rekor", () => {
  gudang.clear();
  let state = buatAwalBertahan();
  state = catatBenar(catatBenar(state));
  state = simpanRekor(state);

  const baru = resetBertahan(state);
  assert.deepEqual(daftarHasilBertahan(baru), []);
  assert.equal(baru.skor, 0);
  assert.equal(baru.nyawa, 0);
  assert.equal(baru.terbaik, 2);
});

test("simpanRekor tidak mengubah jejak hasil", () => {
  gudang.clear();
  let state = catatSalah(catatBenar(buatAwalBertahan()));
  state = simpanRekor(state);
  assert.deepEqual(daftarHasilBertahan(state), [true, false]);
});

test("daftarHasilBertahan aman untuk state lama yang belum punya hasil", () => {
  assert.deepEqual(daftarHasilBertahan(null), []);
  assert.deepEqual(daftarHasilBertahan({ skor: 2 }), []);
  assert.deepEqual(daftarHasilBertahan({ hasil: [true] }), [true]);
});
