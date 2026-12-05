/**
 * Pengujian unit & regresi integrasi Tahap 1 (temuan P1: MC-TT-001 s/d MC-TT-004).
 *
 * Berbeda dari tes unit layar yang men-stub hook rating/mode, berkas ini juga
 * merangkai `TekaTeki.jsx` + `useSesiTekaTeki` + `useRatingTekaTeki` + modul
 * mode asli secara utuh di atas penyimpanan memori agar interaksi lintas-hook
 * (seperti mutasi rating yang dulu me-reset Rentetan) teruji nyata.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import * as chessPkg from "chess.js";
import React from "react";
import TestRenderer from "react-test-renderer";

import * as modulTekaTeki from "../src/modul/tekaTeki/index.js";
import { bacaTeks, tulis, tulisBoolean } from "../src/modul/sesi/preferensi.js";
import {
  pilihSoalTarget,
  rentangRatingTersedia,
} from "../src/halaman/TekaTeki/logika/modeLatihan.js";
import {
  bacaRentetanBest,
  buatAwalRentetan,
  catatBenar as catatBenarRentetan,
  catatSalah as catatSalahRentetan,
  hitungTargetRentetan,
  resetRentetan,
  tulisRentetanBest,
} from "../src/halaman/TekaTeki/rentetan/modeRentetan.js";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const { act } = TestRenderer;

function percepatJeda(tes) {
  const asliSet = globalThis.setTimeout;
  globalThis.setTimeout = (fn, jeda, ...sisa) => (
    asliSet(fn, typeof jeda === "number" && jeda >= 50 ? 5 : jeda, ...sisa)
  );
  tes.after(() => { globalThis.setTimeout = asliSet; });
}

const jedaSingkat = (ms = 20) => new Promise((r) => setTimeout(r, ms));

function pasangStorageMemori(tes) {
  const asli = globalThis.localStorage;
  const gudang = new Map();
  globalThis.localStorage = {
    getItem: (k) => (gudang.has(k) ? gudang.get(k) : null),
    setItem: (k, v) => { gudang.set(k, String(v)); },
    removeItem: (k) => { gudang.delete(k); },
    clear: () => { gudang.clear(); },
  };
  tes.after(() => {
    if (asli === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = asli;
  });
  return gudang;
}

function buatSoalRatingUji(id, rating, giliranLawan = "w") {
  // Bila giliranLawan = "w", Putih melangkah pembuka a2-a3 lalu Hitam skakmat e8-e1#.
  // Bila giliranLawan = "b", Hitam melangkah pembuka a7-a6 lalu Putih skakmat e1-e8#.
  if (giliranLawan === "b") {
    return modulTekaTeki.normalisasiSoal({
      problemid: id,
      fen: "7k/p5pp/8/8/8/8/5PPP/4R1K1 b - - 0 1",
      moves: "a7a6 e1e8",
      rating,
      tema: "mateIn1",
    }, "rating");
  }
  return modulTekaTeki.normalisasiSoal({
    problemid: id,
    fen: "4r1k1/5ppp/8/8/8/8/P5PP/7K w - - 0 1",
    moves: "a2a3 e8e1",
    rating,
    tema: "mateIn1",
  }, "rating");
}

function buatSoalBiasaUji(id, rating = 1200) {
  return modulTekaTeki.normalisasiSoal({
    problemid: id,
    fen: "7k/6pp/p7/8/8/8/5PPP/4R1K1 w - - 0 1",
    moves: "e1-e8",
    rating,
    tema: "mateIn1",
  }, "skakmat");
}

function pasangLayarPenuh(tes, { kolamPerSumber = {}, tanggal = "2026-01-01" } = {}) {
  let papanProps = null;
  let panelProps = null;
  let panelRatingProps = null;
  let praRushProps = null;

  const muat = buatPemuatJsx({
    "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children },
    "src/lib/i18n.jsx": { useI18n: () => ({ t: (k) => k, bahasa: "id" }) },
    "src/components/ui/index.js": {
      PanelLayar: (p) => React.createElement("div", null, p.children),
    },
    "src/halaman/TekaTeki/logika/useUkuranPapan.js": { default: () => 400 },
    "src/halaman/TekaTeki/papan/papanTekaTeki.jsx": {
      default: (p) => { papanProps = p; return React.createElement("div", { "data-papan": true }); },
    },
    "src/halaman/TekaTeki/komponen/panelTekaTeki.jsx": {
      default: (p) => { panelProps = p; return React.createElement("div", { "data-panel": true }); },
    },
    "src/halaman/TekaTeki/rating/PanelSoalRating.jsx": {
      default: (p) => { panelRatingProps = p; return React.createElement("div", { "data-panel-rating": true }); },
    },
    "src/halaman/TekaTeki/komponen/riwayatLangkah.jsx": { default: () => null },
    "src/halaman/TekaTeki/kilat/layarPraRush.jsx": {
      default: (p) => { praRushProps = p; return React.createElement("div", { "data-pra-rush": true }); },
    },
    "src/modul/tekaTeki/pemuat.js": {
      VERSI_DATA: 1,
      JENIS_SOAL: ["skakmat", "video", "harian", "rating"],
      muatSoal: async (jenis) => kolamPerSumber[jenis] ?? [],
      resetCacheSoal: () => {},
    },
  }, {
    "chess.js": chessPkg,
  });

  // Suntik tanggal kalender deterministik bila mode Harian diuji, sambil tetap
  // mempertahankan seluruh ekspor asli `modeHarian.js`.
  const modeHarianAsli = muat("src/halaman/TekaTeki/harian/modeHarian.js");
  modeHarianAsli.tanggalKalenderLokal = () => tanggal;

  const TekaTeki = muat("src/halaman/TekaTeki/TekaTeki.jsx").default;
  const PanelKesalahan = muat("src/halaman/TekaTeki/kesalahan/PanelKesalahan.jsx").default;
  let renderer = null;
  tes.after(() => { if (renderer) act(() => renderer.unmount()); });

  return {
    PanelKesalahan,
    async mount() {
      await act(async () => { renderer = TestRenderer.create(React.createElement(TekaTeki)); });
      return this;
    },
    papan: () => papanProps,
    panel: () => panelProps,
    panelRating: () => panelRatingProps,
    praRush: () => praRushProps,
    sesi: () => panelProps?.sesi ?? panelRatingProps?.sesi,
    ratingObj: () => panelProps?.rating ?? panelRatingProps?.rating,
    async tungguEfek() {
      await act(async () => { await jedaSingkat(); });
    },
    async jalankan(fn) {
      await act(async () => { await fn(); });
    },
    unmount() {
      if (renderer) {
        act(() => renderer.unmount());
        renderer = null;
      }
    },
  };
}

/* ==========================================================================
 * MC-TT-001 — Isolasi rating pemain & ketahanan Mode Rentetan
 * ========================================================================== */

