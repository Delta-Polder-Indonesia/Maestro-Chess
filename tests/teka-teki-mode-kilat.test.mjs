/**
 * Mode Kilat (Rush): 3 pukulan, skor = jawaban benar, skor terbaik tersimpan.
 *
 * Yang diuji di sini adalah inti gunanya mode ini: hitung pukulan pada jawaban
 * salah, hitung poin pada jawaban benar, dan game over setelah pukulan ketiga.
 */
import assert from "node:assert/strict";
import test from "node:test";

import {
  buatAwalRush, catatBenar, catatSalah, resetRush, rushSelesai, sisaPukulan,
  akhiriRush, bacaRushBest, tulisRushBest, simpanRekor,
  JUMLAH_PUKULAN,
} from "../src/halaman/TekaTeki/Teka-Teki Kilat/modeKilat.js";

// Penyimpanan palsu: modul membaca localStorage saat dipanggil (bukan saat
// diimpor), jadi stub ini cukup dipasang sebelum tes berjalan. Setiap tes yang
// menyentuh rekor mengosongkannya lebih dulu agar hasilnya tidak saling bawa.
const gudang = new Map();
globalThis.localStorage = {
  getItem: (kunci) => (gudang.has(kunci) ? gudang.get(kunci) : null),
  setItem: (kunci, nilai) => { gudang.set(kunci, String(nilai)); },
  removeItem: (kunci) => { gudang.delete(kunci); },
};

function kosongkanGudang() {
  gudang.clear();
}

test("konstanta: 3 pukulan sebelum game over", () => {
  assert.equal(JUMLAH_PUKULAN, 3);
});

test("state awal: nol strike, nol skor, belum selesai, terbaik dari penyimpanan", () => {
  const awal = buatAwalRush();
  assert.equal(awal.strikes, 0);
  assert.equal(awal.skor, 0);
  assert.equal(awal.selesai, false);
  assert.equal(awal.terbaik, 0);
});

test("catatBenar: skor bertambah, strike tidak berubah", () => {
  let state = buatAwalRush();
  state = catatBenar(state);
  assert.equal(state.skor, 1);
  assert.equal(state.strikes, 0);
  assert.equal(state.selesai, false);

  state = catatBenar(state);
  assert.equal(state.skor, 2);
});

test("catatSalah: strike bertambah, game over pada pukulan ketiga", () => {
  let state = buatAwalRush();

  state = catatSalah(state);
  assert.equal(state.strikes, 1);
  assert.equal(state.selesai, false);

  state = catatSalah(state);
  assert.equal(state.strikes, 2);
  assert.equal(state.selesai, false);

  state = catatSalah(state);
  assert.equal(state.strikes, 3);
  assert.equal(state.selesai, true);
});

test("rushSelesai: true setelah pukulan ketiga", () => {
  let state = buatAwalRush();
  assert.equal(rushSelesai(state), false);

  state = catatSalah(state);
  state = catatSalah(state);
  assert.equal(rushSelesai(state), false);

  state = catatSalah(state);
  assert.equal(rushSelesai(state), true);
});

test("sisaPukulan: berkurang setiap strike, nol saat game over", () => {
  let state = buatAwalRush();
  assert.equal(sisaPukulan(state), 3);

  state = catatSalah(state);
  assert.equal(sisaPukulan(state), 2);

  state = catatSalah(state);
  assert.equal(sisaPukulan(state), 1);

  state = catatSalah(state);
  assert.equal(sisaPukulan(state), 0);
});

test("resetRush: reset strike dan skor, simpan terbaik jika lebih tinggi", () => {
  let state = buatAwalRush();
  state = catatBenar(state);
  state = catatBenar(state);
  state = catatBenar(state); // skor = 3

  const baru = resetRush(state);
  assert.equal(baru.strikes, 0);
  assert.equal(baru.skor, 0);
  assert.equal(baru.selesai, false);
  assert.equal(baru.terbaik, 3);
  state = baru; // lanjut dari state yang sudah direset

  // Skor lebih rendah tidak mengganti terbaik.
  state = catatBenar(state); // skor = 1
  const baru2 = resetRush(state);
  assert.equal(baru2.terbaik, 3);
});

test("tulisRushBest: rekor tidak pernah turun dan nilai kembarnya rekor", () => {
  kosongkanGudang();
  assert.equal(tulisRushBest(12, 3), 12);

  // Sesi berikutnya lebih buruk: skor rendah TIDAK boleh menimpa rekor lama,
  // dan nilai kembali tetap rekor (bukan skor sesi) untuk panel.
  assert.equal(tulisRushBest(2, 3), 12);
  assert.equal(bacaRushBest(3), 12);
});

test("tulisRushBest: rekor terpisah per durasi", () => {
  kosongkanGudang();
  tulisRushBest(12, 3);
  tulisRushBest(40, 5);
  assert.equal(bacaRushBest(3), 12);
  assert.equal(bacaRushBest(5), 40);

  tulisRushBest(1, 5);
  assert.equal(bacaRushBest(5), 40, "rekor 5 menit tidak turun");
  assert.equal(bacaRushBest(3), 12, "durasi lain tidak tersentuh");
});

test("simpanRekor: waktu habis dengan skor baru menaikkan state.terbaik", () => {
  kosongkanGudang();
  let state = buatAwalRush(3);
  for (let i = 0; i < 7; i++) state = catatBenar(state);
  state = akhiriRush(state, "waktu");
  assert.equal(state.selesai, true);

  const akhir = simpanRekor(state);
  assert.equal(akhir.terbaik, 7, "layar selesai harus menampilkan rekor baru");
  assert.equal(bacaRushBest(3), 7);
});

test("simpanRekor: skor lebih rendah tidak menurunkan rekor", () => {
  kosongkanGudang();
  tulisRushBest(12, 3);
  let state = buatAwalRush(3);
  state = catatBenar(catatBenar(state));

  const akhir = simpanRekor(akhiriRush(state, "waktu"));
  assert.equal(akhir.terbaik, 12);
  assert.equal(bacaRushBest(3), 12);
});

test("simpanRekor: habis pukulan ketiga juga menyimpan rekor", () => {
  kosongkanGudang();
  let state = buatAwalRush(5);
  state = catatBenar(catatBenar(catatBenar(state)));
  state = catatSalah(catatSalah(catatSalah(state)));
  assert.equal(state.selesai, true);

  const akhir = simpanRekor(state);
  assert.equal(akhir.terbaik, 3);
  assert.equal(bacaRushBest(5), 3);
});

test("catatSalah tidak bertindak lanjut setelah game over", () => {
  let state = buatAwalRush();
  state = catatSalah(state);
  state = catatSalah(state);
  state = catatSalah(state); // selesai = true

  const setelah = catatSalah(state);
  assert.equal(setelah.strikes, 3);
  assert.equal(setelah.selesai, true);
});
