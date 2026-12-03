/**
 * Mode "Soal Rating": rentang soal mengikuti rating pemain.
 *
 * Yang diuji di sini adalah inti gunanya mode ini, bukan detail tampilan:
 * jendela rating harus (a) mengikuti rating pemain, (b) tetap utuh saat
 * menabrak batas bawah/atas — digeser, bukan dipotong, dan (c) tidak menebak
 * saat rating belum masuk akal.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import * as mode from "../src/halaman/TekaTeki/logika/modeTekaTeki.js";
import { BATAS_RATING, JENDELA_RATING, RATING_SOAL_TERTINGGI, rentangEfektif, rentangUntukMode } from "../src/halaman/TekaTeki/logika/modeLatihan.js";

const modeRating = mode.cariMode("rating");
const modeReview = mode.cariMode("review");

test("kartu Soal Rating sudah hidup dan menyatakan rentangnya mengikuti rating", () => {
  assert.ok(modeRating, "mode rating terdaftar");
  assert.equal(modeRating.segera, false, "kartunya bisa diklik");
  assert.equal(modeRating.rentangDariRating, true, "rentangnya dari rating pemain");
  assert.equal(modeReview.rentangDariRating, undefined, "mode review memakai pengaturan tersimpan");
  assert.equal(mode.modeSah("rating"), true);
  assert.equal(mode.modeSah("tidak-ada"), false);
  assert.equal(mode.MODE_BAWAAN, "review");
});

test("jendela rating mengikuti rating pemain", () => {
  const { ratingMin, ratingMax } = rentangUntukMode(modeRating, 1500);
  assert.equal(ratingMax - ratingMin, JENDELA_RATING.bawah + JENDELA_RATING.atas, "lebar jendela tetap");
  assert.ok(ratingMin < 1500 && 1500 < ratingMax, "rating pemain ada di dalam jendela");
  assert.equal(ratingMin, 1500 - JENDELA_RATING.bawah);
  assert.equal(ratingMax, 1500 + JENDELA_RATING.atas);

  // Naik 200: jendela ikut naik 200, bukan melebar.
  const naik = rentangUntukMode(modeRating, 1700);
  assert.equal(naik.ratingMin - ratingMin, 200);
  assert.equal(naik.ratingMax - ratingMax, 200);

  // Pemain baru (rating awal Glicko) tetap dapat jendela yang bermakna.
  const pemula = rentangUntukMode(modeRating, 1200);
  assert.equal(pemula.ratingMin, 1200 - JENDELA_RATING.bawah);
  assert.equal(pemula.ratingMax, 1200 + JENDELA_RATING.atas);
});

test("jendela digeser utuh di batas, tidak dipotong jadi sempit", () => {
  const bawah = rentangUntukMode(modeRating, BATAS_RATING.min);
  assert.equal(bawah.ratingMin, BATAS_RATING.min, "menempel batas bawah");
  assert.equal(
    bawah.ratingMax - bawah.ratingMin,
    JENDELA_RATING.bawah + JENDELA_RATING.atas,
    "lebar tetap walau menabrak batas bawah",
  );

  /*
   * Di ujung atas, jendela TIDAK menempel batas pengaturan (2800) melainkan
   * berhenti di sekitar soal tersulit yang benar-benar ada. Sebabnya: kumpulan
   * soal hanya sampai ±2567, sehingga jendela 2650–2950 berisi nol soal dan
   * latihan berhenti dengan "tidak ada kandidat".
   */
  const atas = rentangUntukMode(modeRating, BATAS_RATING.maks);
  assert.ok(atas.ratingMax < BATAS_RATING.maks, "jendela tidak terbang ke wilayah tanpa soal");
  assert.equal(
    atas.ratingMax - atas.ratingMin,
    JENDELA_RATING.bawah + JENDELA_RATING.atas,
    "lebar tetap walau rating di atas soal tersulit",
  );
  assert.equal(
    atas.ratingMin,
    RATING_SOAL_TERTINGGI - JENDELA_RATING.bawah,
    "titik tengah dijepit ke soal tersulit",
  );
  assert.ok(atas.ratingMax <= BATAS_RATING.maks, "tetap di dalam batas pengaturan");
});

test("rating yang belum masuk akal tidak ditebak", () => {
  for (const aneh of [null, undefined, 0, -5, Number.NaN, "abc", Infinity]) {
    assert.equal(rentangUntukMode(modeRating, aneh), null, `rating ${String(aneh)} tidak dipakai`);
  }
  // Angka berbentuk teks dari penyimpanan tetap diterima.
  assert.deepEqual(rentangUntukMode(modeRating, "1600"), rentangUntukMode(modeRating, 1600));
});