test("MC-TT-001: modeRentetan langsung menyimpan rekor saat tercapai dan tidak pernah menurunkan rekor lama", (tes) => {
  pasangStorageMemori(tes);
  let state = buatAwalRentetan(1350);
  assert.equal(state.skor, 0);
  assert.equal(state.terbaik, 0);
  assert.equal(state.targetRating, 1050);

  state = catatBenarRentetan(state);
  assert.equal(state.skor, 1);
  assert.equal(state.terbaik, 1);
  assert.equal(bacaTeks("puzzleRentetanBest"), "1", "rekor tersimpan seketika tanpa menunggu reset");
  assert.equal(state.targetRating, 1080);

  state = catatBenarRentetan(state);
  assert.equal(state.skor, 2);
  assert.equal(state.terbaik, 2);
  assert.equal(bacaRentetanBest(), 2);

  tulisRentetanBest(1);
  assert.equal(bacaRentetanBest(), 2, "tulisRentetanBest tidak boleh menurunkan rekor yang sudah lebih tinggi");

  const kalah = catatSalahRentetan(state);
  assert.equal(kalah.selesai, true);
  assert.equal(kalah.terbaik, 2);
  assert.equal(catatBenarRentetan(kalah), kalah, "state tamat tidak bertambah lagi");

  const ulang = resetRentetan(kalah, 1400);
  assert.equal(ulang.skor, 0);
  assert.equal(ulang.selesai, false);
  assert.equal(ulang.terbaik, 2);
  assert.equal(ulang.targetRating, 1100);
  assert.equal(hitungTargetRentetan(null, 0), 900, "rating tidak sah jatuh ke RATING_AWAL (1200 - 300 = 900)");
});

