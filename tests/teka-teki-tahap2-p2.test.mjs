/**
 * Pengujian unit & regresi integrasi Tahap 2 (temuan P2: MC-TT-005 s/d MC-TT-008).
 *
 * Cakupan:
 *  - MC-TT-005: Streak hari berturut-turut Mode Harian, perhitungan kalender
 *    bebas-DST, idempotensi Main Lagi pada tanggal yang sama, dan penjepitan
 *    tahun arsip pada pemuat Harian (2007..2026).
 *  - MC-TT-006: Pencegahan kebocoran solusi pada `pgnDariSoal` & tombol
 *    "Analisa posisi ini" saat soal belum selesai, serta pelestarian jalur
 *    skakmat alternatif (`langkahNyata`) saat soal selesai benar.
 *  - MC-TT-007: Penyambungan preferensi umum papan (`showLegalMoves`,
 *    `moveHighlight`, `animateMoves`, `animationSpeed`, `autoPromote`,
 *    `eraseArrowsOnClick`), dukungan `prefers-reduced-motion: reduce`, serta
 *    navigasi keyboard *roving tabIndex* + panah 4 arah + Escape di papan.
 *  - MC-TT-008: Transisi sekali-klik `LayarPraRush` (5 menit & Bertahan),
 *    pengukuran ulang `useUkuranPapan` pasca-pra-Rush, sinkronisasi sinkron
 *    `riwayatRef` pada `soalBaru`, penyertaan `pembuka` pada `lihatSolusi`
 *    Rentetan, pembatalan `lihatSolusi` saat *unmount*, dan penyimpanan rekor
 *    seketika di `modeBertahan` & `modeKilat`.
 */
import assert from "node:assert/strict";
import test from "node:test";
import * as chessPkg from "chess.js";
import React from "react";
import TestRenderer from "react-test-renderer";

import * as modulTekaTeki from "../src/modul/tekaTeki/index.js";
import * as modulPreferensi from "../src/modul/sesi/preferensi.js";
import pgnDariSoal from "../src/halaman/TekaTeki/logika/pgnDariSoal.js";
import buatJejak from "../src/halaman/TekaTeki/logika/jejakLangkah.js";
import {
  bacaHarianBest,
  buatAwalHarian,
  catatBenar as catatBenarHarian,
  catatSalah as catatSalahHarian,
  hariDalamTahun,
  resetHarian,
  selisihHariKalender,
  simpanHarianSelesai,
} from "../src/halaman/TekaTeki/harian/modeHarian.js";
import {
  bacaBertahanBest,
  buatAwalBertahan,
  catatBenar as catatBenarBertahan,
} from "../src/halaman/TekaTeki/bertahan/modeBertahan.js";
import {
  bacaRushBest,
  buatAwalRush,
  catatBenar as catatBenarRush,
} from "../src/halaman/TekaTeki/kilat/modeKilat.js";
import { durasiGeser, DURASI_GESER, DURASI_GESER_MINIM } from "../src/halaman/TekaTeki/papan/animasiBidak.js";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const { Chess } = chessPkg;
const { ConfigContext, tulis, tulisBoolean } = modulPreferensi;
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

function buatSoalRatingUji(id, rating = 1200) {
  return modulTekaTeki.normalisasiSoal({
    problemid: id,
    fen: "4r1k1/5ppp/8/8/8/8/P5PP/7K w - - 0 1",
    moves: "a2a3 e8e1",
    rating,
    tema: "mateIn1",
  }, "rating");
}

