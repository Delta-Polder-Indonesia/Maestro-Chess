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
const { ConfigContext, bacaTeks, tulis, tulisBoolean } = modulPreferensi;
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
  muatSoalKustom = null,
} = {}) {
  let papanProps = null;
  let panelProps = null;
  let panelRatingProps = null;
  let praRushProps = null;
  let ketukanRender = 0;

  const muat = buatPemuatJsx({
    "src/lib/i18n.jsx": { useI18n: () => ({ t: (k) => k, bahasa: "id" }) },
    "src/components/ui/index.js": {
      PanelLayar: (p) => React.createElement("div", null, p.children),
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
        if (muatSoalKustom) return muatSoalKustom(jenis, opsi);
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
          React.createElement(TekaTeki, { onAnalisa, ketukanRender }),
          nodeFactory ? { createNodeMock: nodeFactory } : undefined,
        );
      });
      return this;
    },
    async perbarui() {
      ketukanRender += 1;
      await act(async () => {
        renderer.update(React.createElement(TekaTeki, { onAnalisa, ketukanRender }));
      });
      return this;
    },
    renderer: () => renderer,
    papan: () => papanProps,
    panel: () => panelProps,
    panelRating: () => panelRatingProps,
    praRush: () => praRushProps,
    adaPraRush: () => (renderer ? renderer.root.findAllByProps({ "data-pra-rush": true }).length > 0 : false),
    sesi: () => {
      if (renderer?.root.findAllByProps({ "data-panel-rating": true }).length > 0) {
        return panelRatingProps?.sesi;
      }
      return panelProps?.sesi ?? panelRatingProps?.sesi;
    },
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

  // Verifikasi pemuat Harian: null / string kosong memakai arsip terakhir;
  // tahun sesudah arsip jatuh ke snapshot terbaru.json — tidak lagi dijepit
  // diam-diam ke arsip terakhir (peringatan konsol membungkam di tes ini).
  const asliFetch = globalThis.fetch;
  const asliWarn = console.warn;
  const diminta = [];
  console.warn = () => {};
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
    console.warn = asliWarn;
    modulTekaTeki.resetCacheSoal();
  });
  modulTekaTeki.resetCacheSoal();

  await modulTekaTeki.muatSoal("harian", { tahun: null });
  await modulTekaTeki.muatSoal("harian", { tahun: "" });
  await modulTekaTeki.muatSoal("harian", { tahun: 2027 });
  await modulTekaTeki.muatSoal("harian", { tahun: 2025 });

  assert.equal(diminta.length, 3, "null dan string kosong berbagi cache arsip 2026; 2027 memakai terbaru.json; 2025 mengunduh arsip 2025");
  assert.ok(diminta[0].includes("data/teka-teki-harian/2026.json"), diminta[0]);
  assert.ok(diminta[1].includes("data/teka-teki-harian/terbaru.json"), diminta[1]);
  assert.ok(diminta[2].includes("data/teka-teki-harian/2025.json"), diminta[2]);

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
    "src/components/svg/catur/piece.jsx": { default: () => React.createElement("span") },
    "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children },
    "src/lib/i18n.jsx": { useI18n: () => ({ t: (k, o) => (o?.sq ? `${o.sq}` : k), bahasa: "id" }) },
    "src/lib/suara.js": { mainkanSuara: () => {}, suaraLangkah: () => "move-self", SUARA: { ilegal: "illegal" } },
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
      default: (p) => p.aktif ? React.createElement("div", { "data-dialog-promosi": true }) : null,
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

