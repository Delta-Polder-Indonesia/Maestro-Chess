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
} from "../src/halaman/TekaTeki/rating/riwayatRating.js";
import { pilihSoalRating } from "../src/halaman/TekaTeki/logika/modeLatihan.js";
import { normalisasiSoal } from "../src/modul/tekaTeki/soal.js";
import { posisiAwalPemain } from "../src/modul/tekaTeki/penilai.js";
import buatJejak from "../src/halaman/TekaTeki/logika/jejakLangkah.js";
import pgnDariSoal from "../src/halaman/TekaTeki/logika/pgnDariSoal.js";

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

test("riwayat attempt menyimpan momen kesalahan dan membuang bentuk rusak", () => {
  const { baca, simpan, tulis } = gudang();
  const momen = {
    fen: "7k/8/8/8/8/8/8/4K2R w - - 0 1", salah: "e1e2", benar: { from: "e1", to: "e8" },
  };
  catatAttempt([], { id: "m", rating: 1200, benar: false, momen }, tulis);
  assert.deepEqual(bacaAttempts(baca)[0].momen, momen, "momen dipakai mode Kesalahan");

  simpan.clear();
  catatAttempt([], { id: "x", benar: false, momen: { fen: "", salah: "", benar: null } }, tulis);
  assert.equal(bacaAttempts(baca)[0].momen, null, "momen setengah jadi tidak disimpan");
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

// Contoh nyata dari subset rating: FEN SEBELUM lawan bergerak, moves[0] milik lawan.
const CONTOH_RATING = {
  problemid: "0009B",
  fen: "r2qr1k1/b1p2ppp/pp4n1/P1P1p3/4P1n1/B2P2Pb/3NBP1P/RN1QR1K1 b - - 1 16",
  moves: "b6c5 e2g4 h3g4 d1g4",
  rating: 1084,
  tema: "advantage middlegame short",
};
const FEN_SESUDAH_PEMBUKA =
  "r2qr1k1/b1p2ppp/p5n1/P1p1p3/4P1n1/B2P2Pb/3NBP1P/RN1QR1K1 w - - 0 17";

test("sumber rating memisahkan pembuka lawan dari langkah pemain", () => {
  const soal = normalisasiSoal(CONTOH_RATING, "rating");
  assert.equal(soal.jenis, "rating");
  assert.deepEqual(soal.pembuka, { from: "b6", to: "c5" });
  assert.equal(soal.langkah.length, 3);
  assert.equal(soal.langkah[0].from, "e2", "langkah pertama pemain bukan pembuka lawan");
  assert.equal(soal.pihak, "w", "pemain memakai warna lawan dari giliran FEN");

  // Sumber biasa tetap mempertahankan konvensi "pemain jalan lebih dulu".
  const biasa = normalisasiSoal({ ...CONTOH_RATING, moves: "b6c5;e2g4" }, "skakmat");
  assert.equal(biasa.pembuka, null);
  assert.equal(biasa.giliranFen, "b");
  assert.equal(biasa.pihak, "b");
});

test("posisi awal rating memainkan pembuka lawan lebih dulu", () => {
  const soal = normalisasiSoal(CONTOH_RATING, "rating");
  assert.equal(posisiAwalPemain(soal), FEN_SESUDAH_PEMBUKA);
  assert.equal(posisiAwalPemain(soal.fen), soal.fen, "FEN mentah tidak diubah pemanggil lama");
});

test("jejak dan PGN rating menyertakan pembuka lawan", () => {
  const soal = normalisasiSoal(CONTOH_RATING, "rating");
  const pembuka = [soal.pembuka];
  const jejakAwal = buatJejak(soal, 0, [], { pembukaDimainkan: false });
  assert.equal(jejakAwal.length, 1, "sebelum pembuka diputar, jejak hanya berisi FEN soal");

  const jejakPembuka = buatJejak(soal, 0, pembuka, { pembukaDimainkan: true });
  assert.equal(jejakPembuka.length, 2);
  assert.equal(jejakPembuka[1].fen, FEN_SESUDAH_PEMBUKA);

  const jejakPemain = buatJejak(soal, 1, [...pembuka, soal.langkah[0]], { pembukaDimainkan: true });
  assert.equal(jejakPemain.length, 3, "indeks pemain diberi offset satu");
  assert.equal(jejakPemain[2].warna, "w");

  const pgn = pgnDariSoal(soal);
  assert.match(pgn, /bxc5/, "pembuka lawan ikut tercatat di PGN analisa");
  assert.match(pgn, /Bxg4/, "langkah pemain pertama ikut tercatat");
});
