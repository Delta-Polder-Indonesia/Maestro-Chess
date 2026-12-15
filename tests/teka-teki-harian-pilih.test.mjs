// Pemilihan soal harian: entri yang tanggalnya cocok, atau cadangan
// deterministik bila snapshot tidak memuat tanggal itu.
import assert from "node:assert/strict";
import test from "node:test";

import { buatPemuatJsx } from "./bantuImporJsx.mjs";

// Modul harian membaca penyimpanan lewat fasad sesi; tes ini tidak menguji
// penyimpanan, jadi fasadnya diganti tiruan tanpa localStorage.
const simpanan = new Map();
const muat = buatPemuatJsx({
  "src/modul/sesi/preferensi.js": {
    bacaAngka: (kunci, bawaan = 0) => Number(simpanan.get(kunci) ?? bawaan),
    bacaTeks: (kunci, bawaan = "") => simpanan.get(kunci) ?? bawaan,
    tulis: (kunci, nilai) => { if (nilai) simpanan.set(kunci, nilai); else simpanan.delete(kunci); },
  },
});
const {
  pilihSoalHarian, indeksHarian, buatAwalHarian, catatBenar, catatSalah,
  resetHarian, simpanHarianSelesai, tanggalKalenderLokal,
} = muat("src/halaman/TekaTeki/harian/modeHarian.js");
const { bacaSesiTersimpan, tulisSesiTersimpan, cariSoalTersimpan } = muat(
  "src/halaman/TekaTeki/logika/sesiTersimpan.js",
);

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


test("hasil Harian dipulihkan hanya untuk tanggal yang sama", () => {
  const awal = buatAwalHarian("2026-01-02");
  const selesai = catatBenar(awal);
  simpanHarianSelesai(selesai);
  assert.equal(buatAwalHarian("2026-01-02").selesai, true);
  assert.equal(buatAwalHarian("2026-01-02").status, "benar");
  assert.equal(buatAwalHarian("2026-01-03").selesai, false);
});

test("jawaban salah juga tersimpan sebagai penyelesaian harian", () => {
  const selesai = catatSalah(buatAwalHarian("2026-01-04"));
  simpanHarianSelesai(selesai);
  const pulih = buatAwalHarian("2026-01-04");
  assert.equal(pulih.selesai, true);
  assert.equal(pulih.status, "salah");
  assert.equal(pulih.skor, 0);
});

test("Main Lagi menghapus hasil lama agar percobaan ulang dapat dimulai", () => {
  const selesai = catatBenar(buatAwalHarian("2026-01-05"));
  simpanHarianSelesai(selesai);
  const ulang = resetHarian(selesai, "2026-01-05");
  assert.equal(ulang.selesai, false);
  assert.equal(buatAwalHarian("2026-01-05").selesai, false);
});

test("tanggal Harian memakai kalender lokal, bukan UTC", () => {
  const tengahMalamLokal = new Date(2026, 11, 2, 0, 30, 0);
  assert.equal(tanggalKalenderLokal(tengahMalamLokal), "2026-12-02");
});

test("sesi dipulihkan untuk mode dan sumber yang sama", () => {
  tulisSesiTersimpan({
    sumber: "rating", mode: "rating", soalId: "rating-42", indeks: 2,
    langkahNyata: [{ from: "e2", to: "e4" }, { from: "e7", to: "e5" }], status: "belum",
  });
  assert.deepEqual(bacaSesiTersimpan("rating", "rating"), {
    soalId: "rating-42", mode: "rating", indeks: 2,
    langkahNyata: [{ from: "e2", to: "e4" }, { from: "e7", to: "e5" }],
  });
  assert.equal(bacaSesiTersimpan("rating", "kilat"), null);
  assert.equal(bacaSesiTersimpan("skakmat", "rating"), null);
});

test("sesi lama tanpa mode hanya dianggap milik Review", () => {
  simpanan.set("puzzleSesiAktif", JSON.stringify({
    sumber: "skakmat", soalId: "old-1", indeks: 0, langkahNyata: [], status: "belum",
  }));
  assert.equal(bacaSesiTersimpan("skakmat", "review").soalId, "old-1");
  assert.equal(bacaSesiTersimpan("skakmat", "rating"), null);
});

test("sesi selesai atau langkah rusak tidak dipulihkan", () => {
  tulisSesiTersimpan({
    sumber: "skakmat", mode: "review", soalId: "done", indeks: 1,
    langkahNyata: [{ from: "e2", to: "e4" }], status: "benar",
  });
  assert.equal(bacaSesiTersimpan("skakmat", "review"), null);
  simpanan.set("puzzleSesiAktif", JSON.stringify({
    sumber: "skakmat", mode: "review", soalId: "bad", indeks: 1,
    langkahNyata: [{ from: null, to: "e4" }], status: "belum",
  }));
  assert.equal(bacaSesiTersimpan("skakmat", "review"), null);
});

test("mode run (kesalahan, kilat, bertahan, rentetan) tidak pernah menimpa atau memulihkan puzzleSesiAktif", () => {
  simpanan.clear();
  tulisSesiTersimpan({
    sumber: "skakmat", mode: "review", soalId: "review-aktif", indeks: 2,
    langkahNyata: [{ from: "d1", to: "d7" }, { from: "g8", to: "f8" }], status: "belum",
  });
  for (const modeRun of ["kesalahan", "kilat", "bertahan", "rentetan"]) {
    tulisSesiTersimpan({
      sumber: "rating", mode: modeRun, soalId: `soal-${modeRun}`, indeks: 0,
      langkahNyata: [], status: "belum",
    });
    assert.equal(bacaSesiTersimpan("rating", modeRun), null, `${modeRun} tidak memiliki sesi aktif tersimpan`);
  }
  const pulihReview = bacaSesiTersimpan("skakmat", "review");
  assert.equal(pulihReview?.soalId, "review-aktif", "sesi aktif Review tetap utuh dan tidak tertimpa");
  assert.equal(pulihReview?.indeks, 2);
});

test("ID soal tersimpan dicari langsung dari kolam, bukan memilih acak lagi", () => {
  const kolam = [{ id: "soal-1" }, { id: "soal-2" }, { id: "soal-3" }];
  assert.equal(cariSoalTersimpan(kolam, { soalId: "soal-2" }), kolam[1]);
  assert.equal(cariSoalTersimpan(kolam, { soalId: "hilang" }), null);
  assert.equal(cariSoalTersimpan(kolam, null), null);
});
