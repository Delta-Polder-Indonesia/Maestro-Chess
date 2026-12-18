// Kontrak logika murni LatihanRepertoar: pohon repertoar (tambah langkah,
// cari fen, statistik, notasi, sorot langkah terakhir) dan deck latihan
// (bangun/sinkron/status/tinjau FSRS, format interval). Perilaku diadopsi
// dari tree & panel praktik En Croissant (GPL-3.0) sebagai aturan main;
// seluruh kode ditulis ulang untuk repo ini. Tanpa DOM/IndexedDB.
import test from "node:test";
import assert from "node:assert/strict";
import { Chess } from "chess.js";
import {
  FEN_AWAL,
  anakPada,
  awalan,
  buatPohon,
  cariFen,
  langkahTerakhir,
  nodePada,
  notasiLangkah,
  notasiPosisi,
  petakDariUci,
  statistikPohon,
  tambahLangkah,
} from "../src/halaman/LatihanRepertoar/logika/pohonRepertoar.js";
import {
  bangunDeck,
  formatInterval,
  giliran,
  indeksKartuTinjau,
  perbaruiKartu,
  sinkronDeck,
  statistikDeck,
  statusKartu,
  waktuTinjau,
} from "../src/halaman/LatihanRepertoar/logika/deckLogika.js";

const NOW = new Date("2026-06-01T00:00:00Z");

/** Mainkan `san` dari node pada `jalur`; kembalikan pohon+jalur baru. */
function langkah(pohon, jalur, san) {
  const catur = new Chess(nodePada(pohon, jalur).fen);
  const gerak = catur.move(san);
  return tambahLangkah(pohon, jalur, {
    san: gerak.san,
    uci: `${gerak.from}${gerak.to}${gerak.promotion ?? ""}`,
    fen: catur.fen(),
  });
}

/** Susun satu garis dari akar; kembalikan { pohon, jalur } ujung garis. */
function garis(sanList) {
  let pohon = buatPohon();
  let jalur = [];
  for (const san of sanList) {
    const hasil = langkah(pohon, jalur, san);
    pohon = hasil.pohon;
    jalur = hasil.jalur;
  }
  return { pohon, jalur };
}

test("tambahLangkah menyusun jalur, mencari fen, dan tidak memutasi pohon lama", () => {
  const awal = buatPohon();
  const s1 = langkah(awal, [], "d4");
  const s2 = langkah(s1.pohon, s1.jalur, "Nf6");
  const s3 = langkah(s2.pohon, s2.jalur, "c4");
  assert.deepEqual(s1.jalur, [0]);
  assert.deepEqual(s3.jalur, [0, 0, 0]);
  assert.equal(awal.anak.length, 0, "pohon lama tetap kosong (structural sharing)");
  assert.equal(awal.anak[0], undefined);
  assert.deepEqual(cariFen(s3.pohon, nodePada(s3.pohon, s3.jalur).fen), [0, 0, 0]);
  assert.equal(cariFen(s3.pohon, "8/8/8/8/8/8/8/8 b - - 0 1"), null);
  // Langkah berulang dari posisi sama memakai anak yang sudah ada.
  const ulang = tambahLangkah(s3.pohon, [0, 0], {
    san: "c4",
    uci: "c2c4",
    fen: nodePada(s3.pohon, [0, 0, 0]).fen,
  });
  assert.deepEqual(ulang.jalur, [0, 0, 0]);
  assert.equal(anakPada(s3.pohon, [0, 0]).length, 1);
});

test("statistikPohon, awalan, dan notasi mengikuti aturan EC", () => {
  const kosong = buatPohon();
  assert.deepEqual(statistikPohon(kosong), { total: 0, variasi: 1, kedalaman: 0 });
  const { pohon } = garis(["e4", "e5", "Nf3"]);
  assert.deepEqual(statistikPohon(pohon), { total: 3, variasi: 1, kedalaman: 3 });
  assert.equal(awalan([0], [0, 1]), true);
  assert.equal(awalan([0, 1], [0]), false);
  assert.equal(awalan([], []), true);
  // putih baru saja jalan → "1. e4"; hitam baru saja jalan → "1... e5"
  const catur = new Chess();
  const e4 = catur.move("e4");
  assert.equal(notasiLangkah(catur.fen(), e4.san), "1. e4");
  const e5 = catur.move("e5");
  assert.equal(notasiLangkah(catur.fen(), e5.san), "1... e5");
  // label posisi kartu: giliran BERGILIR menentukan pemisah (tanpa -1)
  assert.equal(notasiPosisi(catur.fen(), "Nf3"), "2. Nf3");
  catur.move("Nf3");
  assert.equal(notasiPosisi(catur.fen(), "Nc6"), "2... Nc6");
});

test("sorot langkah terakhir berasal dari uci anak terakhir", () => {
  const { pohon, jalur } = garis(["e4", "e5"]);
  assert.deepEqual(petakDariUci("e7e5"), { from: "e7", to: "e5" });
  assert.deepEqual(langkahTerakhir(pohon, []), null);
  assert.deepEqual(langkahTerakhir(pohon, jalur), { from: "e7", to: "e5" });
});

