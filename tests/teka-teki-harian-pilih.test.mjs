// Pemilihan soal harian: entri yang tanggalnya cocok, atau cadangan
// deterministik bila snapshot tidak memuat tanggal itu.
import assert from "node:assert/strict";
import test from "node:test";

import { buatPemuatJsx } from "./bantuImporJsx.mjs";

// Modul harian membaca penyimpanan lewat fasad sesi; tes ini tidak menguji
// penyimpanan, jadi fasadnya diganti tiruan tanpa localStorage.
const muat = buatPemuatJsx({
  "src/modul/sesi/preferensi.js": { bacaAngka: () => 0, tulis: () => {} },
});
const { pilihSoalHarian, indeksHarian } = muat("src/halaman/TekaTeki/harian/modeHarian.js");

const SOAL = [
  { id: "harian-2026-01-01", tanggal: "2026-01-01" },
  { id: "harian-2026-01-02", tanggal: "2026-01-02" },
  { id: "harian-2026-01-03", tanggal: "2026-01-03" },
];

test("tanggal yang ada di snapshot dipilih apa adanya", () => {
  const pilihan = pilihSoalHarian(SOAL, "2026-01-02");
  assert.deepEqual(pilihan, { soal: SOAL[1], cadangan: false });
});

test("tanggal tanpa entri memakai indeks deterministik dan ditandai cadangan", () => {
  const pertama = pilihSoalHarian(SOAL, "2026-05-05");
  const kedua = pilihSoalHarian(SOAL, "2026-05-05");
  assert.equal(pertama.cadangan, true);
  assert.equal(pertama.soal, SOAL[indeksHarian("2026-05-05", SOAL.length)]);
  assert.equal(kedua.soal, pertama.soal, "pemilihan cadangan tidak berubah antar panggilan");
});

test("kolam kosong atau tanggal kosong tidak menghasilkan soal", () => {
  assert.equal(pilihSoalHarian([], "2026-01-01"), null);
  assert.equal(pilihSoalHarian(null, "2026-01-01"), null);
  assert.equal(pilihSoalHarian(SOAL, ""), null);
});

test("indeks harian selalu di dalam rentang kolam", () => {
  for (let hari = 1; hari <= 366; hari++) {
    const tanggal = new Date(Date.UTC(2026, 0, hari)).toISOString().slice(0, 10);
    const indeks = indeksHarian(tanggal, SOAL.length);
    assert.ok(Number.isInteger(indeks) && indeks >= 0 && indeks < SOAL.length, `indeks ${indeks} untuk ${tanggal}`);
  }
});