test("rentang efektif: mode menentukan, selain itu preferensi tersimpan", () => {
  const prefs = { ratingMin: 1000, ratingMax: 1200, progresif: false };

  // Mode review: preferensi pemain apa adanya.
  const review = rentangEfektif({ mode: modeReview, ratingPemain: 1800, prefs });
  assert.deepEqual(review, { ratingMin: 1000, ratingMax: 1200, progresif: false, dariMode: false });

  // Mode rating: preferensi diabaikan, rating pemain yang menentukan.
  const rating = rentangEfektif({ mode: modeRating, ratingPemain: 1800, prefs });
  assert.equal(rating.dariMode, true);
  assert.equal(rating.progresif, false, "mode rating tidak memakai progresif");
  assert.equal(rating.ratingMin, 1800 - JENDELA_RATING.bawah);

  // Mode rating tanpa rating sah: jatuh ke preferensi, ditandai bukan dari mode
  // supaya layar tidak menampilkan keterangan rentang yang keliru.
  const tanpaRating = rentangEfektif({ mode: modeRating, ratingPemain: null, prefs });
  assert.equal(tanpaRating.dariMode, false);
  assert.equal(tanpaRating.ratingMin, 1000);

  // Progresif tetap dihormati di mode yang tidak menentukan rentangnya sendiri.
  const progresif = rentangEfektif({ mode: modeReview, ratingPemain: 1800, prefs: { ...prefs, progresif: true } });
  assert.equal(progresif.progresif, true);
});

test("pintu masuk mode: beranda mengirim kunci, layar membacanya", () => {
  const papan = readFileSync(new URL("../src/halaman/Analisa/komponen/nav/layarPapan.jsx", import.meta.url), "utf8");
  assert.ok(papan.includes("onTekaTeki?.(mode.kunci)"), "kartu mengirim kunci mode yang diklik");

  const area = readFileSync(new URL("../src/halaman/Analisa/komponen/areaKerja.jsx", import.meta.url), "utf8");
  assert.ok(area.includes('tulis("puzzleMode", mode)'), "preferensi global tetap menjadi nilai awal tab baru");
  assert.ok(area.includes("catat(tab.id, { modeTekaTeki: mode })"), "mode disimpan pada tab yang membukanya");

  const layar = readFileSync(new URL("../src/halaman/TekaTeki/TekaTeki.jsx", import.meta.url), "utf8");
  assert.ok(layar.includes("rentangEfektif"), "layar memakai rentang efektif");
  assert.ok(layar.includes("modeAwal ?? prefs.mode"), "mode tab menjadi sumber kebenaran, preferensi hanya cadangan");
  assert.ok(layar.includes("cariMode(modeEfektif)"), "layar membaca mode efektif tab");
  assert.ok(layar.includes("modeInfo={rentang.dariMode ? rentang : null}"), "keterangan hanya untuk mode yang menentukan rentang");
});

test("mode tersimpan disaring: kunci asing jatuh ke mode bawaan", () => {
  const berkas = readFileSync(new URL("../src/halaman/TekaTeki/logika/usePreferensiTekaTeki.js", import.meta.url), "utf8");
  assert.ok(berkas.includes("modeSah(tersimpan) ? tersimpan : MODE_BAWAAN"), "nilai tersimpan tak dikenal tidak dipakai");
  assert.ok(berkas.includes('bacaTeks("puzzleMode"'), "mode dibaca dari penyimpanan preferensi");
});

test("mode Kilat memakai kumpulan Soal Rating, jadi lawan yang membuka soal", async () => {
  const modeKilat = mode.cariMode("kilat");
  assert.equal(modeKilat.sumber, "rating", "berkas soal yang sama dengan Soal Rating");
  assert.equal(modeKilat.rentangDariRating, true, "jendela rating mengikuti rating pemain");

  // Bukti dari berkasnya: setiap soal rating menyimpan pembuka lawan, sehingga
  // sesi memainkan satu langkah lawan sebelum giliran pemain.
  const mod = await import("../src/modul/tekaTeki/index.js");
  const data = JSON.parse(readFileSync(new URL("../public/data/teka-teki-rating.json", import.meta.url), "utf8"));
  const soal = mod.normalisasiBerkas(data, "rating");
  assert.equal(soal.length, 240);
  assert.ok(soal.every((s) => s.pembuka), "semua soal punya pembuka lawan");
  assert.ok(soal.every((s) => s.pihak !== s.giliranFen), "pemain memegang pihak yang tidak jalan di FEN");
});

test("pemain berating sangat tinggi tetap mendapat soal, bukan layar kosong", async () => {
  const { readFileSync } = await import("node:fs");
  const mod = await import("../src/modul/tekaTeki/index.js");
  const { RATING_SOAL_TERTINGGI } = await import("../src/halaman/TekaTeki/logika/modeLatihan.js");

  // Patokan konstanta harus benar-benar di bawah soal tersulit yang ada.
  const data = JSON.parse(readFileSync(new URL("../public/data/teka-teki.json", import.meta.url), "utf8"));
  const soal = mod.normalisasiBerkas(data);
  const tertinggi = soal.reduce((maks, s) => Math.max(maks, s.rating), 0);
  assert.ok(
    RATING_SOAL_TERTINGGI <= tertinggi,
    `patokan ${RATING_SOAL_TERTINGGI} harus ≤ soal tersulit (${tertinggi})`,
  );

  // Untuk rating apa pun, termasuk di atas soal tersulit, pilihan soal tidak kosong.
  for (const rating of [600, 1200, 2000, 2400, tertinggi, tertinggi + 100, BATAS_RATING.maks]) {
    const w = rentangUntukMode(modeRating, rating);
    const dipilih = mod.pilihSoal(soal, { ratingMin: w.ratingMin, ratingMax: w.ratingMax });
    assert.ok(dipilih, `rating ${rating} harus tetap mendapat soal (jendela ${w.ratingMin}–${w.ratingMax})`);
    assert.ok(dipilih.rating >= w.ratingMin && dipilih.rating <= w.ratingMax, "soal berada di dalam jendela");
  }
});