test("bangunDeck: giliran pemain, akar tak pernah jadi kartu, di luar awalan", () => {
  // e4 e5 Nf3 Nc6 Bb5 — paritas EC: akar selalu dilewati (isPrefix([], start)),
  // kartu putih = posisi giliran putih yang punya anak.
  const { pohon } = garis(["e4", "e5", "Nf3", "Nc6", "Bb5"]);
  const putih = bangunDeck(pohon, "w", [], NOW);
  const hitam = bangunDeck(pohon, "b", [], NOW);
  assert.equal(putih.length, 2, "sesudah e5 (Nf3) dan sesudah Nc6 (Bb5)");
  assert.ok(!putih.some((p) => p.fen === FEN_AWAL), "akar tidak pernah jadi kartu");
  assert.equal(putih[0].answer, "Nf3");
  assert.equal(putih[1].answer, "Bb5");
  assert.ok(putih.every((p) => giliran(p.fen) === "w"));
  assert.equal(hitam.length, 2, "sesudah e4 (e5) dan sesudah Nf3 (Nc6)");
  assert.equal(hitam[0].answer, "e5");
  assert.equal(hitam[1].answer, "Nc6");
  // awalan [0,0] menutup kartu pertama putih
  assert.equal(bangunDeck(pohon, "w", [0, 0], NOW).length, 1);
  assert.equal(bangunDeck(pohon, "w", [0, 0], NOW)[0].answer, "Bb5");
  assert.ok(putih.every((p) => p.card.reps === 0));
});

test("sinkronDeck mempertahankan kartu lama, menyegarkan jawaban, menghitung tambah/hapus", () => {
  const awal = garis(["e4", "e5"]);
  const lama = bangunDeck(awal.pohon, "b", [], NOW);
  assert.equal(lama.length, 1, "kartu hitam: sesudah e4");
  assert.equal(lama[0].answer, "e5");
  // tumbuhkan: e4 e5 Nf3 Nc6 → kartu hitam kedua muncul, kartu lama utuh
  const tumbuh = garis(["e4", "e5", "Nf3", "Nc6"]);
  const sinkron = sinkronDeck(lama, tumbuh.pohon, "b", [], NOW);
  assert.equal(sinkron.posisi.length, 2);
  assert.equal(sinkron.ditambah, 1);
  assert.equal(sinkron.dihapus, 0);
  assert.equal(sinkron.posisi[0].card, lama[0].card, "kartu lama dipertahankan");
  assert.equal(sinkron.posisi[0].answer, "e5");
  // susutkan pohon kembali → kartu kedua hilang
  const susut = sinkronDeck(sinkron.posisi, awal.pohon, "b", [], NOW);
  assert.equal(susut.posisi.length, 1);
  assert.equal(susut.dihapus, 1);
  assert.equal(susut.ditambah, 0);
});

test("status, statistik, dan indeks tinjauan mengikuti getStats/getCardForReview", () => {
  const lewat = new Date(NOW.getTime() - 1000);
  const jauh = new Date(NOW.getTime() + 86400000);
  assert.equal(statusKartu({ reps: 0, due: NOW }, NOW), "belum");
  assert.equal(statusKartu({ reps: 1, due: lewat }, NOW), "jatuhTempo");
  assert.equal(statusKartu({ reps: 1, due: jauh }, NOW), "dilatih");
  const posisi = [
    { fen: "f1", answer: "a", card: { reps: 0, due: NOW } },
    { fen: "f2", answer: "b", card: { reps: 1, due: jauh } },
    { fen: "f3", answer: "c", card: { reps: 1, due: lewat } },
  ];
  const statis = statistikDeck(posisi, NOW);
  assert.deepEqual(
    { belum: statis.belum, jatuhTempo: statis.jatuhTempo, dilatih: statis.dilatih, total: statis.total },
    { belum: 1, jatuhTempo: 1, dilatih: 1, total: 3 },
  );
  assert.equal(statis.berikutnya.getTime(), jauh.getTime());
  // kartu belum dilihat ikut due (EC: due = saat dibuat)
  assert.equal(indeksKartuTinjau(posisi, NOW), 0);
  const semuaJauh = posisi.map((p) => ({ ...p, card: { ...p.card, due: jauh, reps: 1 } }));
  assert.equal(indeksKartuTinjau(semuaJauh, NOW), null);
});

test("perbaruiKartu/waktuTinjau memakai FSRS dan formatInterval meniru EC", () => {
  const kartu = { reps: 0, due: NOW, stability: 0, difficulty: 0, elapsed_days: 0, scheduled_days: 0, lapses: 0, state: 0, last_review: null };
  const hasil = perbaruiKartu(kartu, 1, NOW);
  assert.equal(hasil.log.rating, 1);
  assert.ok(hasil.kartu.reps >= 1);
  assert.ok(hasil.kartu.due.getTime() > NOW.getTime(), "lagi → jatuh tempo menyusul");
  const waktu = waktuTinjau(kartu, NOW);
  for (const nilai of [1, 2, 3, 4]) {
    assert.ok(waktu[nilai] instanceof Date);
    assert.ok(waktu[nilai].getTime() >= NOW.getTime());
  }
  const d = (ms) => new Date(NOW.getTime() + ms);
  assert.equal(formatInterval(d(20000), NOW), "< 1m");
  assert.equal(formatInterval(d(600000), NOW), "10m");
  assert.equal(formatInterval(d(3 * 3600000), NOW), "3h");
  assert.equal(formatInterval(d(5 * 86400000), NOW), "5d");
  assert.equal(formatInterval(d(60 * 86400000), NOW), "2mo");
});
