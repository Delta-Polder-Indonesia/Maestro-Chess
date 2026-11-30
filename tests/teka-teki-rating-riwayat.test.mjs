/**
 * Aturan khas "Soal Rating": satu soal hanya menggeser rating sekali dan
 * jendela rating melebar bertahap bila tidak ada soal pas yang belum dipakai.
 *
 * Yang diuji di sini adalah logika murninya, bukan tampilan React.
 */
import assert from "node:assert/strict";
import test from "node:test";

import {
  KUNCI_ATTEMPT, bacaAttempts, catatAttempt, seenIds,
} from "../src/halaman/TekaTeki/logika/riwayatRating.js";
import { pilihSoalRating } from "../src/halaman/TekaTeki/logika/modeLatihan.js";

function gudang() {
  const simpan = new Map();
  return {
    simpan,
    baca: (kunci, bawaan) => simpan.get(kunci) ?? bawaan,
    tulis: (kunci, nilai) => { simpan.set(kunci, nilai); return true; },
  };
}

test("riwayat attempt: id yang sama menggantikan entri lama", () => {
  const { simpan, baca, tulis } = gudang();
  let daftar = [];
  daftar = catatAttempt(daftar, { id: "a", rating: 1100, benar: true, ratingAfter: 1112, waktu: 3 }, tulis);
  daftar = catatAttempt(daftar, { id: "b", rating: 1200, benar: false, ratingAfter: 1190 }, tulis);
  daftar = catatAttempt(daftar, { id: "a", rating: 1100, benar: false, terbantu: true, ratingAfter: 1200 }, tulis);

  assert.equal(daftar.length, 2, "id 'a' tidak menumpuk");
  assert.equal(daftar[0].id, "a", "entri terbaru di depan");
  assert.equal(daftar[0].terbantu, true, "catatan lama diganti seluruhnya");
  assert.deepEqual(seenIds(daftar), ["a", "b"]);

  const tersimpan = JSON.parse(simpan.get(KUNCI_ATTEMPT));
  assert.deepEqual(tersimpan.map((entri) => entri.id), ["a", "b"]);
  assert.deepEqual(bacaAttempts(baca).map((entri) => entri.id), ["a", "b"]);
});

test("riwayat attempt tetap hidup bila penyimpanan diblokir", () => {
  const daftar = catatAttempt([], { id: "x", rating: 1200 }, () => { throw new Error("diblokir"); });
  assert.equal(daftar.length, 1);
  assert.equal(daftar[0].id, "x");
});

test("data riwayat rusak jatuh ke daftar kosong, bukan melempar", () => {
  const baca = () => "{bukan-json";
  assert.deepEqual(bacaAttempts(baca), []);
});

test("pemilih rating melebar bertahap dan melewati soal lama", () => {
  const dekat = { id: "dekat", rating: 1200, jenis: "skakmat" };
  const sedang = { id: "sedang", rating: 1450, jenis: "skakmat" };
  const jauh = { id: "jauh", rating: 1900, jenis: "skakmat" };
  const semua = [dekat, sedang, jauh];
  const acak = () => 0;

  assert.equal(pilihSoalRating(semua, { ratingPemain: 1200, acak }).id, "dekat");
  assert.equal(pilihSoalRating(semua, { ratingPemain: 1200, terpakai: ["dekat"], acak }).id, "sedang");
  assert.equal(
    pilihSoalRating(semua, { ratingPemain: 1200, terpakai: ["dekat", "sedang"], acak }).id,
    "jauh",
    "jendela diperlebar sebelum mengulang soal lama",
  );
});

test("bila semua soal pernah dipakai, pemilih mengulang daripada kosong", () => {
  const semua = [
    { id: "dekat", rating: 1200, jenis: "skakmat" },
    { id: "jauh", rating: 1900, jenis: "skakmat" },
  ];
  assert.equal(
    pilihSoalRating(semua, { ratingPemain: 1200, terpakai: ["dekat", "jauh"], acak: () => 0 }).id,
    "dekat",
  );
});
