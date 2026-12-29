import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";
import { durasiAnimasiPapan } from "../src/modul/papan/index.js";

const { act } = TestRenderer;
const noop = () => {};
const suara = () => noop;
const ConfigContext = React.createContext({ animateMoves: [true], animationSpeed: ["normal"], haptics: [false] });
const Papan = () => null;
const Setup = () => null;
const Notation = () => null;
const engine = { DAFTAR_ENGINE: [], EngineCatur: class { constructor() { this.url = "test-engine"; } async mulai() {} async cari() { return { uci: "e7e5" }; } setop() {} tamat() {} }, cariEngine: () => ({ url: "test-engine" }) };
const muat = buatPemuatJsx({
  "src/lib/suaraPermainan.ts": { useGameSound: suara, sanSound: () => "move", GameSoundProvider: ({ children }) => children },
  "src/lib/i18n.jsx": { useI18n: () => ({ t: (key) => key }) },
  "src/modul/sesi/preferensi.js": { ConfigContext },
  "src/modul/analisis/mesin.js": { DAFTAR_ENGINE: [], EngineCatur: class {}, cariEngine: noop },
  "src/modul/analisis/garisPembukaan.js": { muatGarisPembukaan: async () => [] },
  "src/modul/analisis/openings.ts": { latestOpening: async () => undefined },
  "src/modul/maia/index.js": { ambilMesinMaia: noop },
  "src/modul/koleksi/games.ts": { saveGame: async () => ({}) },
  "src/modul/koleksi/database.js": { simpanBanyakPartai: async () => ({ tersimpan: 1 }) },
  "src/lib/clipboard.js": { salinTeks: noop },
  "src/halaman/MainCatur/PapanMain.jsx": { default: Papan },
  "src/halaman/MainCatur/SetupPanel.jsx": { default: Setup },
  "src/halaman/MainCatur/NotationPanel.jsx": { default: Notation },
  "src/halaman/MainCatur/main-catur.css": {},
  "src/halaman/PapanAnalisis/logika/tangkapanPapan.js": { gambarPapan: noop, unduhKanvas: noop, unduhTeks: noop },
}, { "lucide-react": { Plus: () => null, SearchCheck: () => null, X: () => null } });
const { useClock } = muat("src/modul/permainan/useClock.ts");
const { useGame } = muat("src/modul/permainan/useGame.ts");
let openingUji = async () => undefined;
const muatMain = buatPemuatJsx({
  "src/lib/suaraPermainan.ts": { useGameSound: suara, sanSound: () => "move", GameSoundProvider: ({ children }) => children },
  "src/lib/i18n.jsx": { useI18n: () => ({ t: (key) => key }) },
  "src/modul/sesi/preferensi.js": { ConfigContext },
  "src/modul/permainan/index.js": { useClock, useGame },
  "src/modul/analisis/mesin.js": engine,
  "src/modul/analisis/garisPembukaan.js": { muatGarisPembukaan: async () => [] },
  "src/modul/analisis/openings.ts": { latestOpening: (...args) => openingUji(...args) },
  "src/modul/maia/index.js": { ambilMesinMaia: noop },
  "src/modul/koleksi/games.ts": { saveGame: async () => ({}) },
  "src/modul/koleksi/database.js": { simpanBanyakPartai: async () => ({ tersimpan: 1 }) },
  "src/lib/clipboard.js": { salinTeks: noop },
  "src/halaman/MainCatur/PapanMain.jsx": { default: Papan },
  "src/halaman/MainCatur/SetupPanel.jsx": { default: Setup },
  "src/halaman/MainCatur/NotationPanel.jsx": { default: Notation },
  "src/halaman/MainCatur/main-catur.css": {},
  "src/halaman/PapanAnalisis/logika/tangkapanPapan.js": { gambarPapan: noop, unduhKanvas: noop, unduhTeks: noop },
}, { "lucide-react": { Plus: () => null, SearchCheck: () => null, X: () => null } });
const Main = muatMain("src/halaman/MainCatur/MainCatur.jsx").default;

function waktuPalsu(t) {
  let now = 0;
  t.mock.method(performance, "now", () => now);
  t.mock.timers.enable({ apis: ["setTimeout", "setInterval"] });
  return (ms) => act(() => { now += ms; t.mock.timers.tick(ms); });
}

function globalMain() {
  const lamaWindow = globalThis.window, lamaDocument = globalThis.document;
  globalThis.window = { addEventListener: noop, removeEventListener: noop };
  globalThis.document = { addEventListener: noop, removeEventListener: noop, visibilityState: "visible" };
  return () => {
    if (lamaWindow === undefined) delete globalThis.window; else globalThis.window = lamaWindow;
    if (lamaDocument === undefined) delete globalThis.document; else globalThis.document = lamaDocument;
  };
}