test("MC-TT-001: bermain Rentetan menaikkan skor beruntun, mengunci Game Over saat salah, dan tidak mengubah rating Glicko", async (tes) => {
  pasangStorageMemori(tes);
  percepatJeda(tes);
  tulis("puzzleMode", "rentetan");

  const kolamRating = [
    buatSoalRatingUji(1, 1010, "b"),
    buatSoalRatingUji(2, 1040, "b"),
    buatSoalRatingUji(3, 1070, "b"),
    buatSoalRatingUji(4, 1100, "b"),
  ];
  const layar = await pasangLayarPenuh(tes, { kolamPerSumber: { rating: kolamRating } }).mount();
  const ratingAwal = layar.ratingObj().rating.rating;
  assert.equal(ratingAwal, 1200);

  // Tunggu pembuka lawan soal #1 selesai, lalu jawab benar 3 soal berturut-turut.
  for (let ke = 1; ke <= 3; ke++) {
    await layar.tungguEfek();
    assert.equal(layar.sesi().pembukaSelesai, true);
    await layar.jalankan(() => layar.papan().onLangkah({ from: "e1", to: "e8" }));
    assert.equal(layar.sesi().rentetan.skor, ke, `skor Rentetan bertahan di ${ke}, tidak ter-reset ke 0`);
    assert.equal(layar.sesi().rentetan.selesai, false);
    assert.equal(bacaTeks("puzzleRentetanBest"), String(ke), "rekor Rentetan langsung tersimpan");
    assert.equal(layar.ratingObj().rating.rating, 1200, "rating Glicko pemain tidak berubah di mode Rentetan");
    assert.equal(bacaTeks("puzzleRatingGlicko"), null, "storage rating tidak disentuh mode Rentetan");
    // Biarkan timer auto-advance membuka soal berikutnya.
    await layar.tungguEfek();
  }

  // Pada soal ke-4, mainkan langkah sah yang SALAH (Rf1, bukan Re8#): wajib langsung Game Over dan terkunci.
  await layar.tungguEfek();
  await layar.jalankan(() => layar.papan().onLangkah({ from: "e1", to: "f1" }));
  assert.equal(layar.sesi().rentetan.selesai, true, "langkah salah mengakhiri Rentetan");
  assert.equal(layar.sesi().rentetan.skor, 3, "skor akhir Rentetan tetap 3");
  assert.equal(layar.sesi().rentetan.terbaik, 3);
  assert.equal(layar.sesi().belumSelesai, false, "Game Over tidak dibatalkan oleh efek rating");
  assert.equal(layar.papan().terkunci, true, "papan terkunci setelah Game Over");
  assert.equal(layar.ratingObj().rating.rating, 1200, "langkah salah Rentetan tidak menurunkan rating pemain");
});