test("regresi persistensi mode Kesalahan: memulai, bermain, reload, serta isolasi penuh terhadap sesi aktif Review & soal selesai", async (tes) => {
  percepatJeda(tes);
  pasangStorageMemori(tes);

  const soalReviewMulti = modulTekaTeki.normalisasiSoal({
    problemid: 7701,
    fen: "6k1/5ppp/8/8/8/8/8/3R2K1 w - - 0 1",
    moves: "d1-d7;g8-f8;d7-d8",
    rating: 1200,
    type: "Mate in Two",
  }, "skakmat");
  const soalReviewCadangan = modulTekaTeki.normalisasiSoal({
    problemid: 7702,
    fen: "6k1/5ppp/8/8/8/8/8/4R1K1 w - - 0 1",
    moves: "e1-e8",
    rating: 1200,
    type: "Mate in One",
  }, "skakmat");

  // Siapkan dua kesalahan lama di riwayat Soal Rating (`puzzleAttempts`) untuk mode Kesalahan.
  tulis("puzzleAttempts", JSON.stringify([
    {
      id: "err-1",
      rating: 1250,
      benar: false,
      terbantu: false,
      momen: { fen: "6k1/5ppp/8/8/8/8/8/3R2K1 w - - 0 1", salah: "d1d2", benar: { from: "d1", to: "d8" } },
      waktuTanda: 1700000001000,
    },
    {
      id: "err-2",
      rating: 1300,
      benar: false,
      terbantu: false,
      momen: { fen: "6k1/5ppp/8/8/8/8/8/4R1K1 w - - 0 1", salah: "e1e2", benar: { from: "e1", to: "e8" } },
      waktuTanda: 1700000002000,
    },
  ]));
  const kolamRating = [buatSoalRatingUji(9901, 1200)];

  // Langkah A: Mulai mode Review dan mainkan langkah pertama soal multi-langkah agar ada sesi berjalan.
  tulis("puzzleMode", "review");
  tulisBoolean("puzzleLompatCepat", false);
  const reviewAwal = pasangLayarPenuh(tes, {
    kolamPerSumber: { skakmat: [soalReviewMulti] },
  });
  await reviewAwal.mount();
  await reviewAwal.tungguEfek();
  assert.equal(reviewAwal.sesi().soal.id, "skakmat-7701");

  await reviewAwal.jalankan(() => reviewAwal.sesi().mainkan({ from: "d1", to: "d7" }));
  await jedaSingkat(30);
  await reviewAwal.tungguEfek();
  assert.equal(reviewAwal.sesi().status, "belum", "soal Review belum selesai setelah langkah pertama");
  assert.equal(reviewAwal.sesi().indeks, 2, "langkah pemain + balasan lawan tercatat");
  const fenReviewTersimpan = reviewAwal.sesi().fen;
  const mentahSesiReview = bacaTeks("puzzleSesiAktif", "");
  assert.ok(mentahSesiReview, "sesi Review berjalan tersimpan di puzzleSesiAktif");
  assert.equal(JSON.parse(mentahSesiReview).mode, "review");
  reviewAwal.unmount();

  // Langkah 1 & 2: Mulai mode Kesalahan dan mainkan beberapa langkah (koreksi err-1 lalu maju ke err-2).
  tulis("puzzleMode", "kesalahan");
  const layarKesalahan1 = pasangLayarPenuh(tes, {
    kolamPerSumber: { skakmat: [soalReviewMulti], rating: kolamRating },
  });
  await layarKesalahan1.mount();
  await layarKesalahan1.tungguEfek();
  assert.equal(layarKesalahan1.sesi().soal.id, "err-1", "mode Kesalahan membuka kesalahan pertama");
  assert.equal(
    bacaTeks("puzzleSesiAktif", ""),
    mentahSesiReview,
    "membuka mode Kesalahan tidak menimpa sesi Review tersimpan",
  );

  await layarKesalahan1.jalankan(() => layarKesalahan1.sesi().mainkan({ from: "d1", to: "d8" }));
  await layarKesalahan1.tungguEfek();
  assert.equal(layarKesalahan1.sesi().status, "benar");
  assert.equal(layarKesalahan1.sesi().kesalahan.skor, 1);

  await layarKesalahan1.jalankan(() => layarKesalahan1.sesi().soalBaru());
  await layarKesalahan1.tungguEfek();
  assert.equal(layarKesalahan1.sesi().soal.id, "err-2", "maju ke kesalahan kedua");
  await layarKesalahan1.jalankan(() => layarKesalahan1.sesi().mainkan({ from: "e1", to: "e7" }));
  await layarKesalahan1.tungguEfek();
  assert.equal(layarKesalahan1.sesi().kesalahan.selesai, true, "langkah salah mengakhiri run Kesalahan");
  assert.equal(
    bacaTeks("puzzleSesiAktif", ""),
    mentahSesiReview,
    "seluruh langkah di mode Kesalahan tidak pernah menimpa puzzleSesiAktif",
  );
  layarKesalahan1.unmount();

  // Langkah 3 & 4: Muat ulang aplikasi pada mode Kesalahan -> memulai run segar dari awal antrean.
  const layarKesalahanReload = pasangLayarPenuh(tes, {
    kolamPerSumber: { skakmat: [soalReviewMulti], rating: kolamRating },
  });
  await layarKesalahanReload.mount();
  await layarKesalahanReload.tungguEfek();
  assert.equal(layarKesalahanReload.sesi().soal.id, "err-1", "reload mode Kesalahan memulai ulang antrean segar");
  assert.equal(layarKesalahanReload.sesi().kesalahan.skor, 0);
  assert.equal(layarKesalahanReload.sesi().kesalahan.selesai, false);
  layarKesalahanReload.unmount();

  // Langkah 5 & 6: Berpindah kembali ke mode Review -> sesi Review yang belum selesai tetap pulih utuh.
  tulis("puzzleMode", "review");
  const reviewPulih = pasangLayarPenuh(tes, {
    kolamPerSumber: { skakmat: [soalReviewCadangan, soalReviewMulti] },
  });
  await reviewPulih.mount();
  await reviewPulih.tungguEfek();
  assert.equal(reviewPulih.sesi().soal.id, "skakmat-7701", "soal Review aktif tetap pulih");
  assert.equal(reviewPulih.sesi().indeks, 2, "indeks langkah Review tetap pulih");
  assert.equal(reviewPulih.sesi().fen, fenReviewTersimpan, "posisi papan Review tetap pulih");
  assert.equal(reviewPulih.sesi().status, "belum");

  // Langkah 7: Tuntaskan soal Review lalu reload -> sesi yang sudah selesai tidak dipulihkan sebagai sesi aktif.
  await reviewPulih.jalankan(() => reviewPulih.sesi().mainkan({ from: "d7", to: "d8" }));
  await reviewPulih.tungguEfek();
  assert.equal(reviewPulih.sesi().status, "benar");
  assert.equal(JSON.parse(bacaTeks("puzzleSesiAktif", "")).status, "benar");
  reviewPulih.unmount();

  const reviewPascaSelesai = pasangLayarPenuh(tes, {
    kolamPerSumber: { skakmat: [soalReviewMulti, soalReviewCadangan] },
  });
  await reviewPascaSelesai.mount();
  await reviewPascaSelesai.tungguEfek();
  assert.equal(reviewPascaSelesai.sesi().indeks, 0, "soal selesai tidak dipulihkan sebagai sesi setengah jalan");
  assert.equal(reviewPascaSelesai.sesi().langkahNyata.length, 0);
  reviewPascaSelesai.unmount();
});

