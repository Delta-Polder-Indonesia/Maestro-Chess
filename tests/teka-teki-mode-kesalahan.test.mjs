/**
 * Mode Kesalahan (My Mistakes): pemain melihat posisi 2 ply sebelum kesalahan
 * lama dan harus mencari langkah terbaik — bukan mengulangi kesalahan. Satu
 * jawaban salah mengakhiri latihan (game over). Skor = jumlah kesalahan yang
 * berhasil dikoreksi. Skor terbaik disimpan perangkat.
 */
import assert from "node:assert/strict";
import test from "node:test";

import {
  buatAwalKesalahan, catatBenar, catatSalah, resetKesalahan,
  kesalahanSelesai, kesalahanSaatIni, adaKesalahanBerikutnya,
} from "../src/halaman/TekaTeki/Teka-Teki/modeKesalahan.js";

const entriContoh = {
  id: "kesalahan-1",
  fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
  langkah: { from: "e2", to: "e4" },
  langkahTerbaik: { from: "d2", to: "d4" },
  tanggal: "2026-01-01",
};

test("state awal: daftar dari penyimpanan, nol skor, belum selesai, terbaik dari penyimpanan, indeks 0", () => {
  const state = buatAwalKesalahan();
  assert.equal(state.skor, 0);
  assert.equal(state.selesai, false);
  assert.equal(state.indeks, 0);
  assert.equal(state.terbaik, 0);
  assert.deepEqual(state.daftar, []);
});

test("catatBenar: skor bertambah dan indeks maju ke entri berikutnya", () => {
  const state = { ...buatAwalKesalahan(), daftar: [entriContoh, { ...entriContoh, id: "kesalahan-2" }] };

  let berikut = catatBenar(state);
  assert.equal(berikut.skor, 1);
  assert.equal(berikut.indeks, 1);
  assert.equal(berikut.selesai, false);

  berikut = catatBenar(berikut);
  assert.equal(berikut.skor, 2);
  assert.equal(berikut.indeks, 2);
});

test("catatSalah: selesai = true (game over pada satu jawaban salah)", () => {
  const state = buatAwalKesalahan();
  const setelah = catatSalah(state);
  assert.equal(setelah.selesai, true);
});

test("catatSalah tidak bertindak lanjut setelah game over", () => {
  let state = catatSalah(buatAwalKesalahan());
  const setelah = catatSalah(state);
  assert.equal(setelah.selesai, true);
});

test("kesalahanSelesai: true setelah catatSalah", () => {
  let state = buatAwalKesalahan();
  assert.equal(kesalahanSelesai(state), false);

  state = catatSalah(state);
  assert.equal(kesalahanSelesai(state), true);
});

test("resetKesalahan: reset skor/selesai/indeks, simpan terbaik jika lebih tinggi", () => {
  let state = { ...buatAwalKesalahan(), skor: 3, terbaik: 1 };
  state = catatBenar(state); // skor = 4, indeks = 1

  const baru = resetKesalahan(state);
  assert.equal(baru.skor, 0);
  assert.equal(baru.selesai, false);
  assert.equal(baru.indeks, 0);
  assert.equal(baru.terbaik, 4);

  // Skor lebih rendah tidak mengganti terbaik.
  state = { ...baru, skor: 2 };
  const baru2 = resetKesalahan(state);
  assert.equal(baru2.terbaik, 4);
});

test("kesalahanSaatIni: entri pada indeks saat ini, null jika kosong", () => {
  const state = { ...buatAwalKesalahan(), daftar: [entriContoh], indeks: 0 };
  assert.deepEqual(kesalahanSaatIni(state), entriContoh);

  const kosong = { ...buatAwalKesalahan(), daftar: [], indeks: 0 };
  assert.equal(kesalahanSaatIni(kosong), null);

  const diLuar = { ...buatAwalKesalahan(), daftar: [entriContoh], indeks: 5 };
  assert.equal(kesalahanSaatIni(diLuar), null);
});

test("adaKesalahanBerikutnya: true bila masih ada entri di depan indeks", () => {
  const state = { ...buatAwalKesalahan(), daftar: [entriContoh, { ...entriContoh, id: "b" }], indeks: 0 };
  assert.equal(adaKesalahanBerikutnya(state), true);

  const terakhir = { ...state, indeks: 1 };
  assert.equal(adaKesalahanBerikutnya(terakhir), false);
});