test("MC-TT-001: mode Review (termasuk petunjuk/solusi), Kilat, Bertahan, dan Harian tidak mengubah rating; hanya mode Rating murni yang mengubahnya", async (tes) => {
  pasangStorageMemori(tes);
  percepatJeda(tes);

  const kolamSkakmat = [buatSoalBiasaUji(10, 1300), buatSoalBiasaUji(11, 1320)];
  const kolamHarian = [{
    ...modulTekaTeki.normalisasiSoal({
      tanggal: "2026-01-01",
      fen: "7k/6pp/p7/8/8/8/5PPP/4R1K1 w - - 0 1",
      langkah: "e1-e8",
    }, "harian"),
  }];
  const kolamRating = [
    buatSoalRatingUji(21, 1250, "b"),
    buatSoalRatingUji(22, 1280, "b"),
    buatSoalRatingUji(23, 1300, "b"),
  ];
  const kolamPerSumber = { skakmat: kolamSkakmat, harian: kolamHarian, rating: kolamRating };

  // 1) Review dengan petunjuk + lihat solusi + jawaban benar: rating tidak berubah.
  tulis("puzzleMode", "review");
  tulisBoolean("puzzleLompatCepat", false);
  let layar = await pasangLayarPenuh(tes, { kolamPerSumber }).mount();
  await layar.jalankan(() => layar.sesi().ambilPetunjuk());
  assert.equal(layar.ratingObj().rating.rating, 1200, "petunjuk di Review tidak mengurangi rating");
  await layar.jalankan(() => layar.sesi().lihatSolusi());
  assert.equal(layar.ratingObj().rating.rating, 1200, "lihat solusi di Review tidak mengurangi rating");
  await layar.jalankan(() => layar.sesi().soalBaru());
  await layar.jalankan(() => layar.papan().onLangkah({ from: "e1", to: "e8" }));
  assert.equal(layar.ratingObj().rating.rating, 1200, "menang di Review tidak mengubah rating");
  layar.unmount();

  // 2) Kilat & Bertahan: menjawab benar/salah tidak mengubah rating.
  for (const modeRush of ["kilat", "bertahan"]) {
    tulis("puzzleMode", modeRush);
    layar = await pasangLayarPenuh(tes, { kolamPerSumber }).mount();
    await layar.jalankan(() => layar.praRush().onMulai());
    await layar.tungguEfek();
    await layar.jalankan(() => layar.papan().onLangkah({ from: "e1", to: "e8" }));
    assert.equal(layar.ratingObj().rating.rating, 1200, `mode ${modeRush} tidak menggeser rating pemain`);
    layar.unmount();
  }

  // 3) Harian: menjawab benar tidak mengubah rating.
  tulis("puzzleMode", "harian");
  layar = await pasangLayarPenuh(tes, { kolamPerSumber }).mount();
  await layar.jalankan(() => layar.papan().onLangkah({ from: "e1", to: "e8" }));
  assert.equal(layar.ratingObj().rating.rating, 1200);
  layar.unmount();

  // 4) Mode Soal Rating: bersih -> naik; terbantu petunjuk -> diam; salah -> turun & simpan momen.
  tulis("puzzleMode", "rating");
  layar = await pasangLayarPenuh(tes, { kolamPerSumber }).mount();
  await layar.tungguEfek();
  await layar.jalankan(() => layar.papan().onLangkah({ from: "e1", to: "e8" }));
  const sesudahMenang = layar.ratingObj().rating.rating;
  assert.ok(sesudahMenang > 1200, "mode Soal Rating tetap menaikkan rating saat dijawab bersih");

  await layar.jalankan(() => layar.sesi().soalBaru());
  await layar.tungguEfek();
  await layar.jalankan(() => layar.sesi().ambilPetunjuk());
  await layar.jalankan(() => layar.papan().onLangkah({ from: "e1", to: "e8" }));
  assert.equal(layar.ratingObj().rating.rating, sesudahMenang, "soal terbantu di mode Rating tidak menggerakkan rating");

  await layar.jalankan(() => layar.sesi().soalBaru());
  await layar.tungguEfek();
  await layar.jalankan(() => layar.papan().onLangkah({ from: "e1", to: "f1" }));
  await layar.jalankan(() => layar.papan().onLangkah({ from: "e1", to: "e8" }));
  assert.ok(layar.ratingObj().rating.rating < sesudahMenang, "jawaban salah lalu tuntas di mode Rating menurunkan rating");
  const riwayatTersimpan = JSON.parse(bacaTeks("puzzleAttempts") ?? "[]");
  assert.ok(riwayatTersimpan.some((u) => u.benar === false && u.momen), "momen salah terekam untuk Pelajari Kesalahan");
  layar.unmount();
});

/* ==========================================================================
 * MC-TT-002 — Orientasi Hitam/Putih, soal terakhir, ulangi, & closure Kesalahan
 * ========================================================================== */