test("MC-AUD-PR39-01: transisi in-place tanpa unmount (Kesalahan, Kilat, Bertahan, Rentetan, batal muat, Rating, Harian) menjaga kepemilikan sesi", async (tes) => {
  percepatJeda(tes);
  pasangStorageMemori(tes);

  const soalReviewMulti = modulTekaTeki.normalisasiSoal({
    problemid: 7701,
    fen: "6k1/5ppp/8/8/8/8/8/3R2K1 w - - 0 1",
    moves: "d1-d7;g8-f8;d7-d8",
    rating: 1200,
    type: "Mate in Two",
  }, "skakmat");
  const soalReviewCadangan = modulTekaTeki.normalisasiSoal({
    problemid: 7702,
    fen: "6k1/5ppp/8/8/8/8/8/4R1K1 w - - 0 1",
    moves: "e1-e8",
    rating: 1200,
    type: "Mate in One",
  }, "skakmat");
  const soalRatingMulti = modulTekaTeki.normalisasiSoal({
    problemid: 7801,
    fen: "6k1/5ppp/p7/8/8/8/8/3R2K1 b - - 0 1",
    moves: "a6a5 d1d7 g8f8 d7d8",
    rating: 1200,
    tema: "mateIn2",
  }, "rating");
  const soalRatingCadangan = buatSoalRatingUji(7802, 1200);
  const soalHarianMulti = modulTekaTeki.normalisasiSoal({
    problemid: 7901,
    fen: "6k1/5ppp/8/8/8/8/8/3R2K1 w - - 0 1",
    moves: "d1-d7;g8-f8;d7-d8",
    tanggal: "2026-01-01",
  }, "harian");

  tulis("puzzleAttempts", JSON.stringify([
    {
      id: "err-1",
      rating: 1250,
      benar: false,
      terbantu: false,
      momen: { fen: "6k1/5ppp/8/8/8/8/8/3R2K1 w - - 0 1", salah: "d1d2", benar: { from: "d1", to: "d8" } },
      waktuTanda: 1700000001000,
    },
  ]));

  let skakmatKolam = [soalReviewMulti];
  let ratingKolam = [soalRatingMulti, soalRatingCadangan];
  let tundaRating = null;

  tulis("puzzleMode", "review");
  tulisBoolean("puzzleLompatCepat", false);

  const layar = pasangLayarPenuh(tes, {
    tanggal: "2026-01-01",
    muatSoalKustom: async (jenis) => {
      if (jenis === "skakmat") return skakmatKolam;
      if (jenis === "rating") {
        if (tundaRating) await tundaRating;
        return ratingKolam;
      }
      if (jenis === "harian") return [soalHarianMulti];
      return [];
    },
  });

  await layar.mount();
  await layar.tungguEfek();
  assert.equal(layar.sesi().soal.id, "skakmat-7701");

  // Buat sesi aktif Review setengah jalan (indeks 2).
  await layar.jalankan(() => layar.sesi().mainkan({ from: "d1", to: "d7" }));
  await jedaSingkat(30);
  await layar.tungguEfek();
  assert.equal(layar.sesi().indeks, 2);
  const fenReview = layar.sesi().fen;
  const sesiReviewTersimpan = bacaTeks("puzzleSesiAktif", "");
  assert.equal(JSON.parse(sesiReviewTersimpan).soalId, "skakmat-7701");
  assert.equal(JSON.parse(sesiReviewTersimpan).indeks, 2);

  // Taruh soalReviewCadangan di urutan pertama untuk memastikan pemulihan benar-benar membaca puzzleSesiAktif.
  skakmatKolam = [soalReviewCadangan, soalReviewMulti];

  // 1) Kesalahan -> Review tanpa unmount (ketika soal err-1 masih terbuka di state).
  tulis("puzzleMode", "kesalahan");
  await layar.perbarui();
  await layar.tungguEfek();
  assert.equal(layar.sesi().soal.id, "err-1");
  assert.equal(bacaTeks("puzzleSesiAktif", ""), sesiReviewTersimpan, "masuk Kesalahan tidak menimpa sesi Review");

  tulis("puzzleMode", "review");
  await layar.perbarui();
  assert.equal(
    bacaTeks("puzzleSesiAktif", ""),
    sesiReviewTersimpan,
    "render transisi Kesalahan -> Review tidak menimpa puzzleSesiAktif dengan err-1 sebelum pulih",
  );
  await layar.tungguEfek();
  assert.equal(layar.sesi().soal.id, "skakmat-7701");
  assert.equal(layar.sesi().indeks, 2);
  assert.equal(layar.sesi().fen, fenReview);
  assert.equal(bacaTeks("puzzleSesiAktif", ""), sesiReviewTersimpan);

  // 2) Kilat -> Review tanpa unmount (termasuk layar pra-Rush, mulai, dan mulaiUlangRush/bersihkanSesi).
  tulis("puzzleMode", "kilat");
  await layar.perbarui();
  await layar.tungguEfek();
  assert.equal(layar.adaPraRush(), true);
  assert.equal(bacaTeks("puzzleSesiAktif", ""), sesiReviewTersimpan);

  await layar.jalankan(() => layar.praRush().onMulai());
  await jedaSingkat(30);
  await layar.tungguEfek();
  assert.equal(layar.adaPraRush(), false);
  await layar.jalankan(() => layar.sesi().mulaiUlangRush());
  await jedaSingkat(30);
  await layar.tungguEfek();
  assert.equal(bacaTeks("puzzleSesiAktif", ""), sesiReviewTersimpan, "mulaiUlangRush tidak menghapus sesi Review");

  tulis("puzzleMode", "review");
  await layar.perbarui();
  assert.equal(bacaTeks("puzzleSesiAktif", ""), sesiReviewTersimpan, "transisi Kilat -> Review tidak menimpa sesi Review");
  await layar.tungguEfek();
  assert.equal(layar.sesi().soal.id, "skakmat-7701");
  assert.equal(layar.sesi().indeks, 2);
  assert.equal(layar.sesi().fen, fenReview);

  // 3) Bertahan -> Review tanpa unmount (termasuk mulaiUlangBertahan/bersihkanSesi).
  tulis("puzzleMode", "bertahan");
  await layar.perbarui();
  await layar.tungguEfek();
  assert.equal(layar.adaPraRush(), true);
  await layar.jalankan(() => layar.praRush().onMulai());
  await jedaSingkat(30);
  await layar.tungguEfek();
  await layar.jalankan(() => layar.sesi().mulaiUlangBertahan());
  await jedaSingkat(30);
  await layar.tungguEfek();
  assert.equal(bacaTeks("puzzleSesiAktif", ""), sesiReviewTersimpan, "mulaiUlangBertahan tidak menghapus sesi Review");

  tulis("puzzleMode", "review");
  await layar.perbarui();
  assert.equal(bacaTeks("puzzleSesiAktif", ""), sesiReviewTersimpan, "transisi Bertahan -> Review tidak menimpa sesi Review");
  await layar.tungguEfek();
  assert.equal(layar.sesi().soal.id, "skakmat-7701");
  assert.equal(layar.sesi().indeks, 2);

  // 4) Rentetan -> Review tanpa unmount (termasuk mulaiUlangRentetan/bersihkanSesi).
  tulis("puzzleMode", "rentetan");
  await layar.perbarui();
  await jedaSingkat(30);
  await layar.tungguEfek();
  await layar.jalankan(() => layar.sesi().mulaiUlangRentetan());
  await jedaSingkat(30);
  await layar.tungguEfek();
  assert.equal(bacaTeks("puzzleSesiAktif", ""), sesiReviewTersimpan, "mulaiUlangRentetan tidak menghapus sesi Review");

  tulis("puzzleMode", "review");
  await layar.perbarui();
  assert.equal(bacaTeks("puzzleSesiAktif", ""), sesiReviewTersimpan, "transisi Rentetan -> Review tidak menimpa sesi Review");
  await layar.tungguEfek();
  assert.equal(layar.sesi().soal.id, "skakmat-7701");
  assert.equal(layar.sesi().indeks, 2);

  // 5) Perubahan mode saat pemulihan/pemuatan belum selesai tidak menulis state salah ke penyimpanan.
  let lepasTundaRating = null;
  tundaRating = new Promise((resolve) => { lepasTundaRating = resolve; });
  tulis("puzzleMode", "rating");
  await layar.perbarui();
  assert.equal(
    bacaTeks("puzzleSesiAktif", ""),
    sesiReviewTersimpan,
    "selama muatSoal Rating belum selesai, soal Review lama tidak ditulis sebagai sesi Rating",
  );
  // Batalkan sebelum muatSoal Rating selesai dengan pindah ke Kesalahan.
  tulis("puzzleMode", "kesalahan");
  await layar.perbarui();
  tundaRating = null;
  lepasTundaRating();
  await jedaSingkat(30);
  await layar.tungguEfek();
  assert.equal(bacaTeks("puzzleSesiAktif", ""), sesiReviewTersimpan, "janji muatSoal Rating basi tidak menimpa sesi Review");

  tulis("puzzleMode", "review");
  await layar.perbarui();
  await layar.tungguEfek();
  assert.equal(layar.sesi().soal.id, "skakmat-7701");
  assert.equal(layar.sesi().indeks, 2);

  // 6) Penyimpanan & pemulihan mode Soal Rating tanpa unmount tetap bekerja.
  ratingKolam = [soalRatingMulti];
  tulis("puzzleMode", "rating");
  await layar.perbarui();
  await jedaSingkat(30);
  await layar.tungguEfek();
  assert.equal(layar.sesi().soal.id, "rating-7801");
  await layar.jalankan(() => layar.sesi().mainkan({ from: "d1", to: "d7" }));
  await jedaSingkat(30);
  await layar.tungguEfek();
  assert.equal(layar.sesi().indeks, 2);
  const sesiRatingTersimpan = bacaTeks("puzzleSesiAktif", "");
  assert.equal(JSON.parse(sesiRatingTersimpan).mode, "rating");
  assert.equal(JSON.parse(sesiRatingTersimpan).soalId, "rating-7801");
  assert.equal(JSON.parse(sesiRatingTersimpan).indeks, 2);

  ratingKolam = [soalRatingCadangan, soalRatingMulti];
  tulis("puzzleMode", "kesalahan");
  await layar.perbarui();
  await layar.tungguEfek();
  assert.equal(bacaTeks("puzzleSesiAktif", ""), sesiRatingTersimpan);
  tulis("puzzleMode", "rating");
  await layar.perbarui();
  await jedaSingkat(30);
  await layar.tungguEfek();
  assert.equal(layar.sesi().soal.id, "rating-7801", "sesi Soal Rating pulih utuh pasca-transisi tanpa unmount");
  assert.equal(layar.sesi().indeks, 2);

  // 7) Penyimpanan & pemulihan mode Harian tanpa unmount tetap bekerja.
  tulis("puzzleMode", "harian");
  await layar.perbarui();
  await layar.tungguEfek();
  assert.equal(layar.sesi().soal.id, "harian-2026-01-01");
  await layar.jalankan(() => layar.sesi().mainkan({ from: "d1", to: "d7" }));
  await jedaSingkat(30);
  await layar.tungguEfek();
  assert.equal(layar.sesi().indeks, 2);
  const sesiHarianTersimpan = bacaTeks("puzzleSesiAktif", "");
  assert.equal(JSON.parse(sesiHarianTersimpan).mode, "harian");
  assert.equal(JSON.parse(sesiHarianTersimpan).soalId, "harian-2026-01-01");

  tulis("puzzleMode", "rentetan");
  await layar.perbarui();
  await jedaSingkat(30);
  await layar.tungguEfek();
  assert.equal(bacaTeks("puzzleSesiAktif", ""), sesiHarianTersimpan);
  tulis("puzzleMode", "harian");
  await layar.perbarui();
  await layar.tungguEfek();
  assert.equal(layar.sesi().soal.id, "harian-2026-01-01", "sesi Harian pulih utuh pasca-transisi tanpa unmount");
  assert.equal(layar.sesi().indeks, 2);

  layar.unmount();
});