async function mountMain(t, { autoFlip = true, human = true, config = { animateMoves: [true], animationSpeed: ["normal"], haptics: [false] } } = {}) {
  const pulihkan = globalMain();
  let view, terbuka = true;
  await act(async () => { view = TestRenderer.create(React.createElement(ConfigContext.Provider, { value: config }, React.createElement(Main, { aktif: true, tabId: "tes-jam-animasi" }))); });
  const tutup = () => { if (!terbuka) return; terbuka = false; act(() => view.unmount()); pulihkan(); };
  t.after(tutup);
  const papan = () => view.root.findByType(Papan).props;
  const setup = () => view.root.findByType(Setup).props;
  const notation = () => view.root.findByType(Notation).props;
  const phase = () => view.root.findByProps({ "data-uji": "main-catur" }).props["data-phase"];
  if (human) act(() => { setup().ubah("b", { type: "human" }); });
  act(() => { setup().autoFlip(autoFlip); });
  return { view, papan, setup, notation, phase, tutup, mulai: () => act(() => setup().mulai()) };
}

function langkah(app, from, to, animasi = true) {
  const p = app.papan();
  let hasil;
  act(() => { hasil = p.onLangkah({ from, to }, animasi, p.fen); });
  return hasil;
}

test("jam: increment diterapkan sekali per giliran dan tidak bertambah saat timer berjalan", (t) => {
  const maju = waktuPalsu(t);
  let jam, view;
  const flagged = [];
  function Harness() { jam = useClock(180, 2, (side) => flagged.push(side)); return null; }
  act(() => { view = TestRenderer.create(React.createElement(Harness)); });
  t.after(() => act(() => view.unmount()));
  act(() => jam.start("w"));
  maju(1250);
  assert.equal(jam.left("w"), 178750);
  assert.equal(jam.left("b"), 180000);
  act(() => { jam.press("w"); jam.press("w"); jam.stop(); });
  assert.equal(jam.left("w"), 180750, "duplikasi event tidak menambah dua kali");
  assert.equal(jam.left("b"), 180000);
  assert.equal(jam.active, null);
  act(() => jam.start("b"));
  maju(1000);
  assert.equal(jam.left("b"), 179000);
  act(() => { jam.press("b"); jam.press("b"); });
  assert.equal(jam.left("b"), 181000);
  assert.equal(jam.active, "w");
  maju(1000);
  assert.equal(jam.left("w"), 179750);
  act(() => jam.press("w"));
  assert.equal(jam.left("w"), 181750, "giliran berikutnya boleh mendapat increment lagi");
  assert.deepEqual(flagged, []);
  act(() => jam.unpress("w"));
  assert.equal(jam.left("w"), 179750);
});

test("jam unlimited tidak berjalan, memberi peringatan, atau mengakhiri partai", (t) => {
  const maju = waktuPalsu(t);
  let jam, view;
  const flagged = [];
  function Harness() { jam = useClock(0, 0, (side) => flagged.push(side)); return null; }
  act(() => { view = TestRenderer.create(React.createElement(Harness)); });
  t.after(() => act(() => view.unmount()));
  act(() => { jam.start("w"); jam.press("w"); jam.stop(); jam.start("b"); jam.stop(); });
  maju(5000);
  assert.equal(jam.active, null);
  assert.equal(jam.left("w"), 0);
  assert.equal(jam.left("b"), 0);
  assert.deepEqual(flagged, []);
});

test("jam flag yang benar tetap terjadi sekali dan reset memulihkan giliran berikutnya", (t) => {
  const maju = waktuPalsu(t);
  let jam, view;
  const flagged = [];
  function Harness() { jam = useClock(1, 2, (side) => flagged.push(side)); return null; }
  act(() => { view = TestRenderer.create(React.createElement(Harness)); });
  t.after(() => act(() => view.unmount()));
  act(() => jam.start("w"));
  maju(1100);
  assert.deepEqual(flagged, ["w"]);
  assert.equal(jam.active, null);
  act(() => { jam.press("w"); jam.start("w"); jam.stop(); });
  assert.deepEqual(flagged, ["w"]);
  assert.equal(jam.left("w"), 0);
  act(() => { jam.reset(); jam.start("b"); });
  maju(1100);
  assert.deepEqual(flagged, ["w", "b"]);
});