test("MC-TT-002: Pelajari Kesalahan menjaga orientasi Hitam/Putih, menuntaskan hingga soal terakhir tanpa stale closure, dan langsung menyimpan rekor", async (tes) => {
  pasangStorageMemori(tes);
  // Siapkan 2 kesalahan nyata di `puzzleAttempts`: #1 giliran Hitam ("b"), #2 giliran Putih ("w").
  tulis("puzzleAttempts", JSON.stringify([
    {
      id: "rating-hitam",
      rating: 1200,
      benar: false,
      terbantu: false,
      waktuTanda: Date.UTC(2026, 2, 10),
      momen: {
        fen: "4r1k1/5ppp/p7/8/8/8/5PPP/7K b - - 0 1",
        salah: "e8f8",
        benar: { from: "e8", to: "e1" },
      },
    },
    {
      id: "rating-putih",
      rating: 1250,
      benar: false,
      terbantu: false,
      waktuTanda: Date.UTC(2026, 2, 9),
      momen: {
        fen: "7k/6pp/p7/8/8/8/5PPP/4R1K1 w - - 0 1",
        salah: "e1f1",
        benar: { from: "e1", to: "e8" },
      },
    },
  ]));
  tulis("puzzleMode", "kesalahan");

  const layar = await pasangLayarPenuh(tes).mount();

  // Soal #1: giliran Hitam → papan wajib menghadap Hitam ("b").
  assert.equal(layar.sesi().soal.id, "rating-hitam");
  assert.equal(layar.sesi().soal.pihak, "b", "soal kesalahan Hitam membawa pihak 'b'");
  assert.equal(layar.papan().pihak, "b", "papan menghadap Hitam untuk soal kesalahan Hitam");

  // Jawab benar soal #1: skor = 1, rekor tersimpan, dan soal ke-2 TIDAK terpotong.
  await layar.jalankan(() => layar.papan().onLangkah({ from: "e8", to: "e1" }));
  assert.equal(layar.sesi().kesalahan.skor, 1);
  assert.equal(layar.sesi().kesalahan.indeks, 1);
  assert.equal(bacaTeks("puzzleKesalahanBest"), "1", "rekor terbaik tersimpan segera saat tercapai");

  const panel1 = TestRenderer.create(React.createElement(layar.PanelKesalahan, {
    t: (k) => k,
    sesi: layar.sesi(),
    onAnalisa: () => {},
  }));
  assert.ok(panel1.root.findByProps({ children: "tekaTeki.panel.soalBerikutnya" }), "tombol Soal berikutnya tersedia untuk soal ke-2");

  // Uji Ulangi soal ini sebelum lanjut: tidak melompati soal ke-2 maupun menggandakan skor.
  await layar.jalankan(() => layar.sesi().ulangSoal());
  assert.equal(layar.sesi().soal.id, "rating-hitam");
  assert.equal(layar.sesi().kesalahan.indeks, 0);
  assert.equal(layar.sesi().kesalahan.skor, 0);
  assert.equal(layar.sesi().kesalahan.terbaik, 1, "rekor yang sudah dicapai tetap terjaga");
  await layar.jalankan(() => layar.papan().onLangkah({ from: "e8", to: "e1" }));
  assert.equal(layar.sesi().kesalahan.skor, 1);
  assert.equal(layar.sesi().kesalahan.indeks, 1);

  // Klik Soal berikutnya → wajib membuka soal #2 (giliran Putih), bukan mengulang soal #1 karena closure basi.
  await layar.jalankan(() => layar.sesi().soalBaru());
  assert.equal(layar.sesi().soal.id, "rating-putih", "soalBaru membuka soal terakhir, bukan terjebak di indeks 0");
  assert.equal(layar.sesi().soal.pihak, "w");
  assert.equal(layar.papan().pihak, "w", "papan menghadap Putih untuk soal kesalahan Putih");

  // Selesaikan soal terakhir (#2): skor = 2, rekor langsung tersimpan = 2, panel menampilkan Main lagi.
  await layar.jalankan(() => layar.papan().onLangkah({ from: "e1", to: "e8" }));
  assert.equal(layar.sesi().kesalahan.skor, 2);
  assert.equal(layar.sesi().kesalahan.terbaik, 2);
  assert.equal(bacaTeks("puzzleKesalahanBest"), "2", "rekor penuh tersimpan tanpa harus klik Main lagi");

  const panelAkhir = TestRenderer.create(React.createElement(layar.PanelKesalahan, {
    t: (k) => k,
    sesi: layar.sesi(),
    onAnalisa: () => {},
  }));
  assert.ok(panelAkhir.root.findByProps({ children: "tekaTeki.panel.mainLagi" }), "sesi selesai di Main lagi setelah soal terakhir");
  assert.equal(layar.ratingObj().rating.rating, 1200, "Pelajari Kesalahan tidak mengubah rating Glicko pemain");
  panel1.unmount();
  panelAkhir.unmount();
  layar.unmount();

  // Uji 3 entri kesalahan (1 -> 2 -> 3) serta Game Over langsung saat langkah salah.
  tulis("puzzleAttempts", JSON.stringify([
    {
      id: "err-1",
      rating: 1180,
      benar: false,
      terbantu: false,
      waktuTanda: Date.UTC(2026, 2, 12),
      momen: { fen: "7k/6pp/p7/8/8/8/5PPP/4R1K1 w - - 0 1", salah: "e1f1", benar: { from: "e1", to: "e8" } },
    },
    {
      id: "err-2",
      rating: 1210,
      benar: false,
      terbantu: false,
      waktuTanda: Date.UTC(2026, 2, 11),
      momen: { fen: "4r1k1/5ppp/p7/8/8/8/5PPP/7K b - - 0 1", salah: "e8f8", benar: { from: "e8", to: "e1" } },
    },
    {
      id: "err-3",
      rating: 1240,
      benar: false,
      terbantu: false,
      waktuTanda: Date.UTC(2026, 2, 10),
      momen: { fen: "7k/6pp/p7/8/8/8/5PPP/4R1K1 w - - 0 1", salah: "e1f1", benar: { from: "e1", to: "e8" } },
    },
  ]));
  percepatJeda(tes);
  const layar3 = await pasangLayarPenuh(tes).mount();
  assert.equal(layar3.sesi().soal.id, "err-1");
  await layar3.jalankan(() => layar3.papan().onLangkah({ from: "e1", to: "e8" }));
  await layar3.jalankan(() => layar3.sesi().soalBaru());
  assert.equal(layar3.sesi().soal.id, "err-2");
  assert.equal(layar3.papan().pihak, "b");
  await layar3.jalankan(() => layar3.papan().onLangkah({ from: "e8", to: "e1" }));
  await layar3.jalankan(() => layar3.sesi().soalBaru());
  assert.equal(layar3.sesi().soal.id, "err-3");
  // Salah di soal ke-3 langsung Game Over dan mengunci papan, dengan rekor terbaik 2 tetap utuh.
  await layar3.jalankan(() => layar3.papan().onLangkah({ from: "e1", to: "f1" }));
  assert.equal(layar3.sesi().kesalahan.selesai, true);
  assert.equal(layar3.sesi().kesalahan.skor, 2);
  assert.equal(layar3.sesi().belumSelesai, false);
  assert.equal(layar3.papan().terkunci, true);
  layar3.unmount();
});