test("MC-AUD-PR39-01 lanjutan: transisi LANGSUNG Rating -> Harian dan Harian -> Rating tanpa unmount aman pada slot sesi tunggal", async (tes) => {
  percepatJeda(tes);
  pasangStorageMemori(tes);

  // Penyimpanan sesi aplikasi memang SATU slot (puzzleSesiAktif). Karena itu
  // yang dibuktikan di sini bukan dua sesi hidup bersamaan, melainkan:
  // (1) transisi langsung tidak pernah menulis soal lama dengan konteks mode
  //     baru (state basi), dan (2) slot hanya diambil alih oleh sesi sah milik
  //     mode yang sedang aktif setelah pemuatannya sendiri selesai, dan
  // (3) sesi yang sedang menempati slot pulih utuh saat mode-nya ditinggalkan
  //     ke mode yang tidak menulis sesi lalu kembali — dibuktikan pada test
  //     MC-AUD-PR39-01 utama; di sini fokusnya pasangan langsung Rating/Harian.
  const soalRatingMulti = modulTekaTeki.normalisasiSoal({
    problemid: 7801,
    fen: "6k1/5ppp/p7/8/8/8/8/3R2K1 b - - 0 1",
    moves: "a6a5 d1d7 g8f8 d7d8",
    rating: 1200, tema: "mateIn2",
  }, "rating");
  const soalHarianMulti = modulTekaTeki.normalisasiSoal({
    problemid: 7901,
    fen: "6k1/5ppp/8/8/8/8/8/3R2K1 w - - 0 1",
    moves: "d1-d7;g8-f8;d7-d8",
    tanggal: "2026-01-01",
  }, "harian");

  let ratingKolam = [soalRatingMulti];
  tulis("puzzleMode", "rating");
  tulisBoolean("puzzleLompatCepat", false);
  const layar = pasangLayarPenuh(tes, {
    tanggal: "2026-01-01",
    muatSoalKustom: async (jenis) => (jenis === "rating" ? ratingKolam : jenis === "harian" ? [soalHarianMulti] : []),
  });

  // Satu renderer yang sama untuk seluruh test: tidak pernah unmount di tengah.
  await layar.mount();
  await jedaSingkat(30);
  await layar.tungguEfek();

  /* --- Skenario A: Rating -> Harian (langsung) --- */
  assert.equal(layar.sesi().soal.id, "rating-7801");
  await layar.jalankan(() => layar.sesi().mainkan({ from: "d1", to: "d7" }));
  await jedaSingkat(30);
  await layar.tungguEfek();
  assert.equal(layar.sesi().indeks, 2);
  const fenRating = layar.sesi().fen;
  const slotRating = bacaTeks("puzzleSesiAktif", "");
  assert.deepEqual(
    (({ sumber, mode, soalId, indeks }) => ({ sumber, mode, soalId, indeks }))(JSON.parse(slotRating)),
    { sumber: "rating", mode: "rating", soalId: "rating-7801", indeks: 2 },
  );

  tulis("puzzleMode", "harian");
  await layar.perbarui();
  await layar.tungguEfek();
  // Harian tampil dengan soal & FEN-nya sendiri, bukan soal Rating lama.
  assert.equal(layar.sesi().soal.id, "harian-2026-01-01");
  assert.equal(layar.sesi().fen, soalHarianMulti.fen);
  // Slot diambil alih HANYA oleh sesi Harian yang sah: konteks konsisten
  // (sumber=harian, mode=harian, soalId Harian) — soal Rating lama tidak
  // pernah tertulis ulang dengan label konteks Harian.
  const slotHarianAwal = JSON.parse(bacaTeks("puzzleSesiAktif", ""));
  assert.deepEqual(
    (({ sumber, mode, soalId, indeks }) => ({ sumber, mode, soalId, indeks }))(slotHarianAwal),
    { sumber: "harian", mode: "harian", soalId: "harian-2026-01-01", indeks: 0 },
  );

  await layar.jalankan(() => layar.sesi().mainkan({ from: "d1", to: "d7" }));
  await jedaSingkat(30);
  await layar.tungguEfek();
  assert.equal(layar.sesi().indeks, 2);
  const fenHarian = layar.sesi().fen;
  const slotHarian = bacaTeks("puzzleSesiAktif", "");
  assert.equal(JSON.parse(slotHarian).indeks, 2);
  assert.equal(JSON.parse(slotHarian).mode, "harian");

  /* --- Skenario B: Harian -> Rating (langsung) --- */
  ratingKolam = [soalRatingMulti];
  tulis("puzzleMode", "rating");
  await layar.perbarui();
  await jedaSingkat(30);
  await layar.tungguEfek();
  // Rating tampil dengan soal Rating (bukan soal Harian yang diberi label
  // Rating), dan slot kini milik konteks Rating yang konsisten.
  assert.equal(layar.sesi().soal.id, "rating-7801");
  const slotRatingBaru = JSON.parse(bacaTeks("puzzleSesiAktif", ""));
  assert.equal(slotRatingBaru.sumber, "rating");
  assert.equal(slotRatingBaru.mode, "rating");
  assert.equal(slotRatingBaru.soalId, "rating-7801");
  assert.notEqual(slotRatingBaru.soalId, JSON.parse(slotHarian).soalId);

  await layar.jalankan(() => layar.sesi().mainkan({ from: "d1", to: "d7" }));
  await jedaSingkat(30);
  await layar.tungguEfek();
  assert.equal(layar.sesi().indeks, 2);
  assert.equal(layar.sesi().fen, fenRating, "posisi Rating yang dimainkan konsisten dengan sesi Rating awal");
  const slotRatingDimainkan = bacaTeks("puzzleSesiAktif", "");
  assert.equal(JSON.parse(slotRatingDimainkan).indeks, 2);

  /* --- Kembali langsung ke Harian: sesi Harian tidak tertukar Rating --- */
  tulis("puzzleMode", "harian");
  await layar.perbarui();
  await layar.tungguEfek();
  assert.equal(layar.sesi().soal.id, "harian-2026-01-01");
  assert.equal(layar.sesi().fen, soalHarianMulti.fen);
  const slotAkhir = JSON.parse(bacaTeks("puzzleSesiAktif", ""));
  assert.deepEqual(
    (({ sumber, mode, soalId }) => ({ sumber, mode, soalId }))(slotAkhir),
    { sumber: "harian", mode: "harian", soalId: "harian-2026-01-01" },
  );
  assert.ok(fenHarian && fenRating && fenHarian !== fenRating);

  layar.unmount();
});