function pasangLayarPenuh(tes, {
  kolamPerSumber = {},
  tanggal = "2026-01-01",
  onAnalisa = () => {},
  onMuatSoal = null,
} = {}) {
  let papanProps = null;
  let panelProps = null;
  let panelRatingProps = null;
  let praRushProps = null;

  const muat = buatPemuatJsx({
    "src/lib/i18n.jsx": { useI18n: () => ({ t: (k) => k, bahasa: "id" }) },
    "src/halaman/Analisa/komponen/nav/PanelLayar.jsx": {
      default: (p) => React.createElement("div", null, p.children),
    },
    "src/halaman/TekaTeki/papan/papanTekaTeki.jsx": {
      default: (p) => { papanProps = p; return React.createElement("div", { "data-papan": true, "data-ukuran": p.ukuran }); },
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
      VERSI_DATA: "uji",
      JENIS_SOAL: modulTekaTeki.JENIS_SOAL,
      muatSoal: async (jenis, opsi) => {
        onMuatSoal?.(jenis, opsi);
        return kolamPerSumber[jenis] ?? [];
      },
      resetCacheSoal: () => {},
    },
  }, {
    "chess.js": chessPkg,
  });

  const modeHarianAsli = muat("src/halaman/TekaTeki/harian/modeHarian.js");
  modeHarianAsli.tanggalKalenderLokal = () => tanggal;

  const TekaTeki = muat("src/halaman/TekaTeki/TekaTeki.jsx").default;
  let renderer = null;
  tes.after(() => { if (renderer) act(() => renderer.unmount()); });

  return {
    async mount(nodeFactory = null) {
      await act(async () => {
        renderer = TestRenderer.create(
          React.createElement(TekaTeki, { onAnalisa }),
          nodeFactory ? { createNodeMock: nodeFactory } : undefined,
        );
      });
      return this;
    },
    renderer: () => renderer,
    papan: () => papanProps,
    panel: () => panelProps,
    panelRating: () => panelRatingProps,
    praRush: () => praRushProps,
    adaPraRush: () => (renderer ? renderer.root.findAllByProps({ "data-pra-rush": true }).length > 0 : false),
    sesi: () => panelProps?.sesi ?? panelRatingProps?.sesi,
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
 * MC-TT-005 — Streak Harian, Kalender Bebas-DST, & Tahun Arsip Harian
 * ========================================================================== */

test("MC-TT-005: streak Harian naik di hari berturut-turut, tahan jeda/gagal, dan idempoten saat Main Lagi", (tes) => {
  pasangStorageMemori(tes);

  // Empat hari berturut-turut melintasi Minggu DST Maret: 1 -> 2 -> 3 -> 4.
  const tanggalBeruntun = ["2026-03-07", "2026-03-08", "2026-03-09", "2026-03-10"];
  tanggalBeruntun.forEach((tgl, i) => {
    const awal = buatAwalHarian(tgl);
    assert.equal(awal.selesai, false);
    const selesai = catatBenarHarian(awal);
    simpanHarianSelesai(selesai);
    assert.equal(selesai.rentetan, i + 1, `streak hari ke-${i + 1} menjadi ${i + 1}`);
    assert.equal(selesai.terbaik, i + 1);
    assert.equal(bacaHarianBest(), i + 1);
  });

  // Main Lagi pada tanggal yang sama (2026-03-10) tidak boleh menggandakan streak ke 5.
  const pulihHariKe4 = buatAwalHarian("2026-03-10");
  assert.equal(pulihHariKe4.selesai, true);
  assert.equal(pulihHariKe4.rentetan, 4);
  const ulangHariKe4 = resetHarian(pulihHariKe4, "2026-03-10");
  assert.equal(ulangHariKe4.selesai, false);
  assert.equal(buatAwalHarian("2026-03-10").selesai, false);

  const selesaiUlang = catatBenarHarian(buatAwalHarian("2026-03-10"));
  simpanHarianSelesai(selesaiUlang);
  assert.equal(selesaiUlang.rentetan, 4, "mengulang hari yang sama menjaga streak tetap 4, bukan 5");
  assert.equal(bacaHarianBest(), 4);

  // Melewatkan 2026-03-11 lalu mengerjakan 2026-03-12 memulai streak baru (1), rekor 4 tetap utuh.
  const setelahBolong = catatBenarHarian(buatAwalHarian("2026-03-12"));
  simpanHarianSelesai(setelahBolong);
  assert.equal(setelahBolong.rentetan, 1);
  assert.equal(setelahBolong.terbaik, 4);
  assert.equal(bacaHarianBest(), 4);

  // Jawaban salah pada hari berikutnya memutus streak aktif ke 0 tanpa menurunkan rekor 4.
  const gagalBesok = catatSalahHarian(buatAwalHarian("2026-03-13"));
  simpanHarianSelesai(gagalBesok);
  assert.equal(gagalBesok.rentetan, 0);
  assert.equal(bacaHarianBest(), 4);
  const hariSetelahGagal = catatBenarHarian(buatAwalHarian("2026-03-14"));
  assert.equal(hariSetelahGagal.rentetan, 1);
  assert.equal(hariSetelahGagal.terbaik, 4);
});

test("MC-TT-005: hariDalamTahun, selisihHariKalender, dan penjepitan tahun muatSoal Harian", async (tes) => {
  assert.equal(hariDalamTahun("2024-01-01"), 1);
  assert.equal(hariDalamTahun("2024-12-31"), 366, "tahun kabisat memiliki 366 hari");
  assert.equal(hariDalamTahun("2026-12-31"), 365);
  assert.equal(selisihHariKalender("2025-12-31", "2026-01-01"), 1, "lintas pergantian tahun tepat 1 hari");
  assert.equal(selisihHariKalender("2026-03-08", "2026-03-09"), 1, "lintas tanggal DST tetap tepat 1 hari");

  // Verifikasi pemuat Harian menjepit null / string kosong / tahun > 2026 ke arsip sah.
  const asliFetch = globalThis.fetch;
  const diminta = [];
  globalThis.fetch = async (url) => {
    diminta.push(String(url));
    return {
      ok: true,
      json: async () => ({
        soal: [{ tanggal: "2025-06-15", fen: "7k/6pp/p7/8/8/8/5PPP/4R1K1 w - - 0 1", langkah: "e1-e8" }],
      }),
    };
  };
  tes.after(() => {
    globalThis.fetch = asliFetch;
    modulTekaTeki.resetCacheSoal();
  });
  modulTekaTeki.resetCacheSoal();

  await modulTekaTeki.muatSoal("harian", { tahun: null });
  await modulTekaTeki.muatSoal("harian", { tahun: "" });
  await modulTekaTeki.muatSoal("harian", { tahun: 2027 });
  await modulTekaTeki.muatSoal("harian", { tahun: 2025 });

  assert.equal(diminta.length, 2, "null, string kosong, dan 2027 berbagi cache arsip 2026; 2025 mengunduh arsip 2025");
  assert.ok(diminta[0].includes("data/teka-teki-harian/2026.json"), diminta[0]);
  assert.ok(diminta[1].includes("data/teka-teki-harian/2025.json"), diminta[1]);

  // Sesi Harian di layar meneruskan tahun dari tanggalHarian ke muatSoal.
  percepatJeda(tes);
  pasangStorageMemori(tes);
  tulis("puzzleMode", "harian");
  const panggilanMuat = [];
  const soal2025 = modulTekaTeki.normalisasiSoal({
    tanggal: "2025-06-15",
    fen: "7k/6pp/p7/8/8/8/5PPP/4R1K1 w - - 0 1",
    langkah: "e1-e8",
  }, "harian");
  const layar = pasangLayarPenuh(tes, {
    tanggal: "2025-06-15",
    kolamPerSumber: { harian: [soal2025] },
    onMuatSoal: (jenis, opsi) => panggilanMuat.push({ jenis, opsi }),
  });
  await layar.mount();
  await layar.tungguEfek();
  assert.deepEqual(panggilanMuat[0], { jenis: "harian", opsi: { tahun: 2025 } });
  assert.equal(layar.sesi().harianCadangan, false);
  layar.unmount();
});

/* ==========================================================================
 * MC-TT-006 — Anti-Bocor Solusi & Akurasi Jalur Nyata pada Analisa Posisi
 * ========================================================================== */

test("MC-TT-006: pgnDariSoal dan onAnalisa tidak membocorkan kunci jawaban sebelum selesai & menjaga skakmat alternatif", async (tes) => {
  percepatJeda(tes);
  pasangStorageMemori(tes);

  // Soal dengan 3 ply rekaman (Re2, ...a6, Rd8#), namun Putih juga punya skakmat langsung Rd8#.
  const soalMulti = modulTekaTeki.normalisasiSoal({
    problemid: 501,
    fen: "6k1/p4ppp/8/8/8/8/5PPP/3RR1K1 w - - 0 1",
    moves: "e1-e2;a7-a6;d1-d8",
    rating: 1200,
    tema: "mateIn2",
  }, "skakmat");

  // 1) Unit: sebelum selesai tanpa langkah dimainkan -> PGN bersih dari langkah solusi.
  const pgnBelum = pgnDariSoal(soalMulti, { langkahNyata: [], belumSelesai: true, status: "belum" });
  assert.ok(!pgnBelum.includes("Re2") && !pgnBelum.includes("Rd8#"), `solusi tidak boleh bocor: ${pgnBelum}`);

  // 2) Unit: sebelum selesai setelah 2 ply dimainkan -> hanya 2 ply itu yang masuk, langkah penentu Rd8# tetap rahasia.
  const pgnTengah = pgnDariSoal(soalMulti, {
    langkahNyata: [{ from: "e1", to: "e2" }, { from: "a7", to: "a6" }],
    belumSelesai: true,
    status: "belum",
  });
  assert.ok(pgnTengah.includes("Re2") && pgnTengah.includes("a6"), pgnTengah);
  assert.ok(!pgnTengah.includes("Rd8"), `langkah penentu belum dimainkan tidak boleh bocor: ${pgnTengah}`);

  // 3) Integrasi layar TekaTeki.jsx: klik Analisa sebelum selesai vs sesudah skakmat alternatif.
  tulis("puzzleMode", "review");
  tulisBoolean("puzzleLompatCepat", false);
  const pgnTerkirim = [];
  const layar = pasangLayarPenuh(tes, {
    kolamPerSumber: { skakmat: [soalMulti] },
    onAnalisa: (pgn) => pgnTerkirim.push(pgn),
  });
  await layar.mount();
  await layar.tungguEfek();

  // Klik Analisa saat soal baru terbuka (`belumSelesai === true`): kunci jawaban tidak bocor.
  layar.panel().onAnalisa();
  assert.equal(pgnTerkirim.length, 1);
  assert.ok(!pgnTerkirim[0].includes("Re2") && !pgnTerkirim[0].includes("Rd8"), pgnTerkirim[0]);

  // Pemain menuntaskan soal dengan skakmat alternatif langsung 1. Rd8#!
  await layar.jalankan(() => layar.sesi().mainkan({ from: "d1", to: "d8" }));
  await layar.tungguEfek();
  assert.equal(layar.sesi().status, "benar");
  assert.equal(layar.sesi().belumSelesai, false);

  layar.panel().onAnalisa();
  assert.equal(pgnTerkirim.length, 2);
  assert.ok(pgnTerkirim[1].includes("Rd8#"), `PGN memuat skakmat nyata pemain: ${pgnTerkirim[1]}`);
  assert.ok(!pgnTerkirim[1].includes("Re2"), `PGN tidak menimpa skakmat pemain dengan jalur lain: ${pgnTerkirim[1]}`);

  // Panggilan lama 1-argumen (`pgnDariSoal(soal)`) tetap kompatibel mundur untuk peninjauan solusi penuh.
  const pgnPenuh = pgnDariSoal(soalMulti);
  assert.ok(pgnPenuh.includes("Re2") && pgnPenuh.includes("Rd8#"), pgnPenuh);

  layar.unmount();
});

/* ==========================================================================
 * MC-TT-007 — Preferensi Umum Papan, Reduced Motion, & Navigasi Keyboard
 * ========================================================================== */

test("MC-TT-007: PapanTekaTeki mematuhi showLegalMoves, moveHighlight, animateMoves, autoPromote, dan eraseArrowsOnClick", (tes) => {
  let interaktifProps = null;
  const langkahTerkirim = [];
  const muat = buatPemuatJsx({
    "src/modul/sesi/preferensi.js": modulPreferensi,
    "src/halaman/Analisa/komponen/svg/piece.jsx": { default: () => React.createElement("span") },
    "src/lib/i18n.jsx": { useI18n: () => ({ t: (k, o) => (o?.sq ? `${o.sq}` : k), bahasa: "id" }) },
  }, {
    "chess.js": chessPkg,
  });

  // Uji 1: pemeriksaan penerusan prop & autoPromote lewat pembungkus PapanTekaTeki.
  const muatWrapper = buatPemuatJsx({
    "src/modul/sesi/preferensi.js": modulPreferensi,
    "src/halaman/TekaTeki/papan/papanInteraktif.jsx": {
      default: (p) => { interaktifProps = p; return React.createElement("div", { "data-interaktif": true }); },
    },
    "src/halaman/TekaTeki/papan/dialogPromosi.jsx": {
      default: () => React.createElement("div", { "data-dialog-promosi": true }),
    },
  }, {
    "chess.js": chessPkg,
  });
  const PapanTekaTekiStubbed = muatWrapper("src/halaman/TekaTeki/papan/papanTekaTeki.jsx").default;

  const nilaiKonfig = {
    boardTheme: [0, () => {}],
    pieceSet: ["cburnett", () => {}],
    coordinates: ["all", () => {}],
    showLegalMoves: [false, () => {}],
    moveHighlight: [false, () => {}],
    animateMoves: [false, () => {}],
    animationSpeed: ["normal", () => {}],
    autoPromote: [true, () => {}],
    eraseArrowsOnClick: [false, () => {}],
  };

  const fenPromosi = "7k/P7/8/8/8/8/8/7K w - - 0 1";
  let rendererWrapper = null;
  act(() => {
    rendererWrapper = TestRenderer.create(
      React.createElement(
        ConfigContext.Provider,
        { value: nilaiKonfig },
        React.createElement(PapanTekaTekiStubbed, {
          fen: fenPromosi,
          pihak: "w",
          ukuran: 400,
          onLangkah: (l) => langkahTerkirim.push(l),
          petunjuk: null,
          langkahAkhir: { from: "h7", to: "h8" },
          langkahLuncur: null,
          terkunci: false,
        }),
      ),
    );
  });
  tes.after(() => { if (rendererWrapper) act(() => rendererWrapper.unmount()); });

  assert.equal(interaktifProps.tampilKoordinat, "semua");
  assert.equal(interaktifProps.tampilTitikLangkah, false);
  assert.equal(interaktifProps.sorotLangkahAkhir, false);
  assert.equal(interaktifProps.animasi, false);
  assert.equal(interaktifProps.hapusTandaSaatKlik, false);

  // autoPromote = true: pion ke baris ke-8 langsung mengirim promosi menteri ("q") tanpa dialog promosi.
  act(() => interaktifProps.onSelesaiSeret("a7", "a8", false));
  assert.equal(rendererWrapper.root.findAllByProps({ "data-dialog-promosi": true }).length, 0);
  assert.deepEqual(langkahTerkirim, [{ from: "a7", to: "a8", promotion: "q" }]);

  // Uji 2: PapanInteraktif nyata — eraseArrowsOnClick=false menjaga panah/tanda saat klik kiri,
  // serta navigasi keyboard roving tabIndex + panah 4 arah + Escape.
  const asliDoc = globalThis.document;
  const fokusLog = [];
  globalThis.document = {
    addEventListener() {},
    removeEventListener() {},
    elementFromPoint: () => null,
  };
  tes.after(() => { globalThis.document = asliDoc; });

  const PapanTekaTekiNyata = muat("src/halaman/TekaTeki/papan/papanTekaTeki.jsx").default;
  let rendererNyata = null;
  const buatNodeMock = (el) => {
    if (el.props?.["data-petak"]) {
      const sq = el.props["data-petak"];
      return { style: {}, focus: () => fokusLog.push(sq) };
    }
    return {
      style: {},
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 320, height: 320 }),
      querySelector: (sel) => {
        const m = /\[data-petak="([a-h][1-8])"\]/.exec(sel);
        return m ? { focus: () => fokusLog.push(m[1]) } : null;
      },
      querySelectorAll: () => [],
      setPointerCapture() {},
      releasePointerCapture() {},
    };
  };

  act(() => {
    rendererNyata = TestRenderer.create(
      React.createElement(
        ConfigContext.Provider,
        { value: nilaiKonfig },
        React.createElement(PapanTekaTekiNyata, {
          fen: new Chess().fen(),
          pihak: "b",
          ukuran: 320,
          onLangkah: () => {},
          petunjuk: null,
          langkahAkhir: null,
          langkahLuncur: null,
          terkunci: false,
        }),
      ),
      { createNodeMock: buatNodeMock },
    );
  });
  tes.after(() => { if (rendererNyata) act(() => rendererNyata.unmount()); });

  const semuaPetak = () => rendererNyata.root.findAll((n) => n.type === "button" && Boolean(n.props["data-petak"]));
  const cariPetak = (sq) => semuaPetak().find((n) => n.props["data-petak"] === sq);

  // Roving tabIndex: tepat 1 tombol petak bertabIndex 0 dan 63 bertabIndex -1.
  assert.equal(semuaPetak().length, 64);
  assert.equal(semuaPetak().filter((n) => n.props.tabIndex === 0).length, 1);
  assert.equal(semuaPetak().filter((n) => n.props.tabIndex === -1).length, 63);
  assert.equal(cariPetak("e4").props.tabIndex, 0);

  // Pada orientasi Hitam (`pihak: "b"`), kanan dari e4 adalah d4 dan atas dari d4 adalah d3.
  act(() => {
    cariPetak("e4").props.onKeyDown({ key: "ArrowRight", preventDefault() {} });
  });
  assert.equal(cariPetak("d4").props.tabIndex, 0);
  assert.equal(cariPetak("e4").props.tabIndex, -1);
  assert.equal(fokusLog.at(-1), "d4");

  act(() => {
    cariPetak("d4").props.onKeyDown({ key: "ArrowUp", preventDefault() {} });
  });
  assert.equal(cariPetak("d3").props.tabIndex, 0);
  assert.equal(fokusLog.at(-1), "d3");

  // Klik kanan menandai petak; klik kiri dengan eraseArrowsOnClick=false TIDAK menghapus tanda!
  const buatEvt = (button) => ({ button, shiftKey: false, ctrlKey: false, metaKey: false, altKey: false, clientX: 0, clientY: 0, pointerId: 1, preventDefault() {} });
  globalThis.document.elementFromPoint = () => ({ closest: () => ({ getAttribute: () => "e7" }) });
  const wadahAkar = rendererNyata.root.findAll((n) => n.type === "div" && typeof n.props.onPointerUp === "function")[0];
  act(() => {
    cariPetak("e7").props.onPointerDown(buatEvt(2));
    wadahAkar.props.onPointerUp(buatEvt(2));
  });
  assert.equal(rendererNyata.root.findAll((n) => Boolean(n.props["data-tanda-petak"])).length, 1);

  // Klik kiri memilih pion Hitam di e7 (sebab FEN giliran Putih? pada posisi awal giliran Putih, jadi klik e2 memilih pion Putih).
  act(() => {
    cariPetak("e2").props.onPointerDown(buatEvt(0));
    cariPetak("e2").props.onClick();
  });
  assert.equal(
    rendererNyata.root.findAll((n) => Boolean(n.props["data-tanda-petak"])).length,
    1,
    "tanda petak tetap utuh saat eraseArrowsOnClick dimatikan",
  );
  assert.equal(cariPetak("e2").props["aria-pressed"], true, "petak terpilih memiliki aria-pressed=true");

  // Menekan Escape pada petak membatalkan pilihan bidak (`aria-pressed` bersih kembali).
  act(() => {
    cariPetak("e2").props.onKeyDown({ key: "Escape", preventDefault() {} });
  });
  assert.equal(cariPetak("e2").props["aria-pressed"], undefined, "Escape membatalkan pilihan bidak");
});