/* ==========================================================================
 * MC-TT-003 — Pemilihan berbasis target kesulitan Bertahan & Rentetan
 * ========================================================================== */

test("MC-TT-003: pilihSoalTarget mengikuti target di bawah, di dalam, dan di atas batas nyata dataset teka-teki-rating.json", () => {
  const mentah = JSON.parse(readFileSync(new URL("../public/data/teka-teki-rating.json", import.meta.url), "utf8"));
  const kolam = modulTekaTeki.normalisasiBerkas(mentah, "rating");
  const batas = rentangRatingTersedia(kolam);
  assert.deepEqual(batas, { min: 1001, maks: 1598 });

  // 1) Target di bawah batas bawah dataset (mis. awal Bertahan 600): fallback eksplisit ke pita termudah [min, min+100].
  const bawah = pilihSoalTarget(kolam, { targetRating: 600, lebarJendela: 100, acak: () => 0.5 });
  assert.ok(bawah);
  assert.ok(bawah.rating >= batas.min && bawah.rating <= batas.min + 100,
    `target 600 dijepit ke pita termudah [${batas.min}, ${batas.min + 100}], dapat ${bawah.rating}`);

  // 2) Target di dalam rentang dataset: memilih tepat di [target, target+100].
  for (const target of [1050, 1220, 1420]) {
    const dalam = pilihSoalTarget(kolam, { targetRating: target, lebarJendela: 100, acak: () => 0.5 });
    assert.ok(dalam);
    assert.ok(dalam.rating >= target && dalam.rating <= target + 100,
      `target ${target} harus memilih di [${target}, ${target + 100}], dapat ${dalam.rating}`);
  }

  // 3) Target di atas batas atas dataset (mis. 1800 / 2300): fallback eksplisit ke pita tersulit [maks-100, maks].
  for (const target of [1650, 2200]) {
    const atas = pilihSoalTarget(kolam, { targetRating: target, lebarJendela: 100, acak: () => 0.5 });
    assert.ok(atas);
    assert.ok(atas.rating >= batas.maks - 100 && atas.rating <= batas.maks,
      `target ${target} dijepit ke pita tersulit [${batas.maks - 100}, ${batas.maks}], dapat ${atas.rating}`);
  }

  // 4) Target rusak / kosong tidak melempar ReferenceError maupun menghasilkan null selama kolam berating ada.
  for (const rusak of [null, undefined, Number.NaN, -50]) {
    const aman = pilihSoalTarget(kolam, { targetRating: rusak, acak: () => 0 });
    assert.ok(aman && aman.rating >= batas.min && aman.rating <= batas.min + 100);
  }
  assert.equal(rentangRatingTersedia([]), null);
  assert.equal(pilihSoalTarget([], { targetRating: 1200 }), null);
});