test("MC-AUD-PR39-02: bersihkanSesi selalu memakai bolehSimpanPulih terbaru tanpa stale closure maupun re-memoisasi sia-sia", async (tes) => {
  percepatJeda(tes);
  pasangStorageMemori(tes);

  const soal1 = modulTekaTeki.normalisasiSoal({
    problemid: 8101,
    fen: "6k1/5ppp/8/8/8/8/8/3R2K1 w - - 0 1",
    moves: "d1-d7;g8-f8;d7-d8",
    rating: 1200,
    type: "Mate in Two",
  }, "skakmat");
  const soal2 = modulTekaTeki.normalisasiSoal({
    problemid: 8102,
    fen: "6k1/5ppp/8/8/8/8/8/4R1K1 w - - 0 1",
    moves: "e1-e8",
    rating: 1200,
    type: "Mate in One",
  }, "skakmat");

  const muat = buatPemuatJsx({
    "src/modul/tekaTeki/pemuat.js": {
      VERSI_DATA: "uji",
      JENIS_SOAL: modulTekaTeki.JENIS_SOAL,
      muatSoal: async () => [soal1, soal2],
      resetCacheSoal: () => {},
    },
  }, {
    "chess.js": chessPkg,
  });
  const useSesiTekaTeki = muat("src/halaman/TekaTeki/logika/useSesiTekaTeki.js").default;

  let hasilSesi = null;
  function PembungkusUji({ pulihkanSesi, ketuk }) {
    hasilSesi = useSesiTekaTeki({
      sumber: "skakmat",
      modeSesi: "review",
      pulihkanSesi,
    });
    return React.createElement("div", { "data-ketuk": ketuk });
  }

  let renderer = null;
  tes.after(() => { if (renderer) act(() => renderer.unmount()); });

  await act(async () => {
    renderer = TestRenderer.create(React.createElement(PembungkusUji, { pulihkanSesi: true, ketuk: 0 }));
  });
  await act(async () => { await jedaSingkat(25); });

  const refAwal = hasilSesi.bersihkanSesi;
  // Render ulang dengan pulihkanSesi tetap true -> referensi callback stabil (tanpa pembuatan ulang sia-sia).
  await act(async () => {
    renderer.update(React.createElement(PembungkusUji, { pulihkanSesi: true, ketuk: 1 }));
  });
  assert.equal(hasilSesi.bersihkanSesi, refAwal, "bersihkanSesi stabil ketika dependency tidak berubah");

  // Simpan sesi berharga di penyimpanan, lalu matikan izin pemulihan TANPA mengubah daftar/soalBaru/batalkanBalasan.
  const sesiDilindungi = JSON.stringify({
    sumber: "skakmat", mode: "review", soalId: "skakmat-8101", indeks: 2,
    langkahNyata: [{ from: "d1", to: "d7" }, { from: "g8", to: "f8" }], status: "belum",
  });
  tulis("puzzleSesiAktif", sesiDilindungi);

  await act(async () => {
    renderer.update(React.createElement(PembungkusUji, { pulihkanSesi: false, ketuk: 2 }));
  });
  const refSaatMati = hasilSesi.bersihkanSesi;
  assert.notEqual(refSaatMati, refAwal, "bersihkanSesi diperbarui saat bolehSimpanPulih berubah true -> false");

  await act(async () => { hasilSesi.bersihkanSesi(); });
  assert.equal(
    bacaTeks("puzzleSesiAktif", ""),
    sesiDilindungi,
    "bersihkanSesi terbaru dengan bolehSimpanPulih=false tidak menghapus puzzleSesiAktif",
  );

  // Nyalakan kembali pulihkanSesi (false -> true) lalu panggil bersihkanSesi(): wajib menghapus puzzleSesiAktif.
  let hapusTerpanggil = false;
  const asliSetItem = globalThis.localStorage.setItem;
  globalThis.localStorage.setItem = (k, v) => {
    if (k.endsWith("puzzleSesiAktif") && v === "") hapusTerpanggil = true;
    asliSetItem(k, v);
  };
  await act(async () => {
    renderer.update(React.createElement(PembungkusUji, { pulihkanSesi: true, ketuk: 3 }));
  });
  assert.notEqual(hasilSesi.bersihkanSesi, refSaatMati, "bersihkanSesi diperbarui saat bolehSimpanPulih berubah false -> true");

  await act(async () => { hasilSesi.bersihkanSesi(); });
  globalThis.localStorage.setItem = asliSetItem;
  // (1) Penghapusan benar-benar terjadi.
  assert.equal(hapusTerpanggil, true, "bersihkanSesi terbaru dengan bolehSimpanPulih=true memanggil hapusSesiTersimpan()");

  // (2)+(3) Setelah seluruh efek React selesai (act di atas sudah mem-flush
  // efek simpan), bedakan penghapusan dari penulisan ulang yang sah:
  // bersihkanSesi membuka soal baru lewat soalBaru(), dan efek simpan boleh
  // menyimpan sesi BARU tersebut. Jadi keadaan akhir yang benar BUKAN slot
  // kosong dan BUKAN data lama yang tertinggal, melainkan sesi baru yang
  // konsisten dengan soal yang sedang tampil di state hook saat ini.
  assert.ok(hasilSesi.soal, "setelah bersihkanSesi ada soal baru yang terbuka");
  const akhir = JSON.parse(bacaTeks("puzzleSesiAktif", "{}"));
  assert.equal(akhir.soalId, hasilSesi.soal.id, "slot akhir berisi soal baru yang sedang tampil, bukan soal lama");
  assert.equal(akhir.sumber, "skakmat");
  assert.equal(akhir.mode, "review");
  assert.equal(akhir.indeks, hasilSesi.indeks, "indeks slot akhir konsisten dengan state sesi baru");
  assert.deepEqual(akhir.langkahNyata, hasilSesi.langkahNyata, "langkah slot akhir konsisten dengan state sesi baru");
  assert.notDeepEqual(
    akhir,
    JSON.parse(sesiDilindungi),
    "data sesi lama yang dilindungi tidak tertinggal sebagai keadaan akhir",
  );
  assert.ok(
    !(akhir.soalId === "skakmat-8101" && akhir.indeks === 2),
    "kombinasi soal+indeks lama (skakmat-8101 indeks 2) sudah tidak menjadi keadaan akhir",
  );
});