test("MC-TT-007: durasiGeser menghormati prefers-reduced-motion: reduce", (tes) => {
  const asliWindow = globalThis.window;
  tes.after(() => {
    if (asliWindow === undefined) delete globalThis.window;
    else globalThis.window = asliWindow;
  });

  globalThis.window = { matchMedia: () => ({ matches: false }) };
  assert.equal(durasiGeser(), DURASI_GESER);

  globalThis.window = {
    matchMedia: (q) => ({ matches: q === "(prefers-reduced-motion: reduce)" }),
  };
  assert.equal(durasiGeser(), DURASI_GESER_MINIM);
  assert.ok(DURASI_GESER_MINIM < DURASI_GESER);
});

/* ==========================================================================
 * MC-TT-008 — Transisi Pra-Rush Sekali Klik, Sinkronisasi Ref, & Rekor Seketika
 * ========================================================================== */

test("MC-TT-008: klik Mulai di LayarPraRush untuk 5 menit maupun Bertahan langsung memulai pada klik pertama & mengukur papan", async (tes) => {
  percepatJeda(tes);
  pasangStorageMemori(tes);

  const kolamRating = [
    buatSoalRatingUji(801, 620),
    buatSoalRatingUji(802, 1180),
  ];

  // Kasus A: dari Kilat bawaan (3 menit), pilih 5 menit lalu klik Mulai SEKALI.
  tulis("puzzleMode", "kilat");
  tulis("puzzleRushDurasi", "3");
  const layar5m = pasangLayarPenuh(tes, { kolamPerSumber: { rating: kolamRating } });
  await layar5m.mount(() => ({
    getBoundingClientRect: () => ({ width: 540, height: 620 }),
  }));
  assert.equal(layar5m.adaPraRush(), true);
  assert.equal(layar5m.praRush().pilihanRush, 3);

  await layar5m.jalankan(() => layar5m.praRush().onPilih(5));
  await layar5m.jalankan(() => layar5m.praRush().onMulai());
  await layar5m.tungguEfek();

  assert.equal(layar5m.adaPraRush(), false, "klik pertama Mulai 5 menit langsung menutup LayarPraRush");
  assert.equal(layar5m.sesi().rush.durasi, 5);
  assert.equal(layar5m.papan().ukuran, 540, "useUkuranPapan mengukur wadah papan segera saat keluar dari LayarPraRush");
  layar5m.unmount();

  // Kasus B: dari Kilat, pilih kartu Bertahan lalu klik Mulai SEKALI.
  tulis("puzzleMode", "kilat");
  const layarBertahan = pasangLayarPenuh(tes, { kolamPerSumber: { rating: kolamRating } });
  await layarBertahan.mount(() => ({
    getBoundingClientRect: () => ({ width: 500, height: 500 }),
  }));
  assert.equal(layarBertahan.adaPraRush(), true);

  await layarBertahan.jalankan(() => layarBertahan.praRush().onPilih("bertahan"));
  await layarBertahan.jalankan(() => layarBertahan.praRush().onMulai());
  await layarBertahan.tungguEfek();

  assert.equal(layarBertahan.adaPraRush(), false, "klik pertama Mulai Bertahan langsung membuka papan Bertahan");
  assert.ok(layarBertahan.sesi().bertahan, "sesi Bertahan aktif");
  assert.equal(layarBertahan.papan().ukuran, 500);
  layarBertahan.unmount();
});