test("MC-TT-003: sesi Bertahan dan Rentetan memilih soal mengikuti kenaikan targetRating, bukan ratingPemain statis", async (tes) => {
  pasangStorageMemori(tes);
  percepatJeda(tes);
  // Matikan lompat cepat pengguna untuk sekalian membuktikan Bertahan & Rentetan
  // tetap maju otomatis (karena panel keduanya tidak punya tombol Soal berikutnya).
  tulisBoolean("puzzleLompatCepat", false);
  // Setel rating pemain tinggi (1550) untuk membuktikan Bertahan mulai dari pita
  // bawah (target 600 → pita 600–700), BUKAN sekitar ratingPemain 1550!
  tulis("puzzleRatingGlicko", JSON.stringify({ rating: 1550, rd: 80, vol: 0.06, main: 10 }));
  tulis("puzzleMode", "bertahan");

  const kolam = [
    buatSoalRatingUji(101, 620, "b"),
    buatSoalRatingUji(102, 700, "b"),
    buatSoalRatingUji(103, 760, "b"),
    buatSoalRatingUji(104, 830, "b"),
    buatSoalRatingUji(105, 1540, "b"),
  ];
  const layar = await pasangLayarPenuh(tes, { kolamPerSumber: { rating: kolam } }).mount();
  await layar.jalankan(() => layar.praRush().onMulai());

  // Soal ke-1 Bertahan: target = 600 → wajib mengambil soal 620/700, bukan 1540 milik ratingPemain!
  assert.equal(layar.sesi().targetRating, 600);
  assert.ok(layar.sesi().soal.rating <= 700, `soal awal Bertahan mengikuti target 600, dapat ${layar.sesi().soal.rating}`);

  // Jawab benar → target naik ke 670 → soal berikutnya di jendela [670, 770].
  await layar.tungguEfek();
  await layar.jalankan(() => layar.papan().onLangkah({ from: "e1", to: "e8" }));
  await layar.tungguEfek();
  assert.equal(layar.sesi().targetRating, 670);
  assert.ok(
    layar.sesi().soal.rating >= 670 && layar.sesi().soal.rating <= 770,
    `soal ke-2 Bertahan mengikuti target 670, dapat ${layar.sesi().soal.rating}`,
  );

  // Jawab benar lagi → target naik ke 740 → soal berikutnya di jendela [740, 840].
  await layar.tungguEfek();
  await layar.jalankan(() => layar.papan().onLangkah({ from: "e1", to: "e8" }));
  await layar.tungguEfek();
  assert.equal(layar.sesi().targetRating, 740);
  assert.ok(
    layar.sesi().soal.rating >= 740 && layar.sesi().soal.rating <= 840,
    `soal ke-3 Bertahan mengikuti target 740, dapat ${layar.sesi().soal.rating}`,
  );
  layar.unmount();

  // Uji mode Rentetan dengan ratingPemain = 1550 → target awal = 1550 - 300 = 1250,
  // lalu naik +30 tiap benar (1250 -> 1280 -> 1310).
  tulis("puzzleMode", "rentetan");
  const kolamRentetan = [
    buatSoalRatingUji(201, 1260, "b"),
    buatSoalRatingUji(202, 1365, "b"),
    buatSoalRatingUji(203, 1545, "b"),
  ];
  const layarRentetan = await pasangLayarPenuh(tes, { kolamPerSumber: { rating: kolamRentetan } }).mount();
  assert.equal(layarRentetan.sesi().targetRatingRentetan, 1250);
  assert.equal(layarRentetan.sesi().soal.rating, 1260, "soal awal Rentetan diambil dari pita [1250, 1350], bukan 1545");

  await layarRentetan.tungguEfek();
  await layarRentetan.jalankan(() => layarRentetan.papan().onLangkah({ from: "e1", to: "e8" }));
  await layarRentetan.tungguEfek();
  assert.equal(layarRentetan.sesi().targetRatingRentetan, 1280);
  assert.equal(layarRentetan.sesi().soal.rating, 1365, "soal ke-2 Rentetan mengikuti kenaikan target ke [1280, 1380]");
  layarRentetan.unmount();
});
