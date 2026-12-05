/**
 * Pengujian arsitektur modular & regresi Tahap 3 Teka-Teki (MC-TT-009 – MC-TT-012):
 *  - MC-TT-009: Dekomposisi `useSesiTekaTeki.js` menjadi `usePewaktuSoal.js` dan
 *    `useStateModeTekaTeki.js` dengan batas modul yang bersih.
 *  - MC-TT-010: Pemusatan seluruh ikon SVG fitur ke `src/components/svg/index.js`
 *    tanpa `<svg>` inline di komponen UI fitur (kecuali kanvas panah dinamis papan).
 *  - MC-TT-011: Ekstraksi modul murni `geometriPapan.js` (grid, kontras WCAG AA,
 *    poligon panah lurus/kuda) dan memoisasi perhitungan render di `papanInteraktif.jsx`.
 *  - MC-TT-012: Konsolidasi gaya tombol & perakit status `gayaPanelTekaTeki.js`,
 *    penghapusan kapsul/badge dekoratif sesuai `struktur-fitur-modular`, serta
 *    pengaman `disabled` tombol Analisa pada `PanelSoalRating`, `PanelHarian`, dan
 *    `PanelKesalahan` selama `solusiBerjalan`.
 */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import React from "react";
import TestRenderer from "react-test-renderer";

import * as chessJs from "chess.js";
import {
  daftarPetak,
  langkahKotak,
  pusatPetak,
  rasioKontras,
  titikKePoints,
  titikPanah,
  WARNA_PANAH,
  warnaDariPeristiwa,
  warnaTeksKoordinat,
} from "../src/halaman/TekaTeki/papan/geometriPapan.js";
import {
  KELAS_TOMBOL_SEKUNDER,
  KELAS_TOMBOL_UTAMA_PANEL,
  KELAS_TOMBOL_UTAMA_RINGKAS,
  ringkasStatusPanel,
} from "../src/halaman/TekaTeki/komponen/gayaPanelTekaTeki.js";
import usePewaktuSoal from "../src/halaman/TekaTeki/logika/usePewaktuSoal.js";
import {
  mundurkanBenarKesalahan,
  rakitSoalKesalahan,
} from "../src/halaman/TekaTeki/logika/useStateModeTekaTeki.js";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const { act } = TestRenderer;
const akarRepo = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function kumpulkanBerkas(dir) {
  const hasil = [];
  for (const entri of readdirSync(dir, { withFileTypes: true })) {
    const penuh = join(dir, entri.name);
    if (entri.isDirectory()) hasil.push(...kumpulkanBerkas(penuh));
    else if (/\.(js|jsx|ts|tsx)$/.test(entri.name)) hasil.push(penuh);
  }
  return hasil.sort();
}

test("MC-TT-009: usePewaktuSoal menjaga akumulasi jeda, membekukan tepat waktu, dan me-reset bersih", async (t) => {
  t.mock.timers.enable({ apis: ["Date", "setInterval"] });

  let hasil = null;
  function Pembungkus(props) {
    hasil = usePewaktuSoal(props);
    return null;
  }

  const soal = { id: "s1", pembuka: null };
  let renderer;
  await act(async () => {
    renderer = TestRenderer.create(React.createElement(Pembungkus, {
      catatWaktuSoal: true,
      soal,
      belumSelesai: true,
      pembukaBerjalan: false,
      status: "belum",
    }));
  });

  await act(async () => {
    hasil.resetPewaktu(0, true);
  });
  await act(async () => {
    t.mock.timers.tick(600);
  });
  assert.equal(hasil.waktu, 600, "stopwatch bertambah selama pencatatan aktif");

  // Matikan pencatatan di tengah soal → jeda 2.000 ms tidak boleh ikut dihitung.
  await act(async () => {
    renderer.update(React.createElement(Pembungkus, {
      catatWaktuSoal: false,
      soal,
      belumSelesai: true,
      pembukaBerjalan: false,
      status: "belum",
    }));
  });
  await act(async () => {
    t.mock.timers.tick(2000);
  });
  assert.equal(hasil.waktu, 600, "waktu tetap beku selama pencatatan mati");

  // Nyalakan kembali → lanjut dari 600 ms.
  await act(async () => {
    renderer.update(React.createElement(Pembungkus, {
      catatWaktuSoal: true,
      soal,
      belumSelesai: true,
      pembukaBerjalan: false,
      status: "belum",
    }));
  });
  await act(async () => {
    t.mock.timers.tick(400);
  });
  let dipakai = 0;
  await act(async () => {
    dipakai = hasil.bekukanPewaktu();
  });
  assert.equal(dipakai, 1000, "bekukanPewaktu mengembalikan tepat durasi aktif tanpa durasi jeda");

  await act(async () => {
    hasil.resetPewaktu(250, false);
  });
  assert.equal(hasil.waktu, 250);
  renderer.unmount();
});