test("Main menolak event lama dan memakai increment tepat sekali untuk kedua sisi", async (t) => {
  const maju = waktuPalsu(t);
  const app = await mountMain(t, { autoFlip: false });
  app.mulai();
  maju(1250);
  assert.equal(app.papan().waktu("w"), 178750);
  assert.equal(app.papan().waktu("b"), 180000);
  const awal = app.papan().fen;
  assert.equal(langkah(app, "e2", "e4"), true);
  assert.equal(app.papan().waktu("w"), 180750);
  assert.equal(app.papan().game.sans.length, 1);
  act(() => { assert.equal(app.papan().onLangkah({ from: "e2", to: "e4" }, true, awal), false); });
  assert.equal(app.papan().waktu("w"), 180750);
  maju(1000);
  assert.equal(app.papan().waktu("b"), 179000);
  assert.equal(langkah(app, "e7", "e5", false), true);
  assert.equal(app.papan().waktu("b"), 181000);
  assert.equal(app.papan().waktu("w"), 180750);
  maju(1000);
  assert.equal(app.papan().waktu("w"), 179750);
  assert.equal(app.phase(), "playing");
});

test("Main: increment nol tidak menambah waktu dan kontrol berbeda tetap terpisah", async (t) => {
  const maju = waktuPalsu(t);
  const app = await mountMain(t, { autoFlip: false });
  act(() => { app.setup().samaWaktu(false); app.setup().ubah("w", { time: 2, increment: 0 }); app.setup().ubah("b", { time: 4, increment: 3 }); });
  app.mulai();
  assert.equal(app.papan().waktu("w"), 120000);
  assert.equal(app.papan().waktu("b"), 240000);
  maju(1250);
  assert.equal(langkah(app, "e2", "e4"), true);
  assert.equal(app.papan().waktu("w"), 118750);
  maju(1000);
  assert.equal(langkah(app, "e7", "e5"), true);
  assert.equal(app.papan().waktu("w"), 118750);
  assert.equal(app.papan().waktu("b"), 242000);
  maju(1000);
  assert.equal(app.papan().waktu("w"), 117750);
});

test("Main: takeback melawan engine memulihkan snapshot waktu dan increment berikut tetap sekali", async (t) => {
  const maju = waktuPalsu(t);
  const app = await mountMain(t, { autoFlip: false, human: false });
  app.mulai();
  maju(1000);
  assert.equal(langkah(app, "e2", "e4"), true);
  assert.equal(app.papan().waktu("w"), 181000);
  await act(async () => { await new Promise((resolve) => setImmediate(resolve)); });
  assert.deepEqual(app.papan().game.sans, ["e4", "e5"]);
  assert.equal(app.papan().waktu("b"), 182000);
  act(() => app.notation().takeback());
  assert.deepEqual(app.papan().game.sans, []);
  assert.equal(app.papan().waktu("w"), 180000);
  assert.equal(app.papan().waktu("b"), 180000);
  maju(1000);
  assert.equal(app.papan().waktu("w"), 179000);
  assert.equal(langkah(app, "e2", "e4"), true);
  assert.equal(app.papan().waktu("w"), 181000);
  await act(async () => { await new Promise((resolve) => setImmediate(resolve)); });
  assert.equal(app.papan().waktu("b"), 182000);
});

test("Main dengan White unlimited tidak flag saat berpindah ke Black berjam", async (t) => {
  const maju = waktuPalsu(t);
  const app = await mountMain(t, { autoFlip: false });
  act(() => { app.setup().samaWaktu(false); app.setup().ubah("w", { timeMode: "unlimited" }); });
  app.mulai();
  assert.equal(app.papan().waktu("w"), undefined);
  assert.equal(app.papan().waktu("b"), 180000);
  maju(1000);
  assert.equal(app.phase(), "playing");
  assert.equal(langkah(app, "e2", "e4"), true);
  assert.equal(app.phase(), "playing");
  maju(1000);
  assert.equal(app.papan().waktu("b"), 179000);
  assert.equal(langkah(app, "e7", "e5"), true);
  assert.equal(app.papan().waktu("b"), 181000);
  assert.equal(app.papan().waktu("w"), undefined);
  maju(1000);
  assert.equal(app.phase(), "playing");
});