test("MC-TT-008: modeBertahan & modeKilat langsung menyimpan rekor saat catatBenar, soalBaru sinkron, dan lihatSolusi Rentetan menjaga pembuka", async (tes) => {
  percepatJeda(tes);
  pasangStorageMemori(tes);

  // 1) Rekor Bertahan & Kilat langsung tersimpan sebelum sesi berakhir.
  let bertahan = buatAwalBertahan();
  bertahan = catatBenarBertahan(catatBenarBertahan(bertahan));
  assert.equal(bertahan.terbaik, 2);
  assert.equal(bacaBertahanBest(), 2, "rekor Bertahan tersimpan walau pemain belum kehabisan nyawa");

  let rush5 = buatAwalRush(5);
  rush5 = catatBenarRush(catatBenarRush(catatBenarRush(rush5)));
  assert.equal(rush5.terbaik, 3);
  assert.equal(bacaRushBest(5), 3, "rekor Rush 5m langsung tersimpan saat skor naik");

  // 2) Pemanggilan soalBaru() dua kali beruntun dalam satu tick menjaga riwayatRef & anti-duplikat.
  tulis("puzzleMode", "review");
  const duaSoal = [
    modulTekaTeki.normalisasiSoal({
      problemid: 901, fen: "7k/6pp/p7/8/8/8/5PPP/4R1K1 w - - 0 1", moves: "e1-e8", rating: 1200, tema: "mateIn1",
    }, "skakmat"),
    modulTekaTeki.normalisasiSoal({
      problemid: 902, fen: "6k1/5ppp/p7/8/8/8/5PPP/4R1K1 w - - 0 1", moves: "e1-e8", rating: 1250, tema: "mateIn1",
    }, "skakmat"),
    modulTekaTeki.normalisasiSoal({
      problemid: 903, fen: "5k2/5ppp/p7/8/8/8/5PPP/4R1K1 w - - 0 1", moves: "e1-e8", rating: 1300, tema: "mateIn1",
    }, "skakmat"),
  ];
  const layarReview = pasangLayarPenuh(tes, { kolamPerSumber: { skakmat: duaSoal } });
  await layarReview.mount();
  await layarReview.tungguEfek();
  const idAwal = layarReview.sesi().soal.id;

  let idKedua = null;
  let idKetiga = null;
  await layarReview.jalankan(() => {
    const s2 = layarReview.sesi().soalBaru();
    const s3 = layarReview.sesi().soalBaru();
    idKedua = s2?.id;
    idKetiga = s3?.id;
  });
  assert.equal(layarReview.sesi().riwayat.length, 3);
  assert.equal(layarReview.sesi().aktif, 2, "indeks aktif menunjuk soal ke-3, bukan tertinggal di indeks lama");
  assert.equal(new Set([idAwal, idKedua, idKetiga]).size, 3, "ketiga soal unik tanpa pengulangan prematur");
  layarReview.unmount();

  // 3) lihatSolusi pada mode Rentetan menyertakan soal.pembuka sehingga jejakLangkah legal & bersih saat unmount.
  tulis("puzzleMode", "rentetan");
  const soalRentetan = buatSoalRatingUji(910, 900);
  const layarRentetan = pasangLayarPenuh(tes, { kolamPerSumber: { rating: [soalRentetan] } });
  await layarRentetan.mount();
  await layarRentetan.tungguEfek();

  await layarRentetan.jalankan(() => layarRentetan.sesi().lihatSolusi());
  await layarRentetan.tungguEfek();

  const langkahAkhirRentetan = layarRentetan.sesi().langkahNyata;
  assert.equal(langkahAkhirRentetan.length, 2, "pembuka lawan + langkah solusi pemain tercatat lengkap");
  const jejak = buatJejak(soalRentetan, layarRentetan.sesi().indeks, langkahAkhirRentetan, {
    pembukaDimainkan: layarRentetan.sesi().pembukaSelesai,
  });
  assert.equal(jejak.length, 3, "awal + pembuka + skakmat menghasilkan 3 simpul jejak legal");
  assert.equal(jejak[1].san, "a3");
  assert.equal(jejak[2].san, "Re1#");
  layarRentetan.unmount();
});