test("MC-TT-009: useSesiTekaTeki didekomposisi secara modular ke usePewaktuSoal dan useStateModeTekaTeki", () => {
  const isiSesi = readFileSync(join(akarRepo, "src/halaman/TekaTeki/logika/useSesiTekaTeki.js"), "utf8");
  const barisSesi = isiSesi.split("\n").length;

  assert.ok(isiSesi.includes('./usePewaktuSoal.js'), "useSesiTekaTeki memakai sub-hook usePewaktuSoal");
  assert.ok(isiSesi.includes('./useStateModeTekaTeki.js'), "useSesiTekaTeki memakai sub-hook useStateModeTekaTeki");
  assert.ok(barisSesi < 850, `useSesiTekaTeki tetap ramping (${barisSesi} baris < 850)`);

  assert.equal(rakitSoalKesalahan(null), null);
  const soal = rakitSoalKesalahan({
    id: "err-1",
    fen: "7k/6pp/p7/8/8/8/5PPP/4R1K1 b - - 0 1",
    langkahTerbaik: "h8g8",
    tanggal: "2026-12-02",
  });
  assert.equal(soal.pihak, "b", "rakitSoalKesalahan menghormati giliran FEN Hitam");
  assert.deepEqual(soal.langkah, ["h8g8"]);

  const mundur = mundurkanBenarKesalahan({ skor: 2, indeks: 2, selesai: false, terbaik: 3, daftar: [{}, {}, {}] });
  assert.equal(mundur.skor, 1);
  assert.equal(mundur.indeks, 1);
});