test("Main menunggu luncuran klik lalu flip; seret tidak diputar ulang dan navigasi tetap bisa meluncur", async (t) => {
  const maju = waktuPalsu(t);
  const app = await mountMain(t);
  app.mulai();
  assert.equal(app.papan().orientasi, "w");
  assert.equal(langkah(app, "e2", "e4"), true);
  assert.equal(app.papan().animasiLangkah, true);
  assert.equal(app.papan().orientasi, "w");
  maju(299);
  assert.equal(app.papan().orientasi, "w");
  maju(50);
  assert.equal(app.papan().orientasi, "w", "fallback memberi frame terakhir kesempatan selesai");
  maju(1);
  assert.equal(app.papan().orientasi, "b");
  assert.equal(langkah(app, "e7", "e5", false), true);
  assert.equal(app.papan().animasiLangkah, false, "bidak yang sudah diseret tidak kembali ke asal");
  assert.equal(app.papan().orientasi, "w");
  act(() => app.papan().game.goto(1));
  assert.equal(app.papan().animasiLangkah, false);
  act(() => app.papan().game.goto(2));
  assert.equal(app.papan().animasiLangkah, true, "navigasi satu langkah boleh meluncur lagi");
  assert.equal(langkah(app, "g1", "f3"), true);
  assert.equal(app.papan().animasiLangkah, true);
  maju(300);
  act(() => app.papan().onAnimasiSelesai(app.papan().fen));
  assert.equal(app.papan().orientasi, "b", "WAAPI selesai langsung menerapkan flip tanpa menunggu fallback");
});

test("navigasi saat luncuran menunggu menerapkan orientasi giliran lalu flip manual tetap toggle", async (t) => {
  const maju = waktuPalsu(t);
  const app = await mountMain(t);
  app.mulai();
  langkah(app, "e2", "e4");
  maju(300);
  act(() => app.papan().onAnimasiSelesai(app.papan().fen));
  assert.equal(app.papan().orientasi, "b");
  langkah(app, "e7", "e5");
  assert.equal(app.papan().orientasi, "b");
  act(() => app.papan().game.goto(0));
  assert.equal(app.papan().orientasi, "w", "navigasi membatalkan luncuran dan menerapkan flip yang tertunda");
  act(() => app.papan().game.goto(2));
  act(() => app.notation().flip());
  assert.equal(app.papan().orientasi, "b");
});

test("callback animasi posisi lama tidak membalik papan posisi baru", async (t) => {
  const maju = waktuPalsu(t);
  const app = await mountMain(t);
  app.mulai();
  langkah(app, "e2", "e4");
  const lama = app.papan().fen;
  act(() => app.papan().onAnimasiSelesai(lama));
  assert.equal(app.papan().orientasi, "b");
  langkah(app, "e7", "e5");
  act(() => app.papan().onAnimasiSelesai(lama));
  assert.equal(app.papan().orientasi, "b");
  maju(300);
  act(() => app.papan().onAnimasiSelesai(app.papan().fen));
  assert.equal(app.papan().orientasi, "w");
  maju(50);
  assert.equal(app.papan().orientasi, "w");
});

test("flip manual membatalkan flip tertunda dan animasi mati tidak menunda flip", async (t) => {
  const maju = waktuPalsu(t);
  const app = await mountMain(t);
  app.mulai();
  langkah(app, "e2", "e4");
  maju(100);
  act(() => app.notation().flip());
  assert.equal(app.papan().orientasi, "b");
  maju(300);
  assert.equal(app.papan().orientasi, "b");
  app.tutup();
  const mati = await mountMain(t, { config: { animateMoves: [false], animationSpeed: ["normal"], haptics: [false] } });
  mati.mulai();
  langkah(mati, "e2", "e4");
  assert.equal(mati.papan().orientasi, "b");
});

test("durasi papan Report/Main sama untuk preferensi dan tidak menambah delay saat mati", () => {
  assert.equal(durasiAnimasiPapan("fast"), 150);
  assert.equal(durasiAnimasiPapan("normal"), 300);
  assert.equal(durasiAnimasiPapan("slow"), 600);
  assert.equal(durasiAnimasiPapan("disabled"), 0);
  assert.equal(durasiAnimasiPapan(undefined), 300);
});

test("Main: nama pembukaan yang gagal dimuat dicatat dan label dikosongkan", async (t) => {
  const galat = new Error("openings unavailable");
  const tercatat = [];
  const consoleAsli = console.error;
  console.error = (...args) => { tercatat.push(args); };
  t.after(() => { console.error = consoleAsli; openingUji = async () => undefined; });
  openingUji = async () => { throw galat; };
  const app = await mountMain(t, {});
  await act(async () => { await new Promise((resolve) => setImmediate(resolve)); });
  assert.equal(app.notation().opening, "");
  assert.ok(tercatat.some((args) => String(args[0]).includes("[main-catur] nama pembukaan gagal") && args[1] === galat));
});

test("Main: tangkapan yang gagal diunduh dicatat", async (t) => {
  const tercatat = [];
  const consoleAsli = console.error;
  console.error = (...args) => { tercatat.push(args); };
  t.after(() => { console.error = consoleAsli; });
  const app = await mountMain(t, {});
  await act(async () => { await app.notation().screenshot(); });
  assert.ok(tercatat.some((args) => String(args[0]).includes("[main-catur] tangkapan papan gagal diunduh")));
});