test("MC-TT-010: seluruh ikon UI Teka-Teki terpusat di src/components/svg/index.js tanpa inline <svg> liar", () => {
  const muat = buatPemuatJsx({ "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children } });
  const svgPusat = muat("src/components/svg/index.js");

  const eksporWajib = [
    "IkonGiliranPapan",
    "JALUR_BIDAK_GILIRAN",
    "IkonCari",
    "IkonLewati",
    "IkonPengaturan",
    "IkonSampah",
    "IkonSilangKecil",
    "IkonTambah",
    "IkonApiRantai",
    "IkonJamBertahan",
    "IkonKalenderHarian",
    "IkonModeLatihan",
    "IkonPetirKilat",
    "IkonTrofiSelesai",
    "IkonNavigasiLangkah",
    "IkonHasilLangkah",
    "IkonLingkaranCentang",
    "IkonLingkaranSilang",
  ];
  for (const nama of eksporWajib) {
    assert.ok(nama in svgPusat, `src/components/svg/index.js mengekspor ${nama}`);
  }

  // Dekoratif (aria-hidden) vs bermakna (role="img" + aria-label).
  const dekoratif = TestRenderer.create(React.createElement(svgPusat.IkonPetirKilat)).toJSON();
  assert.equal(dekoratif.props["aria-hidden"], "true");
  const bermakna = TestRenderer.create(React.createElement(svgPusat.IkonPetirKilat, { ariaLabel: "Mode Kilat" })).toJSON();
  assert.equal(bermakna.props.role, "img");
  assert.equal(bermakna.props["aria-label"], "Mode Kilat");
  assert.equal(bermakna.props["aria-hidden"], undefined);

  // Token desain semantik pada ikon kalender harian & status langkah (bukan HEX mentah #81b64c / #34A853 / #EA4335).
  const kalender = TestRenderer.create(React.createElement(svgPusat.IkonKalenderHarian)).toJSON();
  assert.equal(kalender.props.stroke, "var(--backgroundBoxBoxHighlighted)");
  const langkahBenar = TestRenderer.create(React.createElement(svgPusat.IkonHasilLangkah, { benar: true })).toJSON();
  const langkahSalah = TestRenderer.create(React.createElement(svgPusat.IkonHasilLangkah, { benar: false })).toJSON();
  assert.equal(langkahBenar.props.fill, "var(--winGreen)");
  assert.equal(langkahSalah.props.fill, "var(--lossRed)");

  // Rak src/components/svg/** dilarang mengimpor rak halaman fitur.
  for (const berkas of kumpulkanBerkas(join(akarRepo, "src/components/svg"))) {
    const isi = readFileSync(berkas, "utf8");
    assert.doesNotMatch(
      isi,
      /halaman\//,
      `${relative(akarRepo, berkas)} tidak boleh mengimpor src/halaman/*`,
    );
  }

  // Di seluruh src/halaman/TekaTeki/** hanya papanInteraktif.jsx yang boleh punya
  // kanvas vektor <svg className="arrows ..."> untuk menggambar koordinat panah.
  const denganSvg = [];
  for (const berkas of kumpulkanBerkas(join(akarRepo, "src/halaman/TekaTeki"))) {
    const isi = readFileSync(berkas, "utf8");
    if (isi.includes("<svg")) denganSvg.push(relative(akarRepo, berkas));
  }
  assert.deepEqual(
    denganSvg,
    ["src/halaman/TekaTeki/papan/papanInteraktif.jsx"],
    "seluruh ikon UI di src/halaman/TekaTeki wajib melalui komponen SVG terpusat",
  );
});

test("MC-TT-011: geometriPapan menghitung grid, kontras WCAG AA, dan poligon panah lurus/kuda secara murni", () => {
  const putih = daftarPetak("w");
  const hitam = daftarPetak("b");
  assert.equal(putih.length, 64);
  assert.equal(hitam.length, 64);
  assert.equal(putih[0], "a8");
  assert.equal(putih[63], "h1");
  assert.equal(hitam[0], "h1");
  assert.equal(hitam[63], "a8");

  assert.deepEqual(pusatPetak("a8", "w"), { x: 6.25, y: 6.25 });
  assert.deepEqual(pusatPetak("a8", "b"), { x: 93.75, y: 93.75 });
  assert.deepEqual(langkahKotak("g1", "f3"), { dx: -1, dy: 2 });

  // Kontras WCAG AA minimal 4.5:1 terhadap latar terang maupun gelap.
  assert.ok(rasioKontras("#ffffff", "#000000") > 20);
  const teksTerang = warnaTeksKoordinat("#f0d9b5", "#b58863");
  const teksGelap = warnaTeksKoordinat("#b58863", "#f0d9b5");
  assert.ok(rasioKontras(teksTerang, "#f0d9b5") >= 4.5, "teks petak terang memenuhi kontras AA");
  assert.ok(rasioKontras(teksGelap, "#b58863") >= 4.5, "teks petak gelap memenuhi kontras AA");

  // Pemetaan tombol modifier anotasi.
  assert.equal(warnaDariPeristiwa({ shiftKey: true }), "merah");
  assert.equal(warnaDariPeristiwa({ ctrlKey: true }), "hijau");
  assert.equal(warnaDariPeristiwa({ altKey: true }), "biru");
  assert.equal(warnaDariPeristiwa({}), "bawaan");
  assert.ok(WARNA_PANAH.hijau);

  // Panah lurus punya 7 titik poligon; panah langkah kuda punya 9 titik poligon siku.
  const lurus = titikPanah("e2", "e4", "w");
  const kuda = titikPanah("g1", "f3", "w");
  assert.equal(lurus.length, 7);
  assert.equal(kuda.length, 9);
  assert.match(titikKePoints(lurus), /^\d+\.\d{3},\d+\.\d{3}/);

  // papanInteraktif.jsx memakai geometriPapan dan memoisasi peta/petak/sasaran.
  const isiPapan = readFileSync(join(akarRepo, "src/halaman/TekaTeki/papan/papanInteraktif.jsx"), "utf8");
  assert.ok(isiPapan.includes('from "./geometriPapan.js"'));
  assert.ok(isiPapan.includes("useMemo(() => petaBidak(fen), [fen])"));
  assert.ok(isiPapan.includes("useMemo(() => daftarPetak(orientasi), [orientasi])"));
});

test("MC-TT-012: gayaPanelTekaTeki seragam, tema & kartu bebas badge kapsul dekoratif, dan Analisa dikunci saat solusi berjalan", () => {
  const t = (k) => k;
  assert.ok(KELAS_TOMBOL_SEKUNDER.includes("bg-backgroundDropdown"));
  assert.ok(KELAS_TOMBOL_UTAMA_PANEL.includes("h-10"));
  assert.ok(KELAS_TOMBOL_UTAMA_RINGKAS.includes("h-9"));

  assert.deepEqual(ringkasStatusPanel({ t, soal: null, status: "belum" }), {
    tampilkanGiliran: false,
    giliran: "tekaTeki.panel.giliranPutih",
    judulStatus: "tekaTeki.status.memuat",
  });
  assert.deepEqual(ringkasStatusPanel({ t, soal: { pihak: "b" }, status: "belum" }), {
    tampilkanGiliran: true,
    giliran: "tekaTeki.panel.giliranHitam",
    judulStatus: "tekaTeki.panel.giliranHitam",
  });
  assert.equal(ringkasStatusPanel({ t, soal: { pihak: "w" }, status: "benar" }).tampilkanGiliran, false);

  const muat = buatPemuatJsx({
    "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children },
    "src/components/ui/index.js": { PilihRingkas: () => null },
    "src/halaman/TekaTeki/komponen/pengaturanTekaTeki.jsx": { default: () => null },
  }, { "chess.js": chessJs });
  const { BagianBawahPanel } = muat("src/halaman/TekaTeki/komponen/komponenPanelUmum.jsx");
  const PanelSoalRating = muat("src/halaman/TekaTeki/rating/PanelSoalRating.jsx").default;
  const PanelHarian = muat("src/halaman/TekaTeki/harian/PanelHarian.jsx").default;
  const PanelKesalahan = muat("src/halaman/TekaTeki/kesalahan/PanelKesalahan.jsx").default;
  const KartuModeTekaTeki = muat("src/halaman/TekaTeki/komponen/kartuModeTekaTeki.jsx").default;

  // Tema soal tampil sebagai teks tipografis biasa (tanpa kapsul rounded-full).
  const bawah = TestRenderer.create(React.createElement(BagianBawahPanel, {
    t,
    sesi: {
      soal: { id: "s1", pihak: "w" },
      status: "benar",
      pesan: "selesai",
      belumSelesai: false,
      solusiBerjalan: false,
      riwayat: [{ tema: ["fork", "pin"] }],
      aktif: 0,
      ulangSoal: () => {},
      soalBaru: () => {},
      ambilPetunjuk: () => {},
      lihatSolusi: () => {},
    },
    rating: { rating: { rating: 1350 }, deltaTerakhir: 12 },
    modeInfo: null,
    onAnalisa: () => {},
  }));
  const elemenTema = bawah.root.findByProps({ "aria-label": "tekaTeki.panel.temaSoal" });
  assert.equal(elemenTema.type, "p");
  assert.equal(elemenTema.children.join(""), "fork \u00b7 pin");
  assert.doesNotMatch(String(elemenTema.props.className), /rounded-full/);

  // KartuModeTekaTeki menampilkan label beta sebagai teks biasa tanpa kapsul latar.
  const kartu = TestRenderer.create(React.createElement(KartuModeTekaTeki, {
    kunci: "harian",
    ikon: "harian",
    judul: "Soal Harian",
    deskripsi: "Satu soal per hari",
    labelTombol: "Mulai",
    segera: false,
    beta: true,
    labelBeta: "Versi Beta",
    onClick: () => {},
  }));
  const labelBeta = kartu.root.findByProps({ children: "Versi Beta" });
  assert.doesNotMatch(String(labelBeta.props.className), /bg-backgroundBoxBoxHover|rounded/);

  // Saat solusiBerjalan = true, tombol Analisa posisi dikunci di PanelSoalRating, PanelHarian, dan PanelKesalahan.
  const ratingRenderer = TestRenderer.create(React.createElement(PanelSoalRating, {
    t,
    sesi: {
      soal: { id: "r1", pihak: "w", rating: 1400, tema: ["pin"] },
      status: "salah",
      belumSelesai: false,
      dibantu: true,
      pesan: "solusi",
      memuat: false,
      solusiBerjalan: true,
      pembukaBerjalan: false,
      salahSementara: false,
      indeks: 2,
      soalBaru: () => {},
      ulangSoal: () => {},
      ambilPetunjuk: () => {},
      lihatSolusi: () => {},
    },
    rating: { rating: { rating: 1400 }, deltaTerakhir: null },
    attempts: [],
    onAnalisa: () => {},
    onSertakanSeen: () => {},
    bisaSertakanSeen: false,
  }));
  assert.equal(ratingRenderer.root.findByProps({ children: "tekaTeki.panel.analisaPosisi" }).props.disabled, true);

  const harianRenderer = TestRenderer.create(React.createElement(PanelHarian, {
    t,
    sesi: {
      soal: { id: "h1", pihak: "w" },
      status: "salah",
      belumSelesai: false,
      solusiBerjalan: true,
      harian: { tanggal: "2026-12-02", terbaik: 2, selesai: true },
      harianCadangan: false,
      mulaiUlangHarian: () => {},
    },
    onAnalisa: () => {},
  }));
  assert.equal(harianRenderer.root.findByProps({ children: "tekaTeki.panel.analisaPosisi" }).props.disabled, true);

  const kesalahanRenderer = TestRenderer.create(React.createElement(PanelKesalahan, {
    t,
    sesi: {
      soal: { id: "k1", pihak: "w" },
      status: "salah",
      belumSelesai: false,
      solusiBerjalan: true,
      kesalahan: { daftar: [{ id: "k1" }], indeks: 0, skor: 0, terbaik: 1, selesai: true },
      mulaiUlangKesalahan: () => {},
    },
    onAnalisa: () => {},
  }));
  assert.equal(kesalahanRenderer.root.findByProps({ children: "tekaTeki.panel.analisaPosisi" }).props.disabled, true);
});
