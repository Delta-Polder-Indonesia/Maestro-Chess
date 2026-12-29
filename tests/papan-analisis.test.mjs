import { NotifikasiUji } from "./bantuInteraksi.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import TestRenderer from "react-test-renderer";
import { Chess } from "chess.js";
import { posisiAwal, tambahLangkah, pgnPadaPosisi, riwayatDariPgn } from "../src/halaman/PapanAnalisis/posisi.js";
import { cocokkanPembukaan, sanGaris, pgnGaris } from "../src/halaman/PapanAnalisis/database/pembukaan.js";
import { sesiBaru, perbaruiTab, bacaSesiTab, simpanSesiTab } from "../src/modul/sesi/tabKerja.js";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const { act } = TestRenderer;
const Board = () => null;
const IkonJeda = () => null;
const PieceSVG = () => null;
const IkonPlay = () => null;
const IkonMemuat = () => null;
const PilihRingkas = buatPemuatJsx()("src/components/ui/pilihRingkas.jsx").default;
let databaseAktif = false;
let databaseLokalKeadaan = { status: "kosong" };
let databaseLichessMasukan = null;
let databaseLichessKeadaan = { status: "kosong", galat: "", data: null, daftar: [] };
let pembukaanAktif = false;
let pembukaanKeadaan = { status: "siap", galat: "", terbaik: { eco: "B20", nama: "Sicilian Defense", moves: "e2e4 c7c5", san: "1.e4 c5", games: 2055, putih: 0.51, seri: 0.05, hitam: 0.44, rating: 1650 }, lanjutan: [
  { eco: "B20", nama: "Sicilian Defense", moves: "e2e4 c7c5", san: "1.e4 c5", games: 2055, putih: 0.51, seri: 0.05, hitam: 0.44, rating: 1650 },
  { eco: "C20", nama: "King's Pawn Game", moves: "e2e4 e7e5", san: "1.e4 e5", games: 1500, putih: 0.55, seri: 0.06, hitam: 0.39, rating: 1500 },
], totalGaris: 2 };
const simpananPengaturan = { current: null };
const pengaturanKosong = () => {};
const ConfigContext = React.createContext({
  boardSounds: [false],
  showArrows: [true, pengaturanKosong],
  showEvaluationBar: [true, pengaturanKosong],
  showEngineLine: [true, pengaturanKosong],
  tujuanBidak: [true, pengaturanKosong],
});
const DAFTAR_PALSU = [
  { id: "stockfish-16", label: "Stockfish 16", url: "palsu:stockfish-16", elo: "3.500" },
  { id: "stockfish-16.1-lite", label: "Stockfish 16.1 Lite", url: "palsu:stockfish-16.1-lite", elo: "3.500" },
  { id: "stockfish-17-lite", label: "Stockfish 17.1 Lite", url: "palsu:stockfish-17-lite", elo: "3.515" },
  { id: "stockfish-18-lite", label: "Stockfish 18 Lite", url: "palsu:stockfish-18-lite", elo: "3.530", saran: true },
  { id: "stockfish-18.0.8-lite", label: "Stockfish 18 Lite (JS 18.0.8)", url: "palsu:stockfish-18.0.8-lite", elo: "3.530" },
  { id: "stockfish-19-lite", label: "Stockfish 19 Lite", url: "palsu:stockfish-19-lite", elo: "3.550" },
];
// Worker kedua penilaian semua-langkah (PeshkaChess evalNext): di Node tidak
// ada Worker browser, jadi engine palsu bercabang dari FEN anak.
const MASUKAN_ANAK = new Map(
  new Chess().moves({ verbose: true }).map((m) => {
    const c = new Chess();
    c.move({ from: m.from, to: m.to, promotion: m.promotion });
    return [c.fen(), m.from + m.to + (m.promotion ?? "")];
  }),
);
class MesinPalsu {
  constructor() {}
  async mulai() { return true; }
  async cari({ fen }) {
    const uci = MASUKAN_ANAK.get(String(fen));
    if (uci === "e2e4") return { uci: "e7e5", info: { kedalaman: 8, cp: -40, mate: null, pv: ["e7e5", "g1f3"] }, daftarPv: null };
    if (uci === "d2d4") return { uci: "d7d5", info: { kedalaman: 8, cp: 10, mate: null, pv: ["d7d5", "g1f3"] }, daftarPv: null };
    return { uci: "a7a6", info: { kedalaman: 8, cp: 50, mate: null, pv: ["a7a6"] }, daftarPv: null };
  }
  setop() {}
  tamat() {}
}
const ikonNavigasi = {
  IkonAwalPartai: buatPemuatJsx()("src/components/svg/navigasi/IkonAwalPartai.jsx").default,
  IkonLangkahMundur: buatPemuatJsx()("src/components/svg/navigasi/IkonLangkahMundur.jsx").default,
  IkonLangkahMaju: buatPemuatJsx()("src/components/svg/navigasi/IkonLangkahMaju.jsx").default,
  IkonAkhirPartai: buatPemuatJsx()("src/components/svg/navigasi/IkonAkhirPartai.jsx").default,
};
const muat = buatPemuatJsx({
  "src/halaman/PapanAnalisis/logika/useNamaPembukaan.js": { default: () => "" },
  "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children },
  "src/modul/analisis/mesin.js": {
    EngineCatur: MesinPalsu,
    ENGINE_BAKU: "stockfish-18-lite",
    DAFTAR_ENGINE: DAFTAR_PALSU,
    cariEngine: (id) => DAFTAR_PALSU.find((e) => e.id === id) ?? DAFTAR_PALSU[3],
  },
  "src/halaman/TekaTeki/papan/papanTekaTeki.jsx": { default: Board },
  "src/components/svg/index.js": { RatingSVG: ({ rating }) => React.createElement("svg", { "data-rating-icon": rating }), ...ikonNavigasi, IkonJeda, IkonResetPapan: () => null, IkonMagnifierChecker: () => null, IkonKlasifikasiLangkah: buatPemuatJsx()("src/components/svg/ikon/IkonKlasifikasiLangkah.jsx").default, IkonBalikPapan: () => null, IkonHandPawn: () => null, IkonClipboard: buatPemuatJsx()("src/components/svg/ikon/IkonClipboard.jsx").default, IkonDocumentBookPawn: () => null, PieceSVG },
  "src/components/ui/index.js": { PilihRingkas, PanelLayar: ({ children }) => React.createElement("section", null, children) },
  "src/components/ui/Notifikasi.jsx": { default: NotifikasiUji },
  "src/lib/i18n.jsx": { useI18n: () => ({ t: (key) => key }) },
  "src/modul/sesi/preferensi.js": {
    ConfigContext,
    boardThemes: [{ white: "white", black: "black", highlight: "yellow" }],
    tulis: (kunci, nilai) => simpananPengaturan.current?.push([kunci, String(nilai)]),
  },
  "src/lib/suara.js": { mainkanSuaraLangkah: () => {} },
  "src/halaman/PapanAnalisis/database/useDatabaseLokal.js": { useDatabaseLokal: ({ aktif }) => { databaseAktif = aktif; return databaseLokalKeadaan; } },
  "src/halaman/PapanAnalisis/database/useDatabaseLichess.js": { useDatabaseLichess: (masukan) => { databaseLichessMasukan = masukan; return databaseLichessKeadaan; }, KECEPATAN_LICHESS: ["", "bullet", "blitz", "rapid", "classical", "correspondence"], RATING_LICHESS: ["", "1600", "1800", "2000", "2200", "2500"] },
  "src/halaman/PapanAnalisis/database/useDatabasePembukaan.js": { useDatabasePembukaan: ({ aktif }) => { pembukaanAktif = aktif; return pembukaanKeadaan; } },
}, { "react-dom": { createPortal: (node) => node }, "recharts": {
  Area: () => null, AreaChart: ({ children }) => React.createElement("div", null, children),
  ResponsiveContainer: ({ children }) => React.createElement("div", null, children), XAxis: () => null, YAxis: () => null,
}, "lucide-react": Object.fromEntries(["ArrowDownUp", "Camera", "ChevronDown", "ChevronLeft", "ChevronRight", "ChevronsLeft", "ChevronsRight", "Copy", "Database", "ExternalLink", "Eye", "FileText", "GripVertical", "Info", "List", "Pin", "Play", "RefreshCw", "RotateCcw", "Save", "Search", "Settings", "Share2", "SquarePen", "Target", "Terminal", "X"].map((key) => [key, key === "Play" ? IkonPlay : key === "RefreshCw" ? IkonMemuat : () => null])) });
const PapanAnalisis = muat("src/halaman/PapanAnalisis/PapanAnalisis.jsx").default;
const { susunBaris, panahPv, kualitasBaris, nilaiCpBaris, panahBalasan } = muat("src/halaman/PapanAnalisis/logika/analisaPapan.js");

test("baris analisa menyiapkan evaluasi mentah untuk bilah evaluasi bersama", () => {
  const putih = susunBaris(new Chess().fen(), [{ peringkat: 1, cp: 34, pv: ["e2e4", "e7e5"] }]);
  assert.deepEqual(putih[0].evaluasi, ["cp", "34"]);
  assert.equal(putih[0].skor, "+0.34");
  const hitam = susunBaris("rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1", [
    { peringkat: 1, mate: -3, pv: ["c7c5"] },
  ]);
  assert.deepEqual(hitam[0].evaluasi, ["mate", "-3"]);
  assert.equal(hitam[0].skor, "M3");
  const fallback = susunBaris(new Chess().fen(), null, { cp: 12, mate: null, pv: ["d2d4"] });
  assert.deepEqual(fallback[0].evaluasi, ["cp", "12"]);
  assert.equal(susunBaris(new Chess().fen(), null, { cp: null, mate: null, pv: ["d2d4"] })[0].evaluasi, null);
  assert.equal(susunBaris(new Chess().fen(), null, { cp: 900, adaBatas: true, pv: ["d2d4"] })[0].evaluasi, null);
  assert.deepEqual(susunBaris(new Chess().fen(), null, { cp: 0, pv: ["d2d4"] })[0].evaluasi, ["cp", "0"]);
});

test("susunBaris menyiapkan langkah SAN, balasan lawan dan kedalaman (kolom tabel engine)", () => {
  const putih = susunBaris(new Chess().fen(), [{ peringkat: 1, cp: 34, pv: ["e2e4", "e7e5", "g1f3"] }], { kedalaman: 14 });
  assert.equal(putih[0].langkah, "e4");
  assert.equal(putih[0].balasan, "e5");
  assert.equal(putih[0].kedalaman, 14);
  const hitam = susunBaris("rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1", [
    { peringkat: 1, cp: 20, pv: ["c7c5"] },
  ]);
  assert.equal(hitam[0].langkah, "c5");
  assert.equal(hitam[0].balasan, "");
  assert.equal(hitam[0].kedalaman, 0);
});

test("kualitasBaris mengikuti ambang PeshkaChess (1 dan 3 pion)", () => {
  assert.equal(kualitasBaris(nilaiCpBaris({ cp: 250 }), nilaiCpBaris({ cp: 250 })), "ok");
  assert.equal(kualitasBaris(nilaiCpBaris({ cp: 150 }), nilaiCpBaris({ cp: 250 })), "ok");
  assert.equal(kualitasBaris(nilaiCpBaris({ cp: -50 }), nilaiCpBaris({ cp: 250 })), "mi");
  assert.equal(kualitasBaris(nilaiCpBaris({ cp: -80 }), nilaiCpBaris({ cp: 250 })), "bl");
  assert.equal(nilaiCpBaris({ mate: 3 }) > nilaiCpBaris({ mate: 6 }), true);
  assert.equal(nilaiCpBaris({ mate: 1 }) > nilaiCpBaris({ mate: -1 }), true);
  assert.equal(kualitasBaris(nilaiCpBaris({ mate: -2 }), nilaiCpBaris({ mate: 1 })), "bl");
});

test("panahBalasan mengambil PV[1] (balasan lawan) atau null bila tidak ada", () => {
  assert.deepEqual(panahBalasan({ pv: ["e2e4", "e7e5", "g1f3"] }), { from: "e7", to: "e5" });
  assert.deepEqual(panahBalasan({ pv: ["e7e8q", "a1h8"] }), { from: "a1", to: "h8" });
  assert.equal(panahBalasan({ pv: ["e2e4"] }), null);
  assert.equal(panahBalasan({}), null);
  assert.equal(panahBalasan(null), null);
});

test("panah jalur engine: satu langkah terbaik atau rantai bidak yang sama (Consecutive Arrows)", () => {
  const pv = ["e2e4", "e7e5", "g1f3", "b8c6", "f1c4"];
  assert.deepEqual(panahPv(pv), [{ from: "e2", to: "e4" }]);
  // Hanya ply genap (0, 2, 4) dan hanya bila bidak yang sama bergerak lagi.
  assert.deepEqual(panahPv(["g1f3", "e7e5", "f3g5", "d7d5", "g5e4"], true), [
    { from: "g1", to: "f3" },
    { from: "f3", to: "g5" },
    { from: "g5", to: "e4" },
  ]);
  assert.deepEqual(panahPv(pv, true), [{ from: "e2", to: "e4" }]);
  assert.deepEqual(panahPv(["d1h5", "d7d6", "h5f7"], true), [
    { from: "d1", to: "h5" },
    { from: "h5", to: "f7" },
  ]);
  assert.deepEqual(panahPv([], true), []);
  assert.deepEqual(panahPv(["e2e4"], true), [{ from: "e2", to: "e4" }]);
});

test("posisi mengikuti chess.js, navigasi dan cabang tidak mengubah posisi awal", () => {
  const awal = posisiAwal();
  assert.equal(awal[0].fen, new Chess().fen());
  const pertama = tambahLangkah(awal, 0, { from: "e2", to: "e4" });
  const kedua = tambahLangkah(pertama.riwayat, 1, { from: "e7", to: "e5" });
  assert.equal(kedua.riwayat[2].san, "e5");
  assert.match(pgnPadaPosisi(kedua.riwayat, 2), /1\. e4 e5/);
  assert.doesNotMatch(pgnPadaPosisi(kedua.riwayat, 1), /e5/);
  assert.equal(tambahLangkah(kedua.riwayat, 1, { from: "e7", to: "e4" }), null);
  const cabang = tambahLangkah(kedua.riwayat, 1, { from: "c7", to: "c5" });
  assert.deepEqual(cabang.riwayat.map((p) => p.san), [null, "e4", "c5"]);
  assert.equal(kedua.riwayat[2].san, "e5");
});

test("fitur dikenali tab kerja dan dapat dipulihkan sebagai tujuan tab", () => {
  const sesi = sesiBaru();
  const ubah = perbaruiTab(sesi, sesi.aktifId, { tampilan: "papan-analisis" });
  let nilai;
  const storage = { setItem: (_k, v) => { nilai = v; }, getItem: () => nilai };
  assert.equal(simpanSesiTab(storage, ubah), true);
  assert.equal(bacaSesiTab(storage).daftar[0].tampilan, "papan-analisis");
});

test("bilah evaluasi memakai komponen Evaluation milik Report Analisa", async (t) => {
  const asli = globalThis.document;
  globalThis.document = { addEventListener() {}, removeEventListener() {} };
  t.after(() => { if (asli === undefined) delete globalThis.document; else globalThis.document = asli; });
  const { KonteksMesin } = muat("src/modul/sesi/mesin.js");
  const mesin = {
    status: "siap",
    idEngine: "stockfish",
    opsi: { threads: 1, hash: 16 },
    ambilMesin: () => ({
      engine: {
        setop() {},
        cari: async () => ({
          info: { kedalaman: 16, cp: 34, mate: null, pv: ["e2e4"] },
          daftarPv: [{ peringkat: 1, cp: 34, mate: null, pv: ["e2e4", "e7e5"] }],
        }),
      },
    }),
  };
  let view;
  act(() => {
    view = TestRenderer.create(
      React.createElement(KonteksMesin.Provider, { value: mesin }, React.createElement(PapanAnalisis, { aktif: true })),
    );
  });
  act(() => view.root.findAllByType("button").find((n) => n.props["data-status"]).props.onClick());
  await act(async () => { await new Promise((selesai) => setTimeout(selesai, 700)); });
  const kelas = (node) => (typeof node.props.className === "string" ? node.props.className : "");
  const bar = () => view.root.findAll((n) => kelas(n).includes("bg-evaluationBarBlack"))[0];
  assert.equal(view.root.findAll((n) => kelas(n).includes("bg-evaluationBarBlack")).length, 1);
  assert.equal(view.root.findAll((n) => kelas(n).includes("bg-evaluationBarWhite")).length, 1);
  assert.ok(view.root.findAll((n) => Array.isArray(n.children) && n.children.includes("0.4")).length >= 1);
  const awal = bar();
  assert.equal(bar().children[0].props.style.transform, "scaleY(0.545)");
  act(() => view.root.findByType(Board).props.onLangkah({ from: "e2", to: "e4" }));
  assert.strictEqual(bar(), awal);
  assert.equal(bar().children[0].props.style.transform, "scaleY(0.545)");
  await act(async () => { await new Promise((selesai) => setTimeout(selesai, 700)); });
  assert.strictEqual(bar(), awal);
  assert.equal(bar().children[0].props.style.transform, "scaleY(0.55625)");
  act(() => view.unmount());
});

test("bilah evaluasi tidak kedip atau remount saat ply berganti dan hasil lama datang", async (t) => {
  const asli = globalThis.document;
  globalThis.document = { addEventListener() {}, removeEventListener() {} };
  const { KonteksMesin } = muat("src/modul/sesi/mesin.js");
  const permintaan = [];
  const engine = { setop() {}, cari: (opsi) => new Promise((resolve) => permintaan.push({ ...opsi, resolve })) };
  const mesin = { status: "siap", idEngine: "stockfish-18-lite", opsi: { multiPv: 1 }, ambilMesin: () => ({ engine }) };
  const config = { boardSounds: [false], tujuanBidak: [false], showMoveBadge: [false] };
  let view;
  act(() => { view = TestRenderer.create(React.createElement(ConfigContext.Provider, { value: config }, React.createElement(KonteksMesin.Provider, { value: mesin }, React.createElement(PapanAnalisis, { aktif: true, pgnAwal: "1. e4 e5 *" })))); });
  t.after(() => { act(() => view.unmount()); if (asli === undefined) delete globalThis.document; else globalThis.document = asli; });
  const tunggu = () => act(async () => { await new Promise((r) => setTimeout(r, 190)); });
  const navigasi = (nama) => act(() => view.root.findByProps({ "aria-label": `analisa.papanAnalisis.${nama}` }).props.onClick());
  const bar = () => view.root.findAll((n) => typeof n.props.className === "string" && n.props.className.includes("bg-evaluationBarBlack"))[0];
  const transform = () => bar()?.children[0].props.style.transform;
  const label = () => bar()?.children[1].children[0].children[0];
  const info = (cp, pv) => ({ kedalaman: 8, cp, mate: null, pv });
  act(() => view.root.findAllByType("button").find((n) => n.props["data-status"]).props.onClick());
  await tunggu();
  assert.equal(permintaan.length, 1);
  await act(async () => permintaan[0].resolve({ info: info(200, ["e2e4"]) }));
  const awal = bar();
  assert.ok(awal);
  assert.equal(transform(), "scaleY(0.725)");
  assert.equal(label(), "2.0");

  navigasi("sesudah"); // Putih → Hitam; nilai lama harus tetap memakai perspektif Putih.
  assert.strictEqual(bar(), awal);
  assert.equal(transform(), "scaleY(0.725)");
  await tunggu();
  assert.equal(permintaan.length, 2);
  act(() => permintaan[1].padaInfo(info(100, ["e7e5"])));
  assert.equal(transform(), "scaleY(0.3875)"); // +100 untuk Hitam = −100 untuk Putih
  assert.equal(label(), "1.0");

  navigasi("sesudah"); // Hitam → Putih; pencarian Black masih berjalan.
  assert.strictEqual(bar(), awal);
  assert.equal(transform(), "scaleY(0.3875)");
  await tunggu();
  assert.equal(permintaan.length, 3);
  act(() => permintaan[1].padaInfo(info(-900, ["e7e5"])));
  await act(async () => permintaan[1].resolve({ info: info(-900, ["e7e5"]) }));
  assert.equal(transform(), "scaleY(0.3875)");
  assert.equal(label(), "1.0");
  act(() => permintaan[2].padaInfo(info(null, ["g1f3"])));
  await act(async () => permintaan[2].resolve({ info: info(null, ["g1f3"]) }));
  assert.strictEqual(bar(), awal);
  assert.equal(transform(), "scaleY(0.3875)");
  assert.equal(label(), "1.0");
  assert.equal(bar().children[0].props.style.transition, "transform 0.4s");

  navigasi("sebelum");
  await tunggu();
  act(() => permintaan[3].padaInfo(info(0, ["e7e5"])));
  assert.equal(transform(), "scaleY(0.5)"); // 0 nyata, bukan skor hilang.
  assert.equal(label(), "0.0");
  await act(async () => permintaan[3].resolve({ info: info(0, ["e7e5"]) }));
});

test("hover baris tabel engine melapor panah balasan ke papan (gaya PeshkaChess)", async (t) => {
  const asli = globalThis.document;
  globalThis.document = { addEventListener() {}, removeEventListener() {} };
  t.after(() => { if (asli === undefined) delete globalThis.document; else globalThis.document = asli; });
  const { KonteksMesin } = muat("src/modul/sesi/mesin.js");
  const mesin = {
    status: "siap",
    idEngine: "stockfish",
    opsi: { threads: 1, hash: 16 },
    ambilMesin: () => ({
      engine: {
        setop() {},
        cari: async () => ({
          info: { kedalaman: 16, cp: 34, mate: null, pv: ["e2e4"] },
          daftarPv: [
            { peringkat: 1, cp: 34, mate: null, pv: ["e2e4", "e7e5", "g1f3"] },
            { peringkat: 2, cp: 10, mate: null, pv: ["d2d4", "d7d5"] },
          ],
        }),
      },
    }),
  };
  let view;
  act(() => {
    view = TestRenderer.create(
      React.createElement(KonteksMesin.Provider, { value: mesin }, React.createElement(PapanAnalisis, { aktif: true })),
    );
  });
  act(() => view.root.findAllByType("button").find((n) => n.props["data-status"]).props.onClick());
  await act(async () => { await new Promise((selesai) => setTimeout(selesai, 400)); });
  const baris = () => view.root.findByType(Board).props.panahBalasan;
  assert.deepEqual(baris(), []);
  // Tabel semua-langkah ala PeshkaChess: 20 baris (vs MultiPV 2 baris lama),
  // terurut terbaik dulu (cp 40 = e4, cp −10 = d4, sisanya −50).
  const barisTabel = view.root.findAllByType("tr").filter((node) => typeof node.props.onMouseEnter === "function");
  assert.equal(barisTabel.length, 20);
  const tabelEngine = view.root.findByProps({ "data-uji": "baris-analisis" }).findByType("table");
  assert.match(tabelEngine.props.className, /text-center/);
  for (const header of tabelEngine.findAllByType("th").filter((node) => !node.props["aria-hidden"])) {
    assert.match(header.props.className, /text-center/);
    assert.doesNotMatch(header.props.className, /text-left|text-right/);
  }
  for (const sel of barisTabel[0].findAllByType("td")) {
    assert.doesNotMatch(sel.props.className ?? "", /text-left|text-right|pr-2/);
  }
  const teksNode = (node) => typeof node === "string" ? node : node.children.map(teksNode).join("");
  const sanBaris = (node) => teksNode(node.findAllByType("button")[0]);
  const ikonBaris = barisTabel[0].findAllByType(PieceSVG);
  assert.equal(ikonBaris.length, 2);
  assert.equal(ikonBaris[0].props.piece, "p");
  assert.equal(ikonBaris[0].props.color, "w");
  assert.equal(ikonBaris[1].props.piece, "p");
  assert.equal(ikonBaris[1].props.color, "b");
  assert.equal(sanBaris(barisTabel[0]), "e4");
  assert.equal(sanBaris(barisTabel[1]), "d4");
  act(() => barisTabel[0].props.onMouseEnter());
  assert.deepEqual(baris(), [{ from: "e7", to: "e5" }]);
  act(() => barisTabel[1].props.onMouseEnter());
  assert.deepEqual(baris(), [{ from: "d7", to: "d5" }]);
  act(() => barisTabel[1].props.onMouseLeave());
  assert.deepEqual(baris(), []);
  act(() => view.unmount());
});

test("mode PeshkaChess (bawaan) membuka fitur paritas; mematikan kembali ke MultiPV", async (t) => {
  const asli = globalThis.document;
  globalThis.document = { addEventListener() {}, removeEventListener() {} };
  t.after(() => { if (asli === undefined) delete globalThis.document; else globalThis.document = asli; });
  const { KonteksMesin } = muat("src/modul/sesi/mesin.js");
  const mesin = {
    status: "siap",
    idEngine: "stockfish-18-lite",
    opsi: { threads: 1, hash: 16, multiPv: 3 },
    ambilMesin: () => ({
      engine: {
        setop() {},
        cari: async () => ({
          info: { kedalaman: 16, cp: 34, mate: null, pv: ["e2e4"] },
          daftarPv: [
            { peringkat: 1, cp: 34, mate: null, pv: ["e2e4", "e7e5"] },
            { peringkat: 2, cp: 10, mate: null, pv: ["d2d4", "d7d5"] },
          ],
        }),
      },
    }),
  };
  function Aplikasi() {
    const [showEvaluationBar, setShowEvaluationBar] = React.useState(true);
    const [showEngineLine, setShowEngineLine] = React.useState(true);
    const [showArrows, setShowArrows] = React.useState(true);
    const [tujuanBidak, setTujuanBidak] = React.useState(true);
    const config = {
      boardSounds: [false, pengaturanKosong],
      showEvaluationBar: [showEvaluationBar, setShowEvaluationBar],
      showEngineLine: [showEngineLine, setShowEngineLine],
      showArrows: [showArrows, setShowArrows],
      tujuanBidak: [tujuanBidak, setTujuanBidak],
    };
    return React.createElement(ConfigContext.Provider, { value: config },
      React.createElement(KonteksMesin.Provider, { value: mesin }, React.createElement(PapanAnalisis, { aktif: true })),
    );
  }
  let view;
  act(() => { view = TestRenderer.create(React.createElement(Aplikasi)); });
  act(() => view.root.findAllByType("button").find((n) => n.props["data-status"]).props.onClick());
  await act(async () => { await new Promise((selesai) => setTimeout(selesai, 700)); });
  const jumlahBarisTabel = () => view.root.findAllByType("tr").filter((node) => typeof node.props.onMouseEnter === "function").length;
  const bilahEvaluasi = () => view.root.findAll((node) => typeof node.props.className === "string" && node.props.className.includes("bg-evaluationBarBlack"));
  // Bawaan: bilah evaluasi, Move Feedback, dan semua langkah legal tetap aktif.
  assert.equal(bilahEvaluasi().length, 1);
  assert.equal(jumlahBarisTabel(), 20);
  assert.notEqual(view.root.findByType(Board).props.chips, null);
  // Sub "setting" (strip) berisi Baris/Utas/Hash; toggle Move Feedback dipindah ke Pengaturan → tab Langkah.
  const bukaPengaturan = view.root.findAllByType("button").find((n) => n.props["aria-label"] === "analisa.papanAnalisis.pengaturanEngine");
  act(() => bukaPengaturan.props.onClick());
  const tekanStrip = (kunci) => view.root.findAllByType("button").find((n) => n.children.includes(`analisa.papanAnalisis.${kunci}`));
  assert.equal(tekanStrip("setting").props["aria-pressed"], true);
  assert.equal(tekanStrip("engine").props["aria-pressed"], false);
  assert.equal(view.root.findAllByType("input").some((n) => n.props["aria-label"]?.startsWith("analisa.papanAnalisis.tujuanBidak")), false);
  const tombolEvaluasi = () => view.root.findByProps({ role: "group", "aria-label": "analisa.pengaturan.bilahEvaluasi" }).findAllByType("button");
  act(() => tombolEvaluasi()[0].props.onClick());
  assert.equal(bilahEvaluasi().length, 0);
  act(() => tombolEvaluasi()[1].props.onClick());
  assert.equal(bilahEvaluasi().length, 1);
  act(() => tekanStrip("engine").props.onClick());
  assert.equal(jumlahBarisTabel(), 20);
  act(() => view.unmount());
  // Move Feedback mati (Pengaturan → Langkah): tabel kembali MultiPV (2 baris), chip hilang.
  view = TestRenderer.create(
    React.createElement(ConfigContext.Provider, { value: { boardSounds: [false], tujuanBidak: [false, () => {}] } },
      React.createElement(KonteksMesin.Provider, { value: mesin }, React.createElement(PapanAnalisis, { aktif: true }))),
  );
  act(() => view.root.findAllByType("button").find((n) => n.props["data-status"]).props.onClick());
  await act(async () => { await new Promise((selesai) => setTimeout(selesai, 700)); });
  assert.equal(jumlahBarisTabel(), 2);
  assert.equal(view.root.findByType(Board).props.chips, null);
  act(() => view.unmount());
});

test("panel dan papan menggunakan posisi sama, navigasi langkah dan tab tersedia", (t) => {
  const asli = globalThis.document;
  globalThis.document = { addEventListener() {}, removeEventListener() {} };
  t.after(() => { if (asli === undefined) delete globalThis.document; else globalThis.document = asli; });
  let view;
  act(() => { view = TestRenderer.create(React.createElement(PapanAnalisis, { aktif: false })); });
  const papan = () => view.root.findByType(Board);
  act(() => papan().props.onLangkah({ from: "e2", to: "e4" }));
  assert.equal(new Chess(papan().props.fen).get("e4").type, "p");
  assert.ok(view.root.findByProps({ children: "e4" }));
  act(() => view.root.findByProps({ "aria-label": "analisa.papanAnalisis.awal" }).props.onClick());
  assert.equal(papan().props.fen, new Chess().fen());
  act(() => view.root.findByProps({ "aria-label": "analisa.papanAnalisis.akhir" }).props.onClick());
  assert.equal(new Chess(papan().props.fen).get("e4").type, "p");
  act(() => view.root.findAllByProps({ role: "tab" }).find((node) => node.findAllByType("span").some((span) => span.children.includes("analisa.papanAnalisis.info"))).props.onClick());
  assert.equal(view.root.findByProps({ "aria-label": "FEN" }).props.value, papan().props.fen);
  assert.match(view.root.findByProps({ "aria-label": "PGN" }).props.value, /e4/);
  for (const tab of ["database", "anotasi", "analisis"]) {
    act(() => view.root.findAllByProps({ role: "tab" }).find((node) => node.findAllByType("span").some((span) => span.children.includes(`analisa.papanAnalisis.${tab}`))).props.onClick());
    assert.equal(view.root.findAllByProps({ role: "tab" }).find((node) => node.findAllByType("span").some((span) => span.children.includes(`analisa.papanAnalisis.${tab}`))).props["aria-selected"], true);
  }
  act(() => view.unmount());
});

test("PGN anotasi non-SAN tetap dapat dibaca dan filter mempertahankan komentar serta header", async () => {
  const { ubahLangkah, saringPgn } = await import("../src/halaman/PapanAnalisis/posisi.js");
  const { NAG_UTAMA, NAG_TAMBAHAN, NAG_LANJUTAN } = await import("../src/halaman/PapanAnalisis/logika/anotasi.js");
  const awal = tambahLangkah(posisiAwal(), 0, { from: "e2", to: "e4" }).riwayat;
  for (const nag of [...NAG_UTAMA.map(([v]) => v), ...NAG_TAMBAHAN, ...NAG_LANJUTAN]) {
    const pgn = pgnPadaPosisi(ubahLangkah(awal, 1, { nag, komentar: "Serangan (kuat) !?" }), 1);
    const game = new Chess();
    game.loadPgn(pgn);
    assert.deepEqual(game.history(), ["e4"], nag);
    assert.match(game.getComments()[0].comment, /Serangan \(kuat\) !\?/);
    if (!NAG_UTAMA.some(([v]) => v === nag)) assert.ok(game.getComments()[0].comment.includes(nag));
    const tanpaGlif = saringPgn(pgn, { glif: false });
    assert.match(tanpaGlif, /Serangan \(kuat\) !\?/);
    assert.doesNotMatch(tanpaGlif, /\[%maestro_nag/);
    new Chess().loadPgn(tanpaGlif);
  }
  const pgn = '[Event "Laga (uji)"]\n[White "A"]\n\n1. e4 {Serangan (kuat) !?} (1. d4 (1. c4) d5) e5 *';
  const bersih = saringPgn(pgn, { variasi: false, glif: false });
  assert.match(bersih, /\[White "A"\]\n\n/);
  assert.match(bersih, /\{Serangan \(kuat\) !\?\}/);
  assert.doesNotMatch(bersih, /d4|c4|d5/);
  const game = new Chess();
  game.loadPgn(bersih);
  assert.deepEqual(game.history(), ["e4", "e5"]);
});

test("tab Info menyalin PGN sesuai filter yang ditampilkan", async (t) => {
  const dokumen = globalThis.document;
  const navigatorAsli = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  globalThis.document = { addEventListener() {}, removeEventListener() {} };
  let salinan;
  Object.defineProperty(globalThis, "navigator", { configurable: true, value: { clipboard: { writeText: async (teks) => { salinan = teks; } } } });
  t.after(() => {
    if (dokumen === undefined) delete globalThis.document; else globalThis.document = dokumen;
    if (navigatorAsli) Object.defineProperty(globalThis, "navigator", navigatorAsli); else delete globalThis.navigator;
  });
  let view;
  act(() => { view = TestRenderer.create(React.createElement(PapanAnalisis, { aktif: false })); });
  act(() => view.root.findByType(Board).props.onLangkah({ from: "e2", to: "e4" }));
  const tab = (nama) => view.root.findAllByProps({ role: "tab" }).find((node) => node.findAllByType("span").some((span) => span.children.includes(`analisa.papanAnalisis.${nama}`)));
  act(() => tab("anotasi").props.onClick());
  act(() => view.root.findByProps({ "data-uji": "komentar-langkah" }).props.onChange({ target: { value: "rahasia" } }));
  act(() => tab("info").props.onClick());
  const labelKomentar = view.root.findAllByType("label").find((node) => node.findAllByType("span").some((span) => span.children.includes("analisa.papanAnalisis.komentar")));
  act(() => labelKomentar.findByType("input").props.onChange({ target: { checked: false } }));
  const pratinjau = view.root.findByProps({ "aria-label": "PGN" }).props.value;
  await act(async () => { await view.root.findByType(muat("src/halaman/PapanAnalisis/komponen/info/PanelInfo.jsx").default).findByProps({ "aria-label": "analisa.papanAnalisis.salinPgn" }).props.onClick(); });
  assert.equal(salinan, pratinjau);
  assert.doesNotMatch(salinan, /rahasia/);
  act(() => view.unmount());
});

test("engine live hanya berjalan pada tab aktif dan berhenti saat tab tersembunyi", async (t) => {
  const dokumen = globalThis.document;
  globalThis.document = { addEventListener() {}, removeEventListener() {} };
  t.after(() => { if (dokumen === undefined) delete globalThis.document; else globalThis.document = dokumen; });
  const { KonteksMesin } = muat("src/modul/sesi/mesin.js");
  let mulai = 0; let stop = 0;
  const engine = { cari: () => { mulai++; return new Promise(() => {}); }, setop: () => { stop++; } };
  const mesin = { status: "siap", idEngine: "stockfish", opsi: {}, ambilMesin: () => ({ engine }) };
  const pohon = (aktif) => React.createElement(KonteksMesin.Provider, { value: mesin }, React.createElement(PapanAnalisis, { aktif }));
  let view;
  act(() => { view = TestRenderer.create(pohon(false)); });
  act(() => view.root.findAllByType("button").find((n) => n.props["data-status"]).props.onClick());
  await act(async () => { await new Promise(r => setTimeout(r, 200)); });
  assert.equal(mulai, 0);
  act(() => view.update(pohon(true)));
  await act(async () => { await new Promise(r => setTimeout(r, 200)); });
  assert.equal(mulai, 1);
  act(() => view.update(pohon(false)));
  assert.equal(stop, 1);
  await act(async () => { await new Promise(r => setTimeout(r, 200)); });
  assert.equal(mulai, 1);
  act(() => view.update(pohon(true)));
  await act(async () => { await new Promise(r => setTimeout(r, 200)); });
  assert.equal(mulai, 2);
  act(() => view.unmount());
  assert.equal(stop, 2);
});

test("laporan membatalkan pencarian saat tab tidak aktif dan tidak mengulang pembatalan", async () => {
  const { useLaporanPapan } = muat("src/halaman/PapanAnalisis/logika/laporan.js");
  const riwayat = tambahLangkah(posisiAwal(), 0, { from: "e2", to: "e4" }).riwayat;
  let stop = 0; let mulai = 0;
  let resolusi;
  const engine = { mulai: async () => {}, tamat: () => { stop++; }, cari: () => { mulai++; return new Promise(r => { resolusi = r; }); } };
  const mesin = { status: "siap", opsi: {} };
  let laporan;
  function Harness({ aktif }) { laporan = useLaporanPapan({ riwayat, mesin, aktif, buatEngine: () => engine }); return null; }
  let view;
  act(() => { view = TestRenderer.create(React.createElement(Harness, { aktif: true })); });
  await act(async () => { void laporan.jalankan(); await new Promise(r => setTimeout(r, 10)); });
  assert.equal(mulai, 1);
  const stopSebelum = stop;
  act(() => view.update(React.createElement(Harness, { aktif: false })));
  assert.equal(stop, stopSebelum + 1);
  await act(async () => { resolusi({ info: { cp: 20 } }); await Promise.resolve(); });
  assert.equal(mulai, 1);
  assert.equal(laporan.keadaan.status, "kosong");
  act(() => view.unmount());
  assert.equal(stop, stopSebelum + 1);
});

test("laporan yang sudah selesai tidak menghentikan pencarian lain saat tab ditutup", async () => {
  const { useLaporanPapan } = muat("src/halaman/PapanAnalisis/logika/laporan.js");
  const riwayat = tambahLangkah(posisiAwal(), 0, { from: "e2", to: "e4" }).riwayat;
  let stop = 0;
  const engine = { mulai: async () => {}, tamat: () => { stop++; }, cari: async () => ({ info: { cp: 20 } }) };
  const mesin = { status: "siap", opsi: {} };
  let laporan;
  function Harness({ aktif }) { laporan = useLaporanPapan({ riwayat, mesin, aktif, buatEngine: () => engine }); return null; }
  let view;
  act(() => { view = TestRenderer.create(React.createElement(Harness, { aktif: true })); });
  await act(async () => { await laporan.jalankan(); });
  assert.equal(laporan.keadaan.status, "selesai");
  const stopSebelum = stop;
  act(() => view.update(React.createElement(Harness, { aktif: false })));
  act(() => view.unmount());
  assert.equal(stop, stopSebelum);
});

test("ikon engine mengikuti status mati, memuat, dan menyala tanpa mengubah aksi", (t) => {
  const asli = globalThis.document;
  globalThis.document = { addEventListener() {}, removeEventListener() {} };
  t.after(() => { if (asli === undefined) delete globalThis.document; else globalThis.document = asli; });
  const { KonteksMesin } = muat("src/modul/sesi/mesin.js");
  let nyala = 0;
  let mati = 0;
  const mesin = { status: "mati", idEngine: "stockfish", opsi: {}, siapkan: () => { nyala++; }, matikan: () => { mati++; }, ambilMesin: () => null };
  const pohon = () => React.createElement(KonteksMesin.Provider, { value: { ...mesin } }, React.createElement(PapanAnalisis, { aktif: false }));
  let view;
  act(() => { view = TestRenderer.create(pohon()); });
  const tombol = () => view.root.findAllByType("button").find((node) => node.props["data-status"]);
  assert.equal(tombol().props["aria-pressed"], false);
  assert.ok(
    view.root.findAll((node) => node.children?.includes("analisa.papanAnalisis.engineBelumDiizinkan")).length > 0,
    "status opt-in awal dinyatakan eksplisit, bukan sekadar engine mati",
  );
  assert.equal(tombol().findAllByType(IkonPlay).length, 1);
  act(() => tombol().props.onClick());
  assert.equal(nyala, 1);
  mesin.status = "memuat";
  act(() => view.update(pohon()));
  assert.equal(tombol().props.disabled, true);
  assert.equal(tombol().findAllByType(IkonMemuat).length, 1);
  mesin.status = "siap";
  act(() => view.update(pohon()));
  assert.equal(tombol().props["aria-pressed"], true);
  assert.equal(tombol().findByType(IkonJeda).props.size, 24);
  assert.equal(tombol().findAllByType(IkonPlay).length, 0);
  act(() => tombol().props.onClick());
  assert.equal(mati, 0, "sakelar papan tidak mematikan worker bersama");
  assert.equal(tombol().props["aria-pressed"], false);
  act(() => view.unmount());
});

test("tombol engine mencoba ulang startup setelah worker aktif jatuh ke status gagal", (t) => {
  const asli = globalThis.document;
  globalThis.document = { addEventListener() {}, removeEventListener() {} };
  t.after(() => { if (asli === undefined) delete globalThis.document; else globalThis.document = asli; });
  const { KonteksMesin } = muat("src/modul/sesi/mesin.js");
  let mulai = 0;
  const mesin = {
    status: "mati", idEngine: "stockfish", opsi: {},
    siapkan: () => { mulai++; return Promise.resolve(); },
    matikan() {}, ambilMesin: () => null,
  };
  const pohon = (status) => React.createElement(KonteksMesin.Provider, { value: { ...mesin, status } }, React.createElement(PapanAnalisis, { aktif: true }));
  let view;
  act(() => { view = TestRenderer.create(pohon("mati")); });
  const tombol = () => view.root.findAllByType("button").find((n) => n.props["data-status"]);
  act(() => tombol().props.onClick());
  assert.equal(mulai, 1);
  act(() => view.update(pohon("gagal")));
  assert.equal(tombol().props["aria-pressed"], false);
  act(() => tombol().props.onClick());
  assert.equal(mulai, 2, "klik ulang mencoba startup, bukan sekadar mematikan izin papan");
  act(() => view.update(pohon("siap")));
  assert.equal(tombol().props["aria-pressed"], true);
  act(() => tombol().props.onClick());
  assert.equal(tombol().props["aria-pressed"], false);
  assert.equal(mulai, 2);
  act(() => view.unmount());
});

test("ruang evaluasi dan ukuran papan tetap ada saat engine mati maupun menyala", async (t) => {
  const asli = globalThis.document;
  globalThis.document = { addEventListener() {}, removeEventListener() {} };
  t.after(() => { if (asli === undefined) delete globalThis.document; else globalThis.document = asli; });
  const { KonteksMesin } = muat("src/modul/sesi/mesin.js");
  const engine = { setop() {}, cari: async () => ({ info: { cp: 34, kedalaman: 16, pv: ["e2e4"] }, daftarPv: [{ peringkat: 1, cp: 34, pv: ["e2e4"] }] }) };
  const mesin = { status: "mati", idEngine: "stockfish", opsi: {}, ambilMesin: () => ({ engine }) };
  const pohon = () => React.createElement(KonteksMesin.Provider, { value: { ...mesin } }, React.createElement(PapanAnalisis, { aktif: true }));
  let view;
  act(() => { view = TestRenderer.create(pohon()); });
  const ukuran = view.root.findByType(Board).props.ukuran;
  const cekRuang = () => assert.equal(view.root.findByProps({ "data-panel-sejajar": "true" }).findAll((n) => n.props.className === "w-9 shrink-0" && n.props["aria-hidden"] === "true").length, 1);
  cekRuang();
  mesin.status = "siap";
  act(() => view.update(pohon()));
  act(() => view.root.findAllByType("button").find((n) => n.props["data-status"]).props.onClick());
  await act(async () => { await new Promise((r) => setTimeout(r, 250)); });
  cekRuang();
  assert.equal(view.root.findByType(Board).props.ukuran, ukuran);
  assert.equal(view.root.findAll((n) => typeof n.props.className === "string" && n.props.className.includes("bg-evaluationBarBlack")).length, 1);
  mesin.status = "mati";
  act(() => view.update(pohon()));
  cekRuang();
  assert.equal(view.root.findByType(Board).props.ukuran, ukuran);
  assert.equal(view.root.findAll((n) => typeof n.props.className === "string" && n.props.className.includes("bg-evaluationBarBlack")).length, 0);
  act(() => view.unmount());
});

test("baris engine menampilkan statistik nyata dan membersihkannya ketika mesin mati", async (t) => {
  const asli = globalThis.document;
  globalThis.document = { addEventListener() {}, removeEventListener() {} };
  t.after(() => { if (asli === undefined) delete globalThis.document; else globalThis.document = asli; });
  const { KonteksMesin } = muat("src/modul/sesi/mesin.js");
  let kirimInfo; let selesai;
  const engine = { setop() {}, cari: ({ padaInfo, statistikInfo }) => { assert.equal(statistikInfo, true); kirimInfo = padaInfo; return new Promise((resolve) => { selesai = resolve; }); } };
  const mesin = { status: "mati", idEngine: "stockfish", opsi: {}, ambilMesin: () => ({ engine }) };
  const pohon = () => React.createElement(KonteksMesin.Provider, { value: { ...mesin } }, React.createElement(PapanAnalisis, { aktif: true }));
  let view;
  act(() => { view = TestRenderer.create(pohon()); });
  assert.equal(view.root.findAllByProps({ "aria-label": "Engine statistics" }).length, 0);
  mesin.status = "siap";
  act(() => view.update(pohon()));
  act(() => view.root.findAllByType("button").find((n) => n.props["data-status"]).props.onClick());
  await act(async () => { await new Promise((r) => setTimeout(r, 200)); });
  const info = { kedalaman: 12, cp: 34, mate: null, pv: ["e2e4"], waktuMs: 123, nodes: 12500, nps: 101626 };
  act(() => kirimInfo(info));
  const stats = view.root.findByProps({ "aria-label": "Engine statistics" });
  assert.deepEqual(stats.findAllByType("span").map((s) => s.children.join("")), ["EVAL", "+0.34", "DEPTH", "12", "NODES", "12.5k"]);
  assert.ok(view.root.findAllByType("span").some((node) => node.children.join("") === "101.6 kn/s"));
  assert.ok(view.root.findAllByType("span").some((node) => node.children.join("") === "123 ms"));
  await act(async () => { selesai({ info, daftarPv: null }); await Promise.resolve(); });
  assert.equal(view.root.findByProps({ "aria-label": "Engine statistics" }).findAllByType("span").length, 6);
  mesin.status = "mati";
  act(() => view.update(pohon()));
  assert.equal(view.root.findAllByProps({ "aria-label": "Engine statistics" }).length, 0);
  act(() => view.unmount());
});

test("grafik live hanya memuat posisi yang dianalisis dan WDL asli dinormalisasi sesuai giliran", () => {
  const { susunGrafik } = muat("src/halaman/PapanAnalisis/logika/laporan.js");
  const awal = posisiAwal();
  const riwayat = tambahLangkah(awal, 0, { from: "e2", to: "e4" }).riwayat;
  const grafik = susunGrafik(riwayat, [{ cp: 50, wdl: [500, 300, 200] }, { cp: -20, wdl: [100, 400, 500] }]);
  assert.deepEqual(grafik[0].wdl, { putih: 0.5, seri: 0.3, hitam: 0.2 });
  assert.deepEqual(grafik[1].wdl, { putih: 0.5, seri: 0.4, hitam: 0.1 });
  assert.equal(grafik[1].cp, 20);
  const kosong = susunGrafik(riwayat, [undefined, { cp: 10 }]);
  assert.equal(kosong[0].cp, null);
  assert.equal(kosong[1].wdl, null);
});

test("report mengklasifikasi langkah tanpa menimpa anotasi pengguna", () => {
  const { susunLaporan } = muat("src/halaman/PapanAnalisis/logika/laporan.js");
  let riwayat = tambahLangkah(posisiAwal(), 0, { from: "e2", to: "e4" }).riwayat;
  riwayat = tambahLangkah(riwayat, 1, { from: "e7", to: "e5" }).riwayat;
  riwayat[1].nag = "!";
  const hasil = susunLaporan(riwayat, [{ cp: 0 }, { cp: 500 }, { cp: 0 }]);
  assert.equal(hasil.langkah[0].nag, "??");
  assert.equal(hasil.langkah[0].pemain, "w");
  assert.equal(riwayat[1].nag, "!");
  assert.equal(hasil.langkah[1].pemain, "b");
  assert.equal(susunLaporan(riwayat, [{}, {}, {}]).langkah[0].nag, "");
});

test("batas live mengikuti mode dan depth dari pengaturan pusat", () => {
  const { batasPencarian } = muat("src/halaman/PapanAnalisis/logika/analisaPapan.js");
  assert.deepEqual(batasPencarian({ mode: "kedalaman", kedalaman: 7, movetime: 60000, nodes: 100000 }), { kedalaman: 7 });
  assert.deepEqual(batasPencarian({ mode: "waktu", kedalaman: 7, movetime: 8000 }), { kedalaman: null, movetime: 8000 });
  assert.deepEqual(batasPencarian({ mode: "node", kedalaman: 7, nodes: 500000 }), { kedalaman: null, nodes: 500000 });
});

test("papan memakai depth dan MultiPV pusat, lalu memulai ulang ketika pengaturan berubah", async (t) => {
  const asli = globalThis.document;
  globalThis.document = { addEventListener() {}, removeEventListener() {} };
  t.after(() => { if (asli === undefined) delete globalThis.document; else globalThis.document = asli; });
  const { KonteksMesin } = muat("src/modul/sesi/mesin.js");
  const { BoardContext } = muat("src/modul/sesi/papan.js");
  let perintah = [];
  const engine = { setop() {}, cari: async (opsi) => { perintah.push(opsi); return { info: { cp: 10, kedalaman: opsi.kedalaman, pv: ["e2e4"] } }; } };
  const mesin = { status: "siap", idEngine: "stockfish-18-lite", opsi: { mode: "kedalaman", multiPv: 4 }, ambilMesin: () => ({ engine }) };
  const pohon = (depth) => React.createElement(BoardContext.Provider, { value: { depth: [depth, () => {}] } }, React.createElement(KonteksMesin.Provider, { value: { ...mesin } }, React.createElement(PapanAnalisis, { aktif: true })));
  let view;
  act(() => { view = TestRenderer.create(pohon(6)); });
  act(() => view.root.findAllByType("button").find((n) => n.props["data-status"]).props.onClick());
  await act(async () => { await new Promise((r) => setTimeout(r, 220)); });
  assert.equal(perintah.at(-1).kedalaman, 6);
  assert.equal(perintah.at(-1).multiPv, 4);
  mesin.opsi = { mode: "node", nodes: 100000, multiPv: 2 };
  act(() => view.update(pohon(12)));
  await act(async () => { await new Promise((r) => setTimeout(r, 220)); });
  assert.equal(perintah.at(-1).kedalaman, null);
  assert.equal(perintah.at(-1).nodes, 100000);
  assert.equal(perintah.at(-1).multiPv, 2);
  act(() => view.unmount());
});

test("report menggunakan snapshot seluruh pengaturan engine pusat", async () => {
  const { useLaporanPapan } = muat("src/halaman/PapanAnalisis/logika/laporan.js");
  const riwayat = tambahLangkah(posisiAwal(), 0, { from: "e2", to: "e4" }).riwayat;
  const cari = []; let konfigurasi;
  const engine = { mulai: async () => {}, tamat() {}, cari: async (arg) => { cari.push(arg); return { info: { cp: 10 }, daftarPv: [] }; } };
  const mesin = { status: "siap", idEngine: "stockfish-19-lite", opsi: { mode: "kedalaman", hash: 64, threads: 1, skill: 8, limitStrength: true, elo: 1800, multiPv: 4 } };
  let laporan;
  function Harness() { laporan = useLaporanPapan({ riwayat, mesin, kedalaman: 9, buatEngine: (cfg) => { konfigurasi = cfg; return engine; } }); return null; }
  let view;
  act(() => { view = TestRenderer.create(React.createElement(Harness)); });
  await act(async () => { await laporan.jalankan(); });
  assert.match(konfigurasi.url, /stockfish-19/);
  assert.deepEqual({ ...konfigurasi, url: undefined }, { url: undefined, hash: 64, threads: 1, skill: 8, limitStrength: true, elo: 1800 });
  assert.equal(cari.length, 2);
  assert.equal(cari[0].kedalaman, 9);
  assert.equal(cari[0].multiPv, 4);
  act(() => view.unmount());
});

test("report dibatalkan jika pengaturan berubah dan tidak menerapkan hasil lama", async () => {
  const { useLaporanPapan } = muat("src/halaman/PapanAnalisis/logika/laporan.js");
  const riwayat = tambahLangkah(posisiAwal(), 0, { from: "e2", to: "e4" }).riwayat;
  let lanjut; let dihentikan = 0;
  const engine = { mulai: async () => {}, tamat() { dihentikan++; }, cari: () => new Promise((r) => { lanjut = r; }) };
  const mesin = { status: "siap", opsi: { mode: "node", nodes: 50000, multiPv: 1 } };
  let laporan;
  function Harness({ kunci }) { laporan = useLaporanPapan({ riwayat, mesin, kedalaman: 8, kunciPengaturan: kunci, buatEngine: () => engine }); return null; }
  let view;
  act(() => { view = TestRenderer.create(React.createElement(Harness, { kunci: "awal" })); });
  await act(async () => { void laporan.jalankan(); await Promise.resolve(); });
  assert.equal(laporan.keadaan.status, "jalan");
  act(() => view.update(React.createElement(Harness, { kunci: "baru" })));
  assert.equal(dihentikan, 1);
  await act(async () => { lanjut({ info: { cp: 100 } }); await Promise.resolve(); });
  assert.equal(laporan.keadaan.status, "kosong");
  act(() => view.unmount());
});

test("data grafik CP dan WDL mempertahankan celah serta skala tetap", () => {
  const { dataGrafik } = muat("src/halaman/PapanAnalisis/komponen/grafikLaporan.jsx");
  const deret = dataGrafik([
    { indeks: 0, nilai: 0.25, wdl: { putih: 0.2, seri: 0.7, hitam: 0.1 } },
    { indeks: 1, nilai: null, wdl: null },
    { indeks: 2, nilai: -0.5, wdl: null },
  ]);
  assert.deepEqual(deret.map(({ positif, negatif }) => [positif, negatif]), [[0.25, 0], [null, null], [0, -0.5]]);
  assert.deepEqual(deret.map(({ putih, seri, hitam }) => [putih, seri, hitam]), [[0.2, 0.7, 0.1], [null, null, null], [null, null, null]]);
});

test("grafik menyediakan navigasi dan WDL sebenarnya, termasuk posisi belum dianalisis", () => {
  const Grafik = muat("src/halaman/PapanAnalisis/komponen/grafikLaporan.jsx").default;
  const label = (s) => s;
  const deret = [{ indeks: 0, san: null, nilai: null, cp: null, wdl: null }, { indeks: 1, san: "e4", nilai: 0.2, cp: 100, evalTeks: "+1.00", wdl: { putih: 0.4, seri: 0.5, hitam: 0.1 } }];
  let dipilih; let view;
  act(() => { view = TestRenderer.create(React.createElement(Grafik, { deret, mode: "wdl", aktif: 0, onPilih: (i) => { dipilih = i; }, label })); });
  const tombol = view.root.findAllByType("button");
  assert.equal(tombol.length, 2);
  assert.match(tombol[0].props["aria-label"], /grafikBelumAnalisis/);
  assert.match(tombol[1].props["aria-label"], /40.0%.*50.0%.*10.0%/);
  act(() => tombol[1].props.onClick());
  assert.equal(dipilih, 1);
  act(() => view.update(React.createElement(Grafik, { deret: [{ ...deret[1], wdl: null }], mode: "wdl", label })));
  assert.equal(view.root.findByProps({ role: "status" }).children.join(""), "grafikWdlKosong");
  act(() => view.unmount());
});

test("grafik CP memakai eval mentah dan mate mencapai tepi", () => {
  const { susunGrafik } = muat("src/halaman/PapanAnalisis/logika/laporan.js");
  const riwayat = tambahLangkah(posisiAwal(), 0, { from: "e2", to: "e4" }).riwayat;
  const grafik = susunGrafik(riwayat, [{ cp: 2000 }, { mate: -3 }]);
  assert.equal(grafik[0].cp, 2000);
  assert.ok(grafik[0].nilai > 0.99);
  assert.equal(grafik[1].nilai, 1);
  assert.equal(grafik[1].evalTeks, "+M3");
});

test("akurasi live memakai skor terakhir yang tersedia dan perspektif pemain", () => {
  const { ringkasAkurasiPapan, gabungEvaluasi, susunLaporan } = muat("src/halaman/PapanAnalisis/logika/laporan.js");
  let riwayat = tambahLangkah(posisiAwal(), 0, { from: "e2", to: "e4" }).riwayat;
  riwayat = tambahLangkah(riwayat, 1, { from: "e7", to: "e5" }).riwayat;
  riwayat = tambahLangkah(riwayat, 2, { from: "g1", to: "f3" }).riwayat;
  const evaluasi = [{ cp: 0 }, { cp: 100 }, { cp: 50 }, { cp: -30 }];
  const hasil = ringkasAkurasiPapan(riwayat, evaluasi);
  assert.equal(hasil.putih.jumlah, 2);
  assert.equal(hasil.hitam.jumlah, 1);
  assert.equal(hasil.langkah[0].kerugian, 100);
  assert.equal(hasil.langkah[1].kerugian, 150);
  assert.equal(hasil.langkah[2].kerugian, 20);
  const celah = ringkasAkurasiPapan(riwayat, [evaluasi[0], null, evaluasi[2], evaluasi[3]]);
  assert.equal(celah.putih.jumlah, 1);
  assert.equal(celah.hitam.jumlah, 1);
  assert.equal(celah.langkah[0].akurasi, null);
  assert.equal(celah.langkah[1].kerugian, 50);
  const report = susunLaporan(riwayat, evaluasi);
  assert.deepEqual(report.putih, hasil.putih);
  assert.deepEqual(report.hitam, hasil.hitam);
  const digabung = gabungEvaluasi(riwayat, { [riwayat[1].fen]: { cp: 22 } }, report.evaluasi);
  assert.equal(digabung[1].cp, 22);
  assert.equal(digabung[2].cp, 50);
  const cabang = tambahLangkah(riwayat, 1, { from: "c7", to: "c5" }).riwayat;
  assert.equal(gabungEvaluasi(cabang, {}, report.evaluasi)[2], null);
});

test("akurasi dan ACPL memakai selisih eval nyata untuk blunder kedua warna dan skakmat", () => {
  const { ringkasAkurasiPapan } = muat("src/halaman/PapanAnalisis/logika/laporan.js");
  let riwayat = tambahLangkah(posisiAwal(), 0, { from: "f2", to: "f3" }).riwayat;
  riwayat = tambahLangkah(riwayat, 1, { from: "e7", to: "e5" }).riwayat;
  riwayat = tambahLangkah(riwayat, 2, { from: "g2", to: "g4" }).riwayat;
  const hasil = ringkasAkurasiPapan(riwayat, [{ cp: 20 }, { cp: 80 }, { cp: 200 }, { mate: 1 }]);
  assert.deepEqual(hasil.langkah.map((l) => l.kerugian), [100, 280, 1200]);
  assert.equal(hasil.putih.acpl, 650);
  assert.equal(hasil.hitam.acpl, 280);
  const peluang = (cp) => 100 / (1 + Math.exp(-0.00368208 * cp));
  const akurasi = (a, b) => Math.min(100, Math.max(0, 103.1668 * Math.exp(-0.04354 * (peluang(a) - peluang(b))) - 3.1669 + 1));
  const putih = [akurasi(20, -80), akurasi(200, -1000)];
  assert.ok(Math.abs(hasil.putih.akurasi - 2 / (1 / putih[0] + 1 / putih[1])) < 1e-9);
  assert.ok(Math.abs(hasil.hitam.akurasi - akurasi(80, -200)) < 1e-9);
});

test("kartu akurasi memperbarui dari analisa live tanpa membuat report dan berhenti berubah ketika engine mati", async (t) => {
  const asli = globalThis.document;
  globalThis.document = { addEventListener() {}, removeEventListener() {} };
  t.after(() => { if (asli === undefined) delete globalThis.document; else globalThis.document = asli; });
  const { KonteksMesin } = muat("src/modul/sesi/mesin.js");
  let cari = 0;
  const engine = { setop() {}, cari: async ({ fen }) => { cari++; const game = new Chess(fen); return { info: { cp: game.turn() === "w" ? 30 : -10, kedalaman: 8, pv: ["e2e4"] } }; } };
  const mesin = { status: "siap", idEngine: "stockfish-18-lite", opsi: { mode: "kedalaman", multiPv: 1 }, ambilMesin: () => ({ engine }) };
  const pohon = () => React.createElement(KonteksMesin.Provider, { value: { ...mesin } }, React.createElement(PapanAnalisis, { aktif: true }));
  let view;
  act(() => { view = TestRenderer.create(pohon()); });
  act(() => view.root.findAllByType("button").find((n) => n.props["data-status"]).props.onClick());
  await act(async () => { await new Promise((r) => setTimeout(r, 220)); });
  act(() => view.root.findByType(Board).props.onLangkah({ from: "e2", to: "e4" }));
  await act(async () => { await new Promise((r) => setTimeout(r, 220)); });
  act(() => view.root.findAllByType("button").find((n) => n.children.includes("analisa.papanAnalisis.report")).props.onClick());
  let kartu = view.root.findByProps({ "data-uji": "kartu-akurasi" });
  assert.ok(kartu.findAllByType("span").some((n) => n.children.join("").includes("· 1 analisa.papanAnalisis.langkahDinilai")));
  assert.equal(view.root.findAllByProps({ "data-lencana-langkah": "e4" }).length, 1);
  const Panel = muat("src/halaman/PapanAnalisis/PanelAnalisis.jsx").default;
  const sebelumAnotasi = cari;
  act(() => view.root.findByType(Panel).props.onUbahLangkah({ komentar: "Catatan", nag: "??" }));
  await act(async () => { await new Promise((r) => setTimeout(r, 220)); });
  assert.equal(cari, sebelumAnotasi, "komentar/NAG tidak mengulang engine");
  assert.equal(view.root.findAllByProps({ "data-lencana-langkah": "e4" }).length, 1);
  act(() => view.root.findByType(Board).props.onLangkah({ from: "e7", to: "e5" }));
  assert.equal(view.root.findAllByProps({ "data-lencana-langkah": "e4" }).length, 0);
  await act(async () => { await new Promise((r) => setTimeout(r, 220)); });
  assert.equal(view.root.findAllByProps({ "data-lencana-langkah": "e5" }).length, 1);
  kartu = view.root.findByProps({ "data-uji": "kartu-akurasi" });
  assert.equal(kartu.findAllByType("span").filter((n) => n.children.join("").includes("langkahDinilai")).length, 2);
  const jumlahCari = cari;
  mesin.status = "mati";
  act(() => view.update(pohon()));
  act(() => view.root.findByType(Board).props.onLangkah({ from: "g1", to: "f3" }));
  await act(async () => { await new Promise((r) => setTimeout(r, 220)); });
  assert.equal(cari, jumlahCari);
  kartu = view.root.findByProps({ "data-uji": "kartu-akurasi" });
  const jumlah = kartu.findAllByType("span").filter((n) => n.children.join("").includes("langkahDinilai")).map((n) => n.children.join(""));
  assert.ok(jumlah.every((text) => text.includes("· — ") && text.startsWith("—")));
  assert.equal(kartu.findAllByType("span").filter((n) => n.children.join("") === "—").length, 2);
  mesin.status = "siap";
  act(() => view.update(pohon()));
  kartu = view.root.findByProps({ "data-uji": "kartu-akurasi" });
  assert.ok(kartu.findAllByType("span").some((n) => n.children.join("").includes("· 1 ")));
  act(() => view.unmount());
});

test("draft editor terpisah dari validasi posisi dan membersihkan hak rokade", async () => {
  const { bacaDraft, fenDraft, fenValid, ubahPetak, FEN_KOSONG } = await import("../src/halaman/PapanAnalisis/logika/editorPosisi.js");
  const awal = posisiAwal()[0].fen;
  assert.equal(fenValid(awal), true);
  assert.equal(fenValid(FEN_KOSONG), false);
  assert.equal(fenDraft(bacaDraft(FEN_KOSONG)), FEN_KOSONG);
  assert.equal(bacaDraft("ini bukan FEN"), null);
  const hasil = ubahPetak(bacaDraft(awal), "h1", null);
  assert.equal(hasil.rokade, "Qkq");
  assert.equal(hasil.petak.h1, undefined);
  assert.equal(fenValid("4k3/8/8/8/8/8/4K3/8 b - - 0 1"), true);
  assert.equal(fenValid("4k3/4K3/8/8/8/8/8/8 w - - 0 1"), false);
  assert.equal(fenValid("4k3/8/8/8/8/8/8/4K3 w K - 0 1"), false);
});

test("editor memisahkan draft, menolak FEN invalid, dan menerapkan akar riwayat", (t) => {
  const asli = globalThis.document;
  globalThis.document = { addEventListener() {}, removeEventListener() {} };
  t.after(() => { if (asli === undefined) delete globalThis.document; else globalThis.document = asli; });
  let view;
  act(() => { view = TestRenderer.create(React.createElement(PapanAnalisis, { aktif: true })); });
  const tombol = (nama) => view.root.findAllByType("button").find((n) => n.props["aria-label"] === `analisa.papanAnalisis.${nama}`);
  act(() => view.root.findByType(Board).props.onLangkah({ from: "e2", to: "e4" }));
  act(() => tombol("editPosisi").props.onClick());
  assert.ok(view.root.findByType(Board).props.editor);
  act(() => view.root.findAllByType("button").find((n) => n.children.includes("analisa.papanAnalisis.kosong")).props.onClick());
  assert.match(view.root.findByType(Board).props.fen, /^8\/8\/8/);
  act(() => tombol("tutupEditor").props.onClick());
  assert.ok(view.root.findByType(Board).props.editor, "draft kosong tidak diterapkan");
  assert.equal(view.root.findAllByProps({ "aria-invalid": true }).length, 1);
  const fen = "4k3/8/8/8/8/8/4K3/8 b - - 0 37";
  act(() => view.root.findByProps({ "aria-label": "FEN" }).props.onChange({ target: { value: fen } }));
  act(() => tombol("tutupEditor").props.onClick());
  assert.equal(view.root.findByType(Board).props.fen, fen);
  assert.equal(view.root.findByType(Board).props.editor, null);
  assert.equal(view.root.findAllByProps({ children: "e4" }).length, 0);
  act(() => view.root.findByType(Board).props.onLangkah({ from: "e8", to: "d8" }));
  assert.ok(view.root.findAllByType("span").some((n) => n.children.join("") === "37..."));
  act(() => view.unmount());
});

test("PGN anotasi mempertahankan giliran dan nomor FEN akar kustom", async () => {
  const { ubahLangkah } = await import("../src/halaman/PapanAnalisis/posisi.js");
  const awal = [{ fen: "4k3/8/8/8/8/8/4K3/8 b - - 0 37" }];
  const riwayat = tambahLangkah(awal, 0, { from: "e8", to: "d8" }).riwayat;
  const pgn = pgnPadaPosisi(ubahLangkah(riwayat, 1, { nag: "!", komentar: "uji" }), 1);
  assert.match(pgn, /37\.\.\. Kd8!/);
  assert.doesNotThrow(() => new Chess().loadPgn(pgn));
});


test("pemilih database memakai PilihRingkas bersama dan hanya aktif untuk sumber lokal", (t) => {
  const asli = globalThis.document;
  globalThis.document = { addEventListener() {}, removeEventListener() {} };
  t.after(() => { if (asli === undefined) delete globalThis.document; else globalThis.document = asli; });
  let view;
  act(() => { view = TestRenderer.create(React.createElement(PapanAnalisis, { aktif: true })); });
  const tab = view.root.findAllByProps({ role: "tab" }).find((node) => node.findAllByType("span").some((span) => span.children.includes("analisa.papanAnalisis.database")));
  act(() => tab.props.onClick());
  assert.equal(view.root.findAllByType(PilihRingkas).length, 1);
  const trigger = () => view.root.findByProps({ "aria-label": "analisa.papanAnalisis.pilihDatabase", "aria-haspopup": "listbox" });
  assert.equal(databaseAktif, false);
  assert.equal(pembukaanAktif, true);
  assert.equal(trigger().findByType("span").children[0], "analisa.papanAnalisis.pembukaan");
  act(() => trigger().props.onClick());
  assert.equal(trigger().props["aria-expanded"], true);
  const pilihan = view.root.findAllByProps({ role: "option" });
  assert.equal(pilihan.length, 2);
  assert.ok(pilihan.some((node) => node.findAllByType("span").some((span) => span.children.includes("analisa.papanAnalisis.pembukaan"))));
  act(() => pilihan.find((node) => node.findAllByType("span").some((span) => span.children.includes("Grandmaster"))).props.onClick());
  assert.equal(databaseAktif, true);
  assert.equal(trigger().props["aria-expanded"], false);
  assert.equal(trigger().findByType("span").children[0], "Grandmaster");
  act(() => trigger().props.onClick());
  const lichess = view.root.findAllByType("button").find((node) => node.children.includes("analisa.papanAnalisis.lichessAll"));
  act(() => lichess.props.onClick());
  assert.equal(databaseAktif, false);
  assert.equal(view.root.findByType("fieldset").props.disabled, false);
  // Lichess Semua menampilkan filter kecepatan dan rating, bukan pilihan Grandmaster lokal
  const ringkas = view.root.findAllByType(PilihRingkas);
  assert.equal(ringkas.length, 2);
  assert.ok(view.root.findByProps({ "aria-label": "analisa.papanAnalisis.kecepatan" }));
  assert.ok(view.root.findByProps({ "aria-label": "analisa.papanAnalisis.rating" }));
  const masters = view.root.findAllByType("button").find((node) => node.children.includes("analisa.papanAnalisis.lichessMasters"));
  act(() => masters.props.onClick());
  // Filter tidak berlaku untuk Masters; pilihan Grandmaster lokal tidak dirender
  assert.equal(view.root.findByType("fieldset").props.disabled, true);
  assert.equal(view.root.findAllByType("p").some((n) => n.children.includes("analisa.papanAnalisis.filterMastersKet")), false);
  assert.ok(view.root.findAll((n) => typeof n.type === "function" && n.props.label === "analisa.papanAnalisis.filterMastersKet").length);
  const kontrolDatabase = view.root.findByProps({ "data-uji": "database-kontrol" });
  assert.equal(kontrolDatabase.props.className.includes("flex-wrap"), false);
  assert.ok(kontrolDatabase.props.className.includes("overflow-x-auto"));
  assert.equal(view.root.findAllByType("p").some((n) => n.children.includes("analisa.papanAnalisis.ratingBucketKet")), false);
  assert.equal(view.root.findAllByType(PilihRingkas).length, 2);
  const lokal = view.root.findAllByType("button").find((node) => node.children.includes("analisa.papanAnalisis.sumberLokal"));
  act(() => lokal.props.onClick());
  assert.equal(view.root.findByType("fieldset").props.disabled, false);
  assert.equal(trigger().findByType("span").children[0], "Grandmaster");
  assert.equal(databaseAktif, true);
  act(() => view.unmount());
});

test("sumber Lichess menampilkan kolom token API di sub-tab Opsi", (t) => {
  const asli = globalThis.document;
  globalThis.document = { addEventListener() {}, removeEventListener() {} };
  t.after(() => { if (asli === undefined) delete globalThis.document; else globalThis.document = asli; });
  let view;
  act(() => { view = TestRenderer.create(React.createElement(PapanAnalisis, { aktif: true })); });
  const tab = view.root.findAllByProps({ role: "tab" }).find((node) => node.findAllByType("span").some((span) => span.children.includes("analisa.papanAnalisis.database")));
  act(() => tab.props.onClick());
  const lichess = view.root.findAllByType("button").find((node) => node.children.includes("analisa.papanAnalisis.lichessAll"));
  act(() => lichess.props.onClick());
  const opsi = view.root.findAllByType("button").find((node) => node.children.includes("analisa.papanAnalisis.opsi"));
  act(() => opsi.props.onClick());
  const bagian = view.root.findByProps({ "data-uji": "opsi-lichess" });
  const kolom = bagian.findByProps({ "aria-label": "analisa.papanAnalisis.tokenLichess" });
  assert.equal(kolom.props.type, "password");
  const terapkan = bagian.findAllByType("button").find((node) => node.children.includes("analisa.papanAnalisis.tokenLichessTerapkan"));
  assert.ok(terapkan, "tombol Terapkan tidak dirender");
  assert.ok(bagian.findAllByType("a").some((node) => node.props.href === "https://lichess.org/account/oauth/token"));
  act(() => view.unmount());
});

test("sumber Lichess menampilkan statistik dan partai dari explorer tanpa PGN lokal", (t) => {
  const asli = globalThis.document;
  globalThis.document = { addEventListener() {}, removeEventListener() {} };
  const keadaan = databaseLichessKeadaan;
  t.after(() => { if (asli === undefined) delete globalThis.document; else globalThis.document = asli; databaseLichessKeadaan = keadaan; });
  databaseLichessKeadaan = {
    status: "siap",
    galat: "",
    data: {
      total: 1234, putih: 500, seri: 200, hitam: 534,
      langkah: [{ san: "e4", uci: "e2e4", total: 900, putih: 400, seri: 150, hitam: 350 }],
      daftar: [{ id: "abc123", putih: "Alice", hitam: "Bob", tanggal: "2026-11", hasil: "1-0", putihElo: 2500, hitamElo: 2450 }],
      opening: null,
    },
    daftar: [{ id: "abc123", putih: "Alice", hitam: "Bob", tanggal: "2026-11", hasil: "1-0", putihElo: 2500, hitamElo: 2450 }],
  };
  let view;
  act(() => { view = TestRenderer.create(React.createElement(PapanAnalisis, { aktif: true })); });
  const tab = view.root.findAllByProps({ role: "tab" }).find((node) => node.findAllByType("span").some((span) => span.children.includes("analisa.papanAnalisis.database")));
  act(() => tab.props.onClick());
  const lichess = view.root.findAllByType("button").find((node) => node.children.includes("analisa.papanAnalisis.lichessAll"));
  act(() => lichess.props.onClick());
  const statistik = view.root.findByProps({ "data-uji": "database-statistik" });
  assert.ok(statistik.findAllByType("button").some((node) => node.findAllByType("span").some((span) => span.children.includes("e4")) || node.children.includes("e4")));
  assert.ok(view.root.findAllByType("span").some((node) => node.children.join(" ").replace(/[.,]/g, "").includes("1234")));
  assert.ok(statistik.findAllByType("td").some((n) => n.children.includes("900")));
  act(() => statistik.findAllByType("button").find((n) => n.children.includes("e4")).props.onClick());
  assert.equal(new Chess(view.root.findByType(Board).props.fen).get("e4").type, "p");
  const partaiTab = view.root.findAllByType("button").find((node) => node.children.includes("analisa.papanAnalisis.partai"));
  act(() => partaiTab.props.onClick());
  const bagian = view.root.findByProps({ "data-uji": "database-partai" });
  const tautan = bagian.findAllByType("a").find((node) => typeof node.props.href === "string" && node.props.href.startsWith("https://lichess.org/"));
  assert.ok(tautan, "tautan partai Lichess tidak dirender");
  assert.equal(tautan.props.href, "https://lichess.org/abc123");
  act(() => view.unmount());
});

test("panah bertumpuk membuka daftar engine bertema dropdown dan pilihan tetap mengganti engine", (t) => {
  const asli = globalThis.document;
  globalThis.document = { addEventListener() {}, removeEventListener() {} };
  t.after(() => { if (asli === undefined) delete globalThis.document; else globalThis.document = asli; });
  const { KonteksMesin } = muat("src/modul/sesi/mesin.js");
  const pilihan = [];
  const mesin = { status: "mati", idEngine: "stockfish-18-lite", opsi: {}, gantiEngine: (id) => pilihan.push(id) };
  let view;
  act(() => { view = TestRenderer.create(React.createElement(KonteksMesin.Provider, { value: mesin }, React.createElement(PapanAnalisis, { aktif: false }))); });
  const trigger = view.root.findByProps({ "aria-label": "analisa.papanAnalisis.pilihEngine", "aria-haspopup": "menu" });
  assert.equal(trigger.props["aria-expanded"], false);
  assert.equal(trigger.findAllByType("svg").length, 2);
  act(() => trigger.props.onClick());
  const menu = view.root.findByProps({ role: "menu", "aria-label": "analisa.papanAnalisis.pilihEngine" });
  assert.match(menu.props.className, /bg-backgroundDropdown/);
  assert.match(menu.props.className, /max-h-40/);
  assert.match(menu.props.className, /overflow-y-auto/);
  const item = menu.findAllByProps({ role: "menuitemradio" });
  assert.equal(item.length, 6);
  assert.equal(item.find((x) => x.props["aria-checked"]).findAllByType("span")[0].children[0], "Stockfish 18 Lite");
  act(() => item[0].props.onClick());
  assert.deepEqual(pilihan, ["stockfish-16"]);
  assert.equal(trigger.props["aria-expanded"], false);
  act(() => view.unmount());
});

test("fallback +15 cp Putih, celah ganjil/genap, dan FEN dengan giliran Hitam", () => {
  const { ringkasAkurasiPapan } = muat("src/halaman/PapanAnalisis/logika/laporan.js");
  let r = posisiAwal();
  for (const [from, to] of [["e2", "e4"], ["e7", "e5"], ["g1", "f3"], ["b8", "c6"]]) r = tambahLangkah(r, r.length - 1, { from, to }).riwayat;
  const primo = ringkasAkurasiPapan(r, [null, { cp: -5 }, null, null, null]);
  assert.equal(primo.langkah[0].sebelum, 15);
  assert.equal(primo.langkah[0].sesudah, 5);
  assert.equal(primo.putih.acpl, 10);
  assert.equal(primo.hitam.akurasi, null);
  const gap = ringkasAkurasiPapan(r, [{ cp: 20 }, null, { cp: 50 }, null, { cp: -10 }]);
  assert.equal(gap.langkah[1].sebelum, -20);
  assert.equal(gap.langkah[1].sesudah, -50);
  assert.equal(gap.langkah[1].kerugian, 30);
  assert.equal(gap.langkah[3].sebelum, -50);
  assert.equal(gap.langkah[3].sesudah, 10);
  assert.equal(gap.langkah[3].kerugian, 0);
  assert.equal(gap.hitam.jumlah, 2);
  const pari = ringkasAkurasiPapan(r, [{ cp: 20 }, null, null, { cp: -5 }, null]);
  assert.equal(pari.langkah[2].sebelum, 20);
  assert.equal(pari.langkah[2].sesudah, 5);
  assert.equal(pari.putih.acpl, 15);
  const rootHitam = new Chess(); rootHitam.move("e4");
  let rh = [{ fen: rootHitam.fen(), san: null }];
  rh = tambahLangkah(rh, 0, { from: "e7", to: "e5" }).riwayat;
  const hitam = ringkasAkurasiPapan(rh, [null, { cp: 25 }]);
  assert.equal(hitam.langkah[0].sebelum, -15);
  assert.equal(hitam.langkah[0].sesudah, -25);
  assert.equal(hitam.hitam.acpl, 10);
});

test("mate 0 berarti pemain bergilir kalah, untuk skakmat oleh kedua warna", () => {
  const { ringkasAkurasiPapan } = muat("src/halaman/PapanAnalisis/logika/laporan.js");
  let putih = [{ fen: "7k/5Q2/6K1/8/8/8/8/8 w - - 0 1", san: null }];
  putih = tambahLangkah(putih, 0, { from: "f7", to: "g7" }).riwayat;
  assert.equal(new Chess(putih[1].fen).isCheckmate(), true);
  const p = ringkasAkurasiPapan(putih, [{ mate: 1 }, { mate: 0 }]);
  assert.equal(p.langkah[0].sesudah, 1000);
  assert.equal(p.putih.acpl, 0);
  let hitam = posisiAwal();
  for (const [from, to] of [["f2", "f3"], ["e7", "e5"], ["g2", "g4"], ["d8", "h4"]]) hitam = tambahLangkah(hitam, hitam.length - 1, { from, to }).riwayat;
  assert.equal(new Chess(hitam[4].fen).isCheckmate(), true);
  const h = ringkasAkurasiPapan(hitam, [null, null, null, { mate: 1 }, { mate: 0 }]);
  assert.equal(h.langkah[3].sesudah, 1000);
  assert.equal(h.hitam.acpl, 0);
});

test("kartu mengabaikan info sementara dan mempertahankan skor final saat navigasi", async (t) => {
  const asli = globalThis.document;
  globalThis.document = { addEventListener() {}, removeEventListener() {} };
  t.after(() => { if (asli === undefined) delete globalThis.document; else globalThis.document = asli; });
  const { KonteksMesin } = muat("src/modul/sesi/mesin.js");
  const permintaan = [];
  const engine = { setop() {}, cari: ({ fen, padaInfo }) => new Promise((resolve) => permintaan.push({ fen, padaInfo, resolve })) };
  const mesin = { status: "siap", idEngine: "stockfish-18-lite", opsi: { mode: "kedalaman", multiPv: 1 }, ambilMesin: () => ({ engine }) };
  let view;
  act(() => { view = TestRenderer.create(React.createElement(KonteksMesin.Provider, { value: mesin }, React.createElement(PapanAnalisis, { aktif: true }))); });
  const tunggu = async () => act(async () => { await new Promise((r) => setTimeout(r, 220)); });
  act(() => view.root.findAllByType("button").find((n) => n.props["data-status"]).props.onClick());
  await tunggu();
  const score = (cp) => ({ cp, kedalaman: 8, pv: ["e2e4"] });
  act(() => permintaan[0].padaInfo(score(250)));
  await act(async () => permintaan[0].resolve({ info: score(30) }));
  act(() => view.root.findByType(Board).props.onLangkah({ from: "e2", to: "e4" }));
  await tunggu();
  act(() => view.root.findAllByType("button").find((n) => n.children.includes("analisa.papanAnalisis.report")).props.onClick());
  const kartu = () => view.root.findByProps({ "data-uji": "kartu-akurasi" }).findAllByType("span").map((n) => n.children.join(""));
  const sebelum = kartu();
  act(() => permintaan[1].padaInfo(score(-500)));
  assert.deepEqual(kartu(), sebelum);
  await act(async () => permintaan[1].resolve({ info: score(-10) }));
  const final = kartu();
  assert.notDeepEqual(final, sebelum);
  assert.ok(final.some((x) => x.startsWith("20.0 ACPL")));
  act(() => view.root.findByProps({ "aria-label": "analisa.papanAnalisis.awal" }).props.onClick());
  await tunggu();
  act(() => permintaan[2].padaInfo(score(900)));
  assert.deepEqual(kartu(), final);
  await act(async () => permintaan[2].resolve({ info: score(900) }));
  assert.deepEqual(kartu(), final);
  act(() => view.unmount());
});

test("urutan skor Stockfish 18 Lite depth 12 dirangkum per warna tanpa memaksa monoton", () => {
  // Rekaman satu uji Chromium: 1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6;
  // skor UCI dari sudut pihak bergilir, MultiPV 1. Hasil engine dapat bervariasi.
  const { ringkasAkurasiPapan } = muat("src/halaman/PapanAnalisis/logika/laporan.js");
  let r = posisiAwal();
  for (const [from, to] of [["e2", "e4"], ["e7", "e5"], ["g1", "f3"], ["b8", "c6"], ["f1", "c4"], ["g8", "f6"]]) r = tambahLangkah(r, r.length - 1, { from, to }).riwayat;
  const nilai = [37, -41, 35, -37, 46, -15, 12].map((cp) => ({ cp }));
  const hasil = ringkasAkurasiPapan(r, nilai);
  assert.deepEqual(hasil.langkah.map((l) => l.kerugian), [0, 0, 0, 9, 31, 0]);
  assert.ok(Math.abs(hasil.putih.akurasi - 96.03726086654744) < 1e-9);
  assert.ok(Math.abs(hasil.hitam.akurasi - 99.10623494071311) < 1e-9);
  assert.ok(Math.abs(hasil.putih.acpl - 10.333333333333334) < 1e-9);
  assert.equal(hasil.hitam.acpl, 3);
  const sebelum = ringkasAkurasiPapan(r.slice(0, 5), nilai.slice(0, 5));
  assert.ok(hasil.hitam.akurasi > sebelum.hitam.akurasi);
  assert.ok(hasil.hitam.acpl < sebelum.hitam.acpl);
});


test("giliran editor memakai PilihRingkas bersama dan menghapus en passant", (t) => {
  const asli = globalThis.document;
  globalThis.document = { addEventListener() {}, removeEventListener() {} };
  t.after(() => { if (asli === undefined) delete globalThis.document; else globalThis.document = asli; });
  let view;
  act(() => { view = TestRenderer.create(React.createElement(PapanAnalisis, { aktif: false })); });
  act(() => view.root.findByProps({ "aria-label": "analisa.papanAnalisis.editPosisi" }).props.onClick());
  const fen = "4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1";
  act(() => view.root.findByProps({ "aria-label": "FEN" }).props.onChange({ target: { value: fen } }));
  const pilih = view.root.findByType(PilihRingkas);
  assert.equal(pilih.props.ariaLabel, "analisa.papanAnalisis.giliran");
  const trigger = () => view.root.findByProps({ "aria-label": "analisa.papanAnalisis.giliran", "aria-haspopup": "listbox" });
  assert.equal(view.root.findAllByType("select").length, 0);
  act(() => trigger().props.onClick());
  assert.equal(trigger().props["aria-expanded"], true);
  const hitam = view.root.findAllByProps({ role: "option" }).find((n) => n.children.some((child) => child.type === "span" && child.children.includes("analisa.papanAnalisis.giliranHitam")));
  act(() => hitam.props.onClick());
  assert.equal(trigger().props["aria-expanded"], false);
  assert.match(view.root.findByProps({ "aria-label": "FEN" }).props.value, / b - - 0 1$/);
  act(() => view.unmount());
});

test("Buat report menganalisis seluruh 32 langkah dan menghasilkan kualitas setiap langkah", async () => {
  const { useLaporanPapan } = muat("src/halaman/PapanAnalisis/logika/laporan.js");
  let riwayat = posisiAwal();
  for (let i = 0; i < 32; i++) {
    const game = new Chess(riwayat.at(-1).fen);
    const daftar = game.moves({ verbose: true });
    const gerak = daftar[(i * 7 + 3) % daftar.length];
    riwayat = tambahLangkah(riwayat, riwayat.length - 1, gerak).riwayat;
  }
  const dicari = [];
  const engine = { mulai: async () => {}, tamat() {}, cari: async ({ fen }) => {
    dicari.push(fen);
    const kandidat = new Chess(fen).moves({ verbose: true }).slice(0, 2).map((m, i) => ({ pv: [`${m.from}${m.to}${m.promotion ?? ""}`], cp: 40 - i * 50, peringkat: i + 1 }));
    return { uci: kandidat[0]?.pv[0], info: { cp: 20 }, daftarPv: kandidat };
  } };
  const mesin = { status: "siap", opsi: {} };
  let laporan;
  function Harness() { laporan = useLaporanPapan({ riwayat, mesin, buatEngine: () => engine }); return null; }
  let view;
  act(() => { view = TestRenderer.create(React.createElement(Harness)); });
  await act(async () => { await laporan.jalankan(); });
  assert.equal(laporan.keadaan.status, "selesai");
  assert.equal(dicari.length, 33);
  assert.equal(laporan.keadaan.data.penilaian.length, 32);
  assert.ok(laporan.keadaan.data.penilaian.every((e) => e.moveRating));
  act(() => view.unmount());
});

test("report mencari posisi dengan hak klaim 50 langkah dan memakai hasil seri setelah klaim", async () => {
  const { useLaporanPapan } = muat("src/halaman/PapanAnalisis/logika/laporan.js");
  const { klaimDraw } = muat("src/halaman/PapanAnalisis/logika/peraturan.js");
  const akar = [{ fen: "4k3/8/8/8/8/8/4R3/4K3 w - - 99 1", san: null }];
  const riwayat = tambahLangkah(akar, 0, { from: "e2", to: "e3" }).riwayat;
  let dicari = [];
  const engine = { mulai: async () => {}, tamat() {}, cari: async ({ fen }) => { dicari.push(fen); return { info: { cp: 123 }, daftarPv: [] }; } };
  const mesin = { status: "siap", opsi: {} };
  let laporan;
  function Harness({ jalur }) { laporan = useLaporanPapan({ riwayat: jalur, mesin, buatEngine: () => engine }); return null; }
  let view;
  act(() => { view = TestRenderer.create(React.createElement(Harness, { jalur: riwayat })); });
  await act(async () => { await laporan.jalankan(); });
  assert.equal(laporan.keadaan.status, "selesai");
  assert.equal(dicari.length, 2);
  assert.equal(laporan.keadaan.data.evaluasi[1].cp, 123);
  const diklaim = klaimDraw(riwayat, 1);
  act(() => view.update(React.createElement(Harness, { jalur: diklaim })));
  assert.equal(laporan.keadaan.status, "kosong");
  dicari = [];
  await act(async () => { await laporan.jalankan(); });
  assert.equal(dicari.length, 1);
  assert.equal(laporan.keadaan.data.evaluasi[1].cp, 0);
  act(() => view.unmount());
});

test("cocokkanPembukaan memisahkan garis tercapai dari calon kelanjutan", () => {
  const lines = [
    { eco: "B00", opening: "King's Pawn", moves: "e2e4", games: 4000, white_win_rate: 0.53, black_win_rate: 0.42, draw_rate: 0.05, avg_rating: 1500 },
    { eco: "B20", opening: "Sicilian Defense", moves: "e2e4 c7c5", games: 3000, white_win_rate: 0.51, black_win_rate: 0.44, draw_rate: 0.05, avg_rating: 1650 },
    { eco: "C20", opening: "King's Pawn Game", moves: "e2e4 e7e5", games: 5000, white_win_rate: 0.55, black_win_rate: 0.39, draw_rate: 0.06, avg_rating: 1500 },
    { eco: "D00", opening: "Queen's Pawn", moves: "d2d4", games: 9000, white_win_rate: 0.54, black_win_rate: 0.41, draw_rate: 0.05, avg_rating: 1550 },
  ];
  const awalan = cocokkanPembukaan(lines, ["e2e4"]);
  assert.equal(awalan.totalGaris, 3);
  assert.equal(awalan.terbaik.moves, "e2e4");
  assert.deepEqual(awalan.lanjutan.map((l) => l.eco), ["C20", "B00", "B20"]);
  const kosong = cocokkanPembukaan(lines, []);
  assert.equal(kosong.terbaik, null);
  assert.equal(kosong.totalGaris, 4);
  const luarBuku = cocokkanPembukaan(lines, ["e2e4", "c7c5", "g1f3", "d7d6", "h2h4"]);
  assert.equal(luarBuku.terbaik.moves, "e2e4 c7c5");
  assert.equal(luarBuku.lanjutan.length, 0);
  assert.equal(luarBuku.totalGaris, 0);
});

test("sanGaris dan pgnGaris membangun PGN garis buku yang bisa dimuat chess.js", () => {
  assert.equal(sanGaris("e2e4 e7e5 g1f3 b8c6"), "1.e4 e5 2.Nf3 Nc6");
  const pgn = pgnGaris({ opening: "Scotch Game", eco: "C44", moves: "e2e4 e7e5" });
  assert.match(pgn, /\[Event "Scotch Game \(C44\)"\]/);
  const game = new Chess();
  game.loadPgn(pgn);
  assert.deepEqual(game.history(), ["e4", "e5"]);
});

test("sumber lokal › Pembukaan menampilkan garis buku dan membuka garis di tab baru", (t) => {
  const asli = globalThis.document;
  globalThis.document = { addEventListener() {}, removeEventListener() {} };
  t.after(() => { if (asli === undefined) delete globalThis.document; else globalThis.document = asli; });
  const dibuka = [];
  pembukaanAktif = false;
  let view;
  act(() => { view = TestRenderer.create(React.createElement(PapanAnalisis, { aktif: true, onBukaPartaiDatabase: (pgn) => dibuka.push(pgn) })); });
  const tab = view.root.findAllByProps({ role: "tab" }).find((node) => node.findAllByType("span").some((span) => span.children.includes("analisa.papanAnalisis.database")));
  act(() => tab.props.onClick());
  const trigger = () => view.root.findByProps({ "aria-label": "analisa.papanAnalisis.pilihDatabase", "aria-haspopup": "listbox" });
  assert.equal(pembukaanAktif, true);
  assert.equal(databaseAktif, false);
  assert.equal(trigger().findByType("span").children[0], "analisa.papanAnalisis.pembukaan");
  act(() => trigger().props.onClick());
  const pilihan = view.root.findAllByProps({ role: "option" });
  assert.equal(pilihan.length, 2);
  assert.ok(!pilihan.some((node) => node.findAllByType("span").some((span) => span.children.includes("analisa.papanAnalisis.pilihDatabase"))));
  act(() => trigger().props.onClick());
  // Isi pembukaan dirender menggantikan tabel langkah/partai lokal
  const isi = view.root.findByProps({ "data-uji": "database-pembukaan" });
  assert.ok(isi);
  assert.ok(view.root.findAllByType("span").some((span) => span.children.includes("Sicilian Defense")));
  assert.ok(view.root.findAllByType("span").some((span) => span.children.includes("B20")));
  // Posisi awal tidak mengaku sebagai calon garis terpanjang atau statistiknya.
  assert.equal(view.root.findAllByProps({ "data-uji": "pembukaan-posisi" }).length, 0);
  assert.ok(!view.root.findAllByType("p").some((p) => /Ø/.test(p.children.join(""))));
  // Klik garis membuka tab analisis baru berisi PGN garis buku
  const tombolGaris = view.root.findAll((node) => typeof node.type === "function" && node.props.label === "analisa.papanAnalisis.pembukaanBuka").map((node) => node.findByType("button"));
  assert.equal(tombolGaris.length, 2);
  act(() => tombolGaris[0].props.onClick());
  assert.equal(dibuka.length, 1);
  assert.match(dibuka[0], /\[Event "Sicilian Defense \(B20\)"\]/);
  assert.match(dibuka[0], /1\.e4 c5/);
  act(() => view.unmount());
});

test("konsol engine di strip Pengaturan: lines/hash fungsional, threads terkunci", async (t) => {
  const asli = globalThis.document;
  globalThis.document = { addEventListener() {}, removeEventListener() {} };
  t.after(() => { if (asli === undefined) delete globalThis.document; else globalThis.document = asli; });
  const { KonteksMesin } = muat("src/modul/sesi/mesin.js");
  const calls = [];
  const mesin = {
    status: "siap",
    idEngine: "stockfish-19-lite",
    opsi: { threads: 1, hash: 64, multiPv: 3, mode: "kedalaman" },
    ubahOpsi: (u) => calls.push(u),
    ambilMesin: () => ({
      engine: {
        setop() {},
        cari: async () => ({
          info: { kedalaman: 16, cp: 34, mate: null, pv: ["e2e4"] },
          daftarPv: [{ peringkat: 1, cp: 34, mate: null, pv: ["e2e4", "e7e5"] }],
        }),
      },
    }),
  };
  let view;
  act(() => {
    view = TestRenderer.create(
      React.createElement(KonteksMesin.Provider, { value: mesin }, React.createElement(PapanAnalisis, { aktif: true })),
    );
  });
  await act(async () => { await new Promise((selesai) => setTimeout(selesai, 300)); });
  const tombolPengaturan = view.root.findAllByType("button").find((n) => n.props["aria-label"] === "analisa.papanAnalisis.pengaturanEngine");
  act(() => tombolPengaturan.props.onClick());
  assert.equal(view.root.findByProps({ "data-uji": "pengaturan-mesin-panel" }).findByType("h3").children[0], "analisa.papanAnalisis.pengaturanEngine");
  const grup = (label) => view.root.findAllByProps({ role: "group", "aria-label": label })[0];
  // Number of lines: 5 sel, aktif = multiPv dari opsi (3); klik 5 → ubahOpsi multiPv 5.
  const tombolBaris = grup("analisa.papanAnalisis.baris").findAllByType("button");
  assert.equal(tombolBaris.length, 5);
  assert.equal(tombolBaris[2].props["aria-pressed"], true);
  act(() => tombolBaris[4].props.onClick());
  assert.deepEqual(calls.at(-1), { multiPv: 5 });
  // Number of threads: terkunci di 1; semua sel disabled + judul lock.
  const tombolUtas = grup("analisa.papanAnalisis.utas").findAllByType("button");
  assert.equal(tombolUtas.length, 2);
  assert.equal(tombolUtas[0].props["aria-pressed"], true);
  assert.equal(tombolUtas[0].props.disabled, true);
  assert.equal(tombolUtas[1].props.disabled, true);
  assert.equal(tombolUtas[1].props.title, undefined);
  const tooltipUtas = grup("analisa.papanAnalisis.utas").findAll((n) => typeof n.type === "function" && n.props.label === "analisa.papanAnalisis.utasTerkunci");
  assert.equal(tooltipUtas.length, 2);
  // Size of Hash: drag mengubah tampilan tapi belum commit; lepas → commit sekali.
  const slider = view.root.findByProps({ type: "range", "aria-label": "analisa.papanAnalisis.hash" });
  assert.equal(slider.props.value, 64);
  assert.equal(slider.props.step, 16);
  act(() => slider.props.onChange({ target: { value: "96" } }));
  assert.notDeepEqual(calls.at(-1), { hash: 96 });
  act(() => slider.props.onPointerUp());
  assert.deepEqual(calls.at(-1), { hash: 96 });
  // Mode select: kedalaman → waktu memberi movetime default 4000 (bukan node).
  const selectMode = view.root.findByProps({ "aria-label": "analisa.pengaturan.modeCari" });
  assert.equal(selectMode.props["aria-haspopup"], "listbox");
  act(() => selectMode.props.onClick());
  act(() => view.root.findAllByProps({ role: "option" }).find((n) => n.children.some((c) => typeof c !== "string" && c.children?.includes("analisa.pengaturan.modeWaktu"))).props.onClick());
  assert.deepEqual(calls.at(-1), { mode: "waktu", movetime: 4000 });
  act(() => view.unmount());
});

test("pengaturan papan memakai toggle tersegmentasi dan menyimpan preferensi yang benar", (t) => {
  const asli = globalThis.document;
  globalThis.document = { addEventListener() {}, removeEventListener() {} };
  t.after(() => { if (asli === undefined) delete globalThis.document; else globalThis.document = asli; });
  const tulisan = [];
  simpananPengaturan.current = tulisan;
  t.after(() => { simpananPengaturan.current = null; });

  function Aplikasi() {
    const [evaluationBar, setEvaluationBar] = React.useState(true);
    const [engineLine, setEngineLine] = React.useState(true);
    const [suggestionArrow, setSuggestionArrow] = React.useState(true);
    const [moveFeedback, setMoveFeedback] = React.useState(true);
    const [moveBadge, setMoveBadge] = React.useState(true);
    const [replyArrow, setReplyArrow] = React.useState(true);
    const config = {
      boardSounds: [false, pengaturanKosong],
      showEvaluationBar: [evaluationBar, setEvaluationBar],
      showEngineLine: [engineLine, setEngineLine],
      showArrows: [suggestionArrow, setSuggestionArrow],
      tujuanBidak: [moveFeedback, setMoveFeedback],
      showMoveBadge: [moveBadge, setMoveBadge],
      panahBalasan: [replyArrow, setReplyArrow],
    };
    return React.createElement(ConfigContext.Provider, { value: config }, React.createElement(PapanAnalisis, { aktif: false }));
  }

  let view;
  act(() => { view = TestRenderer.create(React.createElement(Aplikasi)); });
  const bukaPengaturan = view.root.findAllByType("button").find((n) => n.props["aria-label"] === "analisa.papanAnalisis.pengaturanEngine");
  act(() => bukaPengaturan.props.onClick());

  const kartuMesin = view.root.findByProps({ "data-uji": "pengaturan-mesin-panel" });
  const kartuPapan = view.root.findByProps({ "data-uji": "pengaturan-papan-panel" });
  assert.match(kartuMesin.props.className, /\bp-3\b/, "kartu Engine memakai inset horizontal 12 px");
  assert.match(kartuPapan.props.className, /\bpx-3\b.*\bpy-5\b/, "isi Pengaturan Papan sejajar horizontal dengan Engine, padding vertikal tetap");

  const sakelar = (kunci) => {
    const grup = view.root.findAllByProps({ role: "group", "aria-label": `analisa.pengaturan.${kunci}` })[0];
    assert.ok(grup, `grup ${kunci} tersedia`);
    assert.match(grup.props.className, /w-\[213\.438px\].*max-w-\[48%\]/, "lebar toggle konsisten dengan kontrol engine dan responsif");
    assert.doesNotMatch(grup.props.className, /h-\[31px\]/, "tinggi mengikuti ukuran alami tombol Engine");
    return grup.findAllByType("button");
  };
  const pengaturan = ["bilahEvaluasi", "barisEngine", "panahSaran", "panahBalasanLawan", "lencanaLangkah", "tujuanBidak"];
  for (const label of pengaturan) {
    const tombol = sakelar(label);
    assert.equal(tombol.length, 2);
    assert.equal(tombol[0].props["data-value"], "off");
    assert.equal(tombol[1].props["data-value"], "on");
    assert.equal(tombol[1].props["aria-pressed"], true, `${label} tetap ON secara bawaan`);
    act(() => tombol[0].props.onClick());
    assert.equal(sakelar(label)[0].props["aria-pressed"], true, `${label} berubah menjadi OFF`);
  }
  assert.deepEqual(tulisan, [
    ["showEvaluationBar", "0"],
    ["showEngineLine", "0"],
    ["showArrows", "0"],
    ["panahBalasan", "0"],
    ["showMoveBadge", "0"],
    ["tujuanBidak", "0"],
  ]);

  const tombolEngine = view.root.findAllByType("button").find((n) => n.children.includes("analisa.papanAnalisis.engine"));
  act(() => tombolEngine.props.onClick());
  assert.equal(view.root.findAllByProps({ "data-uji": "baris-analisis" }).length, 0);
  assert.ok(view.root.findByProps({ role: "status" }).children.includes("analisa.papanAnalisis.garisEngineMati"));
  act(() => view.unmount());
});

test("Info: metadata, PGN dan FEN memperbarui sumber data papan secara atomik", (t) => {
  const asli = globalThis.document;
  globalThis.document = { addEventListener() {}, removeEventListener() {} };
  t.after(() => { if (asli === undefined) delete globalThis.document; else globalThis.document = asli; });
  let view;
  act(() => { view = TestRenderer.create(React.createElement(PapanAnalisis, { aktif: false, pgnAwal: '[White "Alice"]\n[Black "Bob"]\n\n1. e4 e5 *' })); });
  act(() => view.root.findAllByProps({ role: "tab" }).find((n) => n.findAllByType("span").some((s) => s.children.includes("analisa.papanAnalisis.info"))).props.onClick());
  const champ = (nom) => view.root.findByProps({ "aria-label": nom });
  const appliquer = (index) => view.root.findAllByType("button").filter((n) => n.children.includes("analisa.papanAnalisis.perbarui"))[index];
  assert.match(champ("PGN").props.value, /Alice/);
  act(() => view.root.findByProps({ "aria-label": "analisa.papanAnalisis.infoWhite" }).props.onClick());
  const inputNama = view.root.findByProps({ "aria-label": "analisa.papanAnalisis.infoWhite" });
  act(() => inputNama.props.onChange({ target: { value: "Alicia" } }));
  act(() => inputNama.props.onBlur());
  assert.match(champ("PGN").props.value, /Alicia/);
  assert.match(champ("PGN").props.value, /e5/); // full game even at root
  act(() => champ("FEN").props.onChange({ target: { value: "invalid" } }));
  const fenSebelum = view.root.findByType(Board).props.fen;
  act(() => appliquer(0).props.onClick());
  assert.equal(view.root.findByType(Board).props.fen, fenSebelum);
  assert.ok(view.root.findByProps({ role: "alert" }));

  // chess.js accepts this FEN and even offers O-O, although there is no rook.
  const rokadeTanpaBenteng = "4k3/8/8/8/8/8/8/4K3 w K - 0 1";
  assert.ok(new Chess(rokadeTanpaBenteng).moves().includes("O-O"));
  act(() => champ("FEN").props.onChange({ target: { value: rokadeTanpaBenteng } }));
  act(() => appliquer(0).props.onClick());
  assert.equal(view.root.findByType(Board).props.fen, fenSebelum);
  assert.ok(view.root.findByProps({ role: "alert" }));

  act(() => champ("PGN").props.onChange({ target: { value: '[White "Carol"]\n\n1. d4 d5 *' } }));
  act(() => appliquer(1).props.onClick());
  assert.match(champ("PGN").props.value, /Carol/);
  act(() => view.root.findByProps({ "aria-label": "analisa.papanAnalisis.akhir" }).props.onClick());
  assert.equal(new Chess(view.root.findByType(Board).props.fen).get("d5").type, "p");
  act(() => champ("PGN").props.onChange({ target: { value: '1. e4 (1. d4) e5 *' } }));
  act(() => appliquer(1).props.onClick());
  assert.equal(view.root.findByType(Board).props.fen, new Chess().fen(), "jalur utama dimuat dari akar, variasi dibuang");
  assert.ok(
    view.root.findAllByProps({ role: "status" }).some((node) => node.children.includes("analisa.papanAnalisis.variasiDibuang")),
    "peringatan variasi tampil eksplisit",
  );
  assert.match(champ("PGN").props.value, /1\. e4 e5/);
  assert.doesNotMatch(champ("PGN").props.value, /d4/);
  act(() => view.root.findByProps({ "aria-label": "analisa.papanAnalisis.akhir" }).props.onClick());
  assert.equal(new Chess(view.root.findByType(Board).props.fen).get("e5").type, "p");
  act(() => champ("FEN").props.onChange({ target: { value: new Chess().fen() } }));
  act(() => appliquer(0).props.onClick());
  assert.equal(view.root.findByType(Board).props.fen, new Chess().fen());
  assert.doesNotMatch(champ("PGN").props.value, /d4/);
  act(() => view.unmount());
});

test("Database: statistik lama tersembunyi saat loading/galat dan coba ulang tersedia", (t) => {
  const asli = globalThis.document;
  const lama = databaseLichessKeadaan;
  globalThis.document = { addEventListener() {}, removeEventListener() {} };
  t.after(() => { if (asli === undefined) delete globalThis.document; else globalThis.document = asli; databaseLichessKeadaan = lama; });
  let retry = 0;
  databaseLichessKeadaan = { status: "cari", galat: "", data: { total: 987654, langkah: [{ san: "e4" }], daftar: [] }, cobaUlang: () => retry++ };
  let view;
  act(() => { view = TestRenderer.create(React.createElement(PapanAnalisis, { aktif: false })); });
  act(() => view.root.findAllByProps({ role: "tab" }).find((n) => n.findAllByType("span").some((s) => s.children.includes("analisa.papanAnalisis.database"))).props.onClick());
  act(() => view.root.findAllByType("button").find((n) => n.children.includes("analisa.papanAnalisis.lichessAll")).props.onClick());
  assert.equal(view.root.findAllByProps({ "data-uji": "database-statistik" }).length, 0);
  assert.equal(view.root.findAllByType("span").some((n) => n.children.join("").replace(/[.,]/g, "").includes("987654")), false);
  databaseLichessKeadaan = { ...databaseLichessKeadaan, status: "galat", galat: "HTTP 429" };
  act(() => view.update(React.createElement(PapanAnalisis, { aktif: false })));
  assert.equal(view.root.findAllByProps({ "data-uji": "database-statistik" }).length, 0);
  assert.ok(view.root.findByProps({ role: "alert" }));
  act(() => view.root.findAllByType("button").find((n) => n.children.includes("analisa.papanAnalisis.databaseCobaUlang")).props.onClick());
  assert.equal(retry, 1);
  act(() => view.unmount());
});

test("Database lokal menampilkan aksi coba ulang setelah worker gagal", (t) => {
  const asli = globalThis.document;
  const stateLokal = databaseLokalKeadaan;
  const aktifLokal = databaseAktif;
  globalThis.document = { addEventListener() {}, removeEventListener() {} };
  let retry = 0;
  databaseLokalKeadaan = { status: "galat", galat: "HTTP 503", cobaUlang: () => retry++ };
  t.after(() => {
    act(() => view.unmount());
    databaseLokalKeadaan = stateLokal;
    databaseAktif = aktifLokal;
    if (asli === undefined) delete globalThis.document; else globalThis.document = asli;
  });
  let view;
  act(() => { view = TestRenderer.create(React.createElement(PapanAnalisis, { aktif: true })); });
  const tab = view.root.findAllByProps({ role: "tab" }).find((node) => node.findAllByType("span").some((span) => span.children.includes("analisa.papanAnalisis.database")));
  act(() => tab.props.onClick());
  act(() => view.root.findByType(PilihRingkas).props.onChange("grandmaster"));
  assert.ok(
    view.root.findByProps({ "data-uji": "database-lokal-cakupan" }).children.includes("analisa.papanAnalisis.databaseLokalCakupan"),
    "cakupan A00+A01 dinyatakan di UI database lokal",
  );
  assert.ok(view.root.findByProps({ role: "alert" }).children.includes("HTTP 503"));
  act(() => view.root.findAllByType("button").find((node) => node.children.includes("analisa.papanAnalisis.databaseCobaUlang")).props.onClick());
  assert.equal(retry, 1);
});

test("Info: metadata ringkas bisa diedit via keyboard, dibatalkan, dan tidak menyimpan placeholder", () => {
  const MetadataPartai = muat("src/halaman/PapanAnalisis/komponen/info/MetadataPartai.jsx").default;
  let headers = {}; let simpan = 0; let view;
  function Wrapper() {
    const [value, setValue] = React.useState({});
    return React.createElement(MetadataPartai, { headers: value, label: (key) => key, onHeaders: (next) => { headers = next; simpan++; setValue(next); } });
  }
  const keydown = (key) => ({ key, preventDefault() {}, stopPropagation() {} });
  act(() => { view = TestRenderer.create(React.createElement(Wrapper)); });
  const field = (key) => view.root.findByProps({ "aria-label": `info${key}` });
  assert.equal(view.root.findAllByType("input").length, 0);
  assert.equal(view.root.findAllByType("button").length, 9);
  for (const key of ["White", "Black", "WhiteElo", "BlackElo", "Event", "Site", "Date", "Round"]) {
    act(() => field(key).props.onClick());
    assert.equal(field(key).props.value, "");
    act(() => field(key).props.onChange({ target: { value: `test ${key}` } }));
    const blur = field(key).props.onBlur;
    act(() => field(key).props.onKeyDown(keydown("Enter")));
    act(() => blur()); // blur after Enter must not commit twice
    assert.equal(headers[key], `test ${key}`);
  }
  assert.equal(simpan, 8);
  act(() => field("White").props.onClick());
  act(() => field("White").props.onChange({ target: { value: "discard" } }));
  const blur = field("White").props.onBlur;
  act(() => field("White").props.onKeyDown(keydown("Escape")));
  act(() => blur());
  assert.equal(headers.White, "test White");
  assert.equal(simpan, 8);
  act(() => field("White").props.onClick());
  act(() => field("White").props.onChange({ target: { value: "" } }));
  act(() => field("White").props.onBlur());
  assert.equal(headers.White, "");
  assert.ok(field("White").children.includes("tidakDiketahui"));
  act(() => field("Result").props.onClick());
  assert.equal(field("Result").props.value, "*");
  act(() => field("Result").props.onChange({ target: { value: "1/2-1/2" } }));
  assert.equal(headers.Result, "1/2-1/2");
  act(() => view.unmount());
});

test("Pengaturan → Langkah mengendalikan pratinjau hover pada notasi Papan Analisis", (t) => {
  const oldDoc = globalThis.document;
  const oldWindow = globalThis.window;
  globalThis.document = { body: {}, addEventListener() {}, removeEventListener() {} };
  globalThis.window = { innerWidth: 640, innerHeight: 640, addEventListener() {}, removeEventListener() {} };
  const Panel = muat("src/halaman/PapanAnalisis/PanelAnalisis.jsx").default;
  const riwayat = riwayatDariPgn("1. e4 e5 *");
  const panelProps = { aktif: true, headers: {}, riwayat, indeks: 0, navigasi() {}, label: (k) => k, labelPenilaian: (k) => k };
  const pohon = (aktif) => React.createElement(ConfigContext.Provider, {
    value: { boardSounds: [false], boardTheme: [0], pieceSet: ["alpha"], previewBoardOnHover: [aktif, () => {}] },
  }, React.createElement(Panel, panelProps));
  let view;
  t.after(() => {
    act(() => view.unmount());
    if (oldDoc === undefined) delete globalThis.document; else globalThis.document = oldDoc;
    if (oldWindow === undefined) delete globalThis.window; else globalThis.window = oldWindow;
  });
  act(() => { view = TestRenderer.create(pohon(false)); });
  const langkah = () => view.root.findAllByType("button").find((b) => typeof b.props.onMouseEnter === "function");
  const popup = () => view.root.findAllByProps({ "data-uji": "pratinjau-notasi" });
  const event = { currentTarget: { getBoundingClientRect: () => ({ left: 80, right: 110, top: 50, bottom: 70, width: 30 }) } };
  act(() => langkah().props.onMouseEnter(event));
  assert.equal(popup().length, 0, "default Pengaturan off menyembunyikan pratinjau");
  act(() => view.update(pohon(true)));
  act(() => langkah().props.onMouseEnter(event));
  assert.equal(popup().length, 1, "mengaktifkan preferensi global memunculkan papan mini");
  act(() => view.update(pohon(false)));
  assert.equal(popup().length, 0, "mematikan preferensi menutup pratinjau yang sedang tampil");
});

test("audit: clipboard denial reports failure instead of copied", async (t) => {
  const oldDoc = globalThis.document;
  const oldNav = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  globalThis.document = { addEventListener() {}, removeEventListener() {} };
  Object.defineProperty(globalThis, "navigator", { configurable: true, value: { clipboard: { writeText: async () => { throw new Error("denied"); } } } });
  let view;
  t.after(() => { act(() => view.unmount()); if (oldDoc === undefined) delete globalThis.document; else globalThis.document = oldDoc; if (oldNav) Object.defineProperty(globalThis, "navigator", oldNav); else delete globalThis.navigator; });
  act(() => { view = TestRenderer.create(React.createElement(PapanAnalisis, { aktif: true })); });
  await act(async () => { await view.root.findByProps({ "aria-label": "analisa.papanAnalisis.bagikan" }).props.onClick(); });
  assert.match(JSON.stringify(view.toJSON()), /analisa.papanAnalisis.salinGagal/);
  assert.doesNotMatch(JSON.stringify(view.toJSON()), /analisa.papanAnalisis.tersalin/);
});

test("audit: FEN draft survives annotation rerenders; board editor resets stale result", (t) => {
  const oldDoc = globalThis.document;
  globalThis.document = { addEventListener() {}, removeEventListener() {} };
  const Panel = muat("src/halaman/PapanAnalisis/PanelAnalisis.jsx").default;
  let view;
  t.after(() => { act(() => view.unmount()); if (oldDoc === undefined) delete globalThis.document; else globalThis.document = oldDoc; });
  act(() => { view = TestRenderer.create(React.createElement(PapanAnalisis, { aktif: false, pgnAwal: '[Result "1-0"]\n\n1. e4 1-0' })); });
  act(() => view.root.findByProps({ "aria-label": "analisa.papanAnalisis.akhir" }).props.onClick());
  act(() => view.root.findAllByProps({ role: "tab" }).find((n) => n.findAllByType("span").some((s) => s.children.includes("analisa.papanAnalisis.info"))).props.onClick());
  act(() => view.root.findByProps({ "aria-label": "FEN" }).props.onChange({ target: { value: "pending FEN draft" } }));
  act(() => view.root.findByType(Panel).props.onUbahLangkah({ komentar: "annotation changed" }));
  assert.equal(view.root.findByProps({ "aria-label": "FEN" }).props.value, "pending FEN draft");
  act(() => view.root.findByType(Panel).props.onMulaiEditor());
  act(() => view.root.findByType(Panel).props.onTeksEditor(new Chess().fen()));
  act(() => view.root.findByType(Panel).props.onTutupEditor());
  assert.equal(view.root.findByType(Board).props.fen, new Chess().fen());
  assert.match(view.root.findByProps({ "aria-label": "PGN" }).props.value, /\[Result "\*"\]/);
});

test("refactor Info: drafts and validation errors survive tab unmount/remount", (t) => {
  const oldDoc = globalThis.document;
  globalThis.document = { addEventListener() {}, removeEventListener() {} };
  let view;
  t.after(() => { act(() => view.unmount()); if (oldDoc === undefined) delete globalThis.document; else globalThis.document = oldDoc; });
  act(() => { view = TestRenderer.create(React.createElement(PapanAnalisis, { aktif: false })); });
  const tab = (key) => view.root.findAllByProps({ role: "tab" }).find((n) => n.findAllByType("span").some((s) => s.children.includes(`analisa.papanAnalisis.${key}`)));
  act(() => tab("info").props.onClick());
  const Info = muat("src/halaman/PapanAnalisis/komponen/info/PanelInfo.jsx").default;
  assert.equal(view.root.findByType(Info).findByType("div").props.className, "flex h-full min-h-[260px] flex-col gap-3 overflow-y-auto p-3");
  act(() => view.root.findByProps({ "aria-label": "FEN" }).props.onChange({ target: { value: "invalid draft FEN" } }));
  act(() => view.root.findByProps({ "aria-label": "PGN" }).props.onChange({ target: { value: "pending PGN draft" } }));
  act(() => view.root.findByType(Info).findAllByType("button").find((n) => n.children.includes("analisa.papanAnalisis.perbarui")).props.onClick());
  assert.ok(view.root.findByProps({ role: "alert" }));
  act(() => tab("database").props.onClick());
  assert.equal(view.root.findAllByType(Info).length, 0);
  act(() => tab("info").props.onClick());
  assert.equal(view.root.findByProps({ "aria-label": "FEN" }).props.value, "invalid draft FEN");
  assert.equal(view.root.findByProps({ "aria-label": "PGN" }).props.value, "pending PGN draft");
  assert.ok(view.root.findByProps({ role: "alert" }));
  assert.equal(view.root.findByType(Board).props.fen, new Chess().fen());
});

test("refactor Info: export filters stay shared with Share outside Info", async (t) => {
  const oldDoc = globalThis.document;
  const oldNav = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  globalThis.document = { addEventListener() {}, removeEventListener() {} };
  let copied; let view;
  Object.defineProperty(globalThis, "navigator", { configurable: true, value: { clipboard: { writeText: async (text) => { copied = text; } } } });
  t.after(() => { act(() => view.unmount()); if (oldDoc === undefined) delete globalThis.document; else globalThis.document = oldDoc; if (oldNav) Object.defineProperty(globalThis, "navigator", oldNav); else delete globalThis.navigator; });
  act(() => { view = TestRenderer.create(React.createElement(PapanAnalisis, { aktif: false, pgnAwal: '1. e4 {shared comment} e5 *' })); });
  const tab = (key) => view.root.findAllByProps({ role: "tab" }).find((n) => n.findAllByType("span").some((s) => s.children.includes(`analisa.papanAnalisis.${key}`)));
  const comments = () => view.root.findAllByType("label").find((n) => n.findAllByType("span").some((s) => s.children.includes("analisa.papanAnalisis.komentar"))).findByType("input");
  act(() => tab("info").props.onClick());
  assert.match(view.root.findByProps({ "aria-label": "PGN" }).props.value, /shared comment/);
  act(() => comments().props.onChange({ target: { checked: false } }));
  act(() => tab("analisis").props.onClick());
  await act(async () => { await view.root.findByProps({ "aria-label": "analisa.papanAnalisis.bagikan" }).props.onClick(); });
  assert.doesNotMatch(copied, /shared comment/);
  assert.match(copied, /e5/);
  act(() => tab("info").props.onClick());
  assert.equal(comments().props.checked, false);
  assert.equal(view.root.findByProps({ "aria-label": "PGN" }).props.value, copied);
});

test("refactor Database: Grandmaster selection, result and page survive view remount", (t) => {
  const oldDoc = globalThis.document;
  const oldState = databaseLokalKeadaan;
  globalThis.document = { addEventListener() {}, removeEventListener() {} };
  let nextPage; let opened;
  databaseLokalKeadaan = {
    status: "siap", halaman: 2, data: { ids: Array.from({ length: 45 }, (_, i) => i), langkah: [] },
    daftar: [{ id: 20, putih: "Local White", hitam: "Local Black", tanggal: "2026", hasil: "1-0" }],
    ubahHalaman: (page) => { nextPage = page; }, buka: (id) => { opened = id; },
  };
  let view;
  t.after(() => { act(() => view.unmount()); databaseLokalKeadaan = oldState; if (oldDoc === undefined) delete globalThis.document; else globalThis.document = oldDoc; });
  act(() => { view = TestRenderer.create(React.createElement(PapanAnalisis, { aktif: true })); });
  const PanelDatabase = muat("src/halaman/PapanAnalisis/komponen/database/PanelDatabase.jsx").default;
  const tab = (key) => view.root.findAllByProps({ role: "tab" }).find((n) => n.findAllByType("span").some((s) => s.children.includes(`analisa.papanAnalisis.${key}`)));
  const button = (key) => view.root.findAllByType("button").find((n) => n.children.includes(`analisa.papanAnalisis.${key}`));
  act(() => tab("database").props.onClick());
  assert.equal(view.root.findByType(PanelDatabase).findByType("div").props.className, "flex h-full min-h-[260px] overflow-hidden");
  act(() => view.root.findByType(PilihRingkas).props.onChange("grandmaster"));
  act(() => button("partai").props.onClick());
  const data = view.root.findByType(PanelDatabase).props.database;
  act(() => tab("info").props.onClick());
  assert.equal(view.root.findAllByType(PanelDatabase).length, 0);
  assert.equal(databaseAktif, true); // preserves existing local-hook lifecycle
  act(() => tab("database").props.onClick());
  assert.equal(view.root.findByType(PilihRingkas).props.nilai, "grandmaster");
  assert.equal(button("partai").props["aria-pressed"], true);
  assert.equal(view.root.findByType(PanelDatabase).props.database, data);
  assert.ok(view.root.findAllByType("span").some((n) => n.children.join("") === "2 / 3"));
  act(() => button("sesudah").props.onClick());
  assert.equal(nextPage, 3);
  act(() => view.root.findAllByType("button").find((n) => n.children.includes("Local White")).props.onClick());
  assert.equal(opened, 20);
  act(() => view.update(React.createElement(PapanAnalisis, { aktif: false })));
  assert.equal(databaseAktif, false, "layar tersembunyi melepaskan worker lokal");
  act(() => view.update(React.createElement(PapanAnalisis, { aktif: true })));
  assert.equal(databaseAktif, true, "worker lokal hanya aktif kembali saat layar terlihat");
});

test("refactor Database: Lichess filters, subtab and token draft keep parent ownership", (t) => {
  const oldDoc = globalThis.document;
  const oldState = databaseLichessKeadaan;
  const oldInput = databaseLichessMasukan;
  globalThis.document = { addEventListener() {}, removeEventListener() {} };
  databaseLichessKeadaan = { status: "siap", galat: "", data: { total: 12, langkah: [], daftar: [{ id: "testgame", putih: "Remote White", hitam: "Remote Black" }] } };
  let view;
  t.after(() => { act(() => view.unmount()); databaseLichessKeadaan = oldState; databaseLichessMasukan = oldInput; if (oldDoc === undefined) delete globalThis.document; else globalThis.document = oldDoc; });
  act(() => { view = TestRenderer.create(React.createElement(PapanAnalisis, { aktif: true })); });
  const PanelDatabase = muat("src/halaman/PapanAnalisis/komponen/database/PanelDatabase.jsx").default;
  const tab = (key) => view.root.findAllByProps({ role: "tab" }).find((n) => n.findAllByType("span").some((s) => s.children.includes(`analisa.papanAnalisis.${key}`)));
  const button = (key) => view.root.findAllByType("button").find((n) => n.children.includes(`analisa.papanAnalisis.${key}`));
  const filter = (key) => view.root.findAllByType(PilihRingkas).find((n) => n.props.ariaLabel === `analisa.papanAnalisis.${key}`);
  act(() => tab("database").props.onClick());
  act(() => button("lichessAll").props.onClick());
  act(() => filter("kecepatan").props.onChange("blitz"));
  act(() => filter("rating").props.onChange("1800"));
  act(() => button("partai").props.onClick());
  const data = view.root.findByType(PanelDatabase).props.databaseLichess;
  act(() => tab("analisis").props.onClick());
  assert.equal(databaseLichessMasukan.aktif, false);
  assert.equal(databaseLichessMasukan.kecepatan, "blitz");
  assert.equal(databaseLichessMasukan.rating, "1800");
  act(() => tab("database").props.onClick());
  assert.equal(databaseLichessMasukan.aktif, true);
  assert.equal(button("lichessAll").props["aria-pressed"], true);
  assert.equal(button("partai").props["aria-pressed"], true);
  assert.equal(filter("kecepatan").props.nilai, "blitz");
  assert.equal(filter("rating").props.nilai, "1800");
  assert.equal(view.root.findByType(PanelDatabase).props.databaseLichess, data);
  assert.ok(view.root.findByProps({ "data-uji": "database-partai" }));
  act(() => button("opsi").props.onClick());
  const input = () => view.root.findByProps({ "aria-label": "analisa.papanAnalisis.tokenLichess" });
  const id = input().props.id;
  act(() => input().props.onChange({ target: { value: "test-only-draft" } }));
  act(() => tab("info").props.onClick());
  act(() => tab("database").props.onClick());
  assert.equal(button("opsi").props["aria-pressed"], true);
  assert.equal(input().props.value, "test-only-draft");
  assert.equal(input().props.id, id);
  act(() => view.update(React.createElement(PapanAnalisis, { aktif: false })));
  assert.equal(databaseLichessMasukan.aktif, false, "permintaan Lichess berhenti ketika panel induk tersembunyi");
  act(() => view.update(React.createElement(PapanAnalisis, { aktif: true })));
  assert.equal(databaseLichessMasukan.aktif, true, "permintaan hanya dilanjutkan saat Database kembali terlihat");
});

test("Anotasi mempertahankan komentar, NAG dan perluasan simbol lintas tab serta langkah", (t) => {
  const dokumen = globalThis.document;
  globalThis.document = { addEventListener() {}, removeEventListener() {} };
  t.after(() => { if (dokumen === undefined) delete globalThis.document; else globalThis.document = dokumen; });
  let view;
  act(() => { view = TestRenderer.create(React.createElement(PapanAnalisis, { aktif: false })); });
  t.after(() => act(() => view.unmount()));
  const tab = (nama) => view.root.findAllByProps({ role: "tab" }).find((n) => n.findAllByType("span").some((s) => s.children.includes(`analisa.papanAnalisis.${nama}`)));
  const tombol = (nama) => view.root.findByProps({ "aria-label": `analisa.papanAnalisis.${nama}` });
  const komentar = () => view.root.findByProps({ "data-uji": "komentar-langkah" });
  act(() => tab("anotasi").props.onClick());
  assert.equal(komentar().props.disabled, true);
  act(() => view.root.findByType(Board).props.onLangkah({ from: "e2", to: "e4" }));
  act(() => komentar().props.onChange({ target: { value: "Catatan e4 belum selesai" } }));
  act(() => tombol("bagus").props.onClick());
  assert.equal(tombol("bagus").props["aria-pressed"], true);
  act(() => tombol("nagTambahan").props.onClick());
  act(() => tombol("nagLanjutan ↑").props.onClick());
  for (const nama of ["database", "info", "analisis", "anotasi"]) act(() => tab(nama).props.onClick());
  assert.equal(komentar().props.value, "Catatan e4 belum selesai");
  assert.equal(tombol("nagTambahan").props["aria-expanded"], true);
  assert.equal(tombol("nagLanjutan ↑").props["aria-pressed"], true);
  act(() => tombol("nagLanjutan ↑").props.onClick());
  assert.equal(tombol("nagLanjutan ↑").props["aria-pressed"], false);
  act(() => view.root.findByType(Board).props.onLangkah({ from: "e7", to: "e5" }));
  assert.equal(komentar().props.value, "");
  act(() => komentar().props.onChange({ target: { value: "Balasan e5" } }));
  const Panel = muat("src/halaman/PapanAnalisis/PanelAnalisis.jsx").default;
  act(() => view.root.findByType(Panel).props.navigasi(1));
  assert.equal(komentar().props.value, "Catatan e4 belum selesai");
  act(() => view.root.findByType(Panel).props.navigasi(2));
  assert.equal(komentar().props.value, "Balasan e5");
});

test("override NAG tidak bocor ke jalur transposisi setelah kelanjutan diganti", (t) => {
  const dokumen = globalThis.document;
  globalThis.document = { addEventListener() {}, removeEventListener() {} };
  t.after(() => { if (dokumen === undefined) delete globalThis.document; else globalThis.document = dokumen; });
  let view;
  act(() => { view = TestRenderer.create(React.createElement(PapanAnalisis, { aktif: false })); });
  t.after(() => act(() => view.unmount()));
  act(() => view.root.findAllByProps({ role: "tab" }).find((n) => n.findAllByType("span").some((s) => s.children.includes("analisa.papanAnalisis.anotasi"))).props.onClick());
  const Panel = muat("src/halaman/PapanAnalisis/PanelAnalisis.jsx").default;
  const langkah = (daftar) => {
    for (const [from, to] of daftar) act(() => view.root.findByType(Board).props.onLangkah({ from, to }));
  };
  langkah([["g1", "f3"], ["b8", "c6"], ["b1", "c3"], ["g8", "f6"]]);
  const posisiA = view.root.findByType(Panel).props.riwayat[4].fen;
  act(() => view.root.findByProps({ "aria-label": "analisa.papanAnalisis.brilian" }).props.onClick());
  assert.equal(view.root.findByType(Panel).props.riwayat[4].nag, "!!");

  act(() => view.root.findByType(Panel).props.navigasi(0));
  langkah([["b1", "c3"], ["g8", "f6"], ["g1", "f3"], ["b8", "c6"]]);
  const posisiB = view.root.findByType(Panel).props.riwayat[4];
  assert.equal(posisiB.fen, posisiA, "dua jalur berbeda mencapai FEN identik pada ply yang sama");
  assert.equal(posisiB.nag, "", "anotasi eksplisit dari kelanjutan yang dibuang tidak diwariskan");
});

test("toolbar Anotasi tetap menyunting komentar kanonis dengan ref seleksi milik induk", (t) => {
  const dokumen = globalThis.document;
  globalThis.document = { addEventListener() {}, removeEventListener() {} };
  t.after(() => { if (dokumen === undefined) delete globalThis.document; else globalThis.document = dokumen; });
  let view;
  act(() => { view = TestRenderer.create(React.createElement(PapanAnalisis, { aktif: false })); });
  t.after(() => act(() => view.unmount()));
  act(() => view.root.findByType(Board).props.onLangkah({ from: "e2", to: "e4" }));
  const tab = () => view.root.findAllByProps({ role: "tab" }).find((n) => n.findAllByType("span").some((s) => s.children.includes("analisa.papanAnalisis.anotasi")));
  act(() => tab().props.onClick());
  const komentar = () => view.root.findByProps({ "data-uji": "komentar-langkah" });
  const tekan = (nama) => act(() => view.root.findByProps({ "aria-label": `analisa.papanAnalisis.${nama}` }).props.onClick());
  act(() => komentar().props.onChange({ target: { value: "pilihan" } }));
  // Renderer has no DOM textarea: existing handlers use the same fallback range.
  tekan("tebal");
  assert.equal(komentar().props.value, "pilihan****");
  tekan("hapusFormat");
  assert.equal(komentar().props.value, "pilihan");
  act(() => komentar().props.onChange({ target: { value: "[pilihan](https://example.test)" } }));
  tekan("lepasTautan");
  assert.equal(komentar().props.value, "pilihan");
  tekan("daftarPoin");
  assert.equal(komentar().props.value, "- pilihan");
});

test("refactor analisis: pencarian live tidak dihentikan atau diulang saat view berganti", async (t) => {
  const dokumen = globalThis.document;
  globalThis.document = { addEventListener() {}, removeEventListener() {} };
  const { KonteksMesin } = muat("src/modul/sesi/mesin.js");
  let cari = 0; let stop = 0;
  const engine = { cari: () => { cari++; return new Promise(() => {}); }, setop: () => { stop++; } };
  const calls = [];
  const mesin = { status: "siap", opsi: { hash: 16 }, ubahOpsi: (p) => calls.push(p), ambilMesin: () => ({ engine }) };
  let view;
  act(() => { view = TestRenderer.create(React.createElement(KonteksMesin.Provider, { value: mesin }, React.createElement(PapanAnalisis, { aktif: true }))); });
  t.after(() => act(() => view.unmount()));
  t.after(() => { if (dokumen === undefined) delete globalThis.document; else globalThis.document = dokumen; });
  act(() => view.root.findAllByType("button").find((n) => n.props["data-status"]).props.onClick());
  await act(async () => { await new Promise((r) => setTimeout(r, 200)); });
  assert.equal(cari, 1);
  const tab = (nama) => view.root.findAllByProps({ role: "tab" }).find((n) => n.findAllByType("span").some((s) => s.children.includes(`analisa.papanAnalisis.${nama}`)));
  const strip = (nama) => view.root.findAllByType("button").find((n) => n.children.includes(`analisa.papanAnalisis.${nama}`));
  act(() => strip("setting").props.onClick());
  const slider = () => view.root.findByProps({ type: "range", "aria-label": "analisa.papanAnalisis.hash" });
  act(() => slider().props.onChange({ target: { value: "96" } }));
  for (const nama of ["info", "database", "anotasi", "analisis"]) act(() => tab(nama).props.onClick());
  assert.equal(slider().props.value, 96);
  assert.deepEqual(calls, []);
  act(() => slider().props.onPointerUp());
  assert.deepEqual(calls, [{ hash: 96 }]);
  assert.equal(strip("log"), undefined);
  act(() => strip("engine").props.onClick());
  await act(async () => { await new Promise((r) => setTimeout(r, 200)); });
  assert.equal(cari, 1);
  assert.equal(stop, 0);
});

test("refactor analisis: worker report tetap berjalan saat Report dan tab analisis unmount", async (t) => {
  const { KonteksMesin } = muat("src/modul/sesi/mesin.js");
  const { useLaporanPapan } = muat("src/halaman/PapanAnalisis/logika/laporan.js");
  const Panel = muat("src/halaman/PapanAnalisis/PanelAnalisis.jsx").default;
  const riwayat = tambahLangkah(posisiAwal(), 0, { from: "e2", to: "e4" }).riwayat;
  let tamat = 0; let cari = 0; let laporan;
  const worker = { mulai: async () => {}, cari: () => { cari++; return new Promise(() => {}); }, tamat: () => { tamat++; } };
  const mesin = { status: "siap", opsi: {} };
  function Harness() {
    laporan = useLaporanPapan({ riwayat, mesin, aktif: true, buatEngine: () => worker });
    return React.createElement(KonteksMesin.Provider, { value: mesin }, React.createElement(Panel, {
      riwayat, indeks: 1, laporan, label: (k) => k, labelPenilaian: (k) => k, navigasi() {}, balik() {},
    }));
  }
  let view;
  act(() => { view = TestRenderer.create(React.createElement(Harness)); });
  t.after(() => act(() => view.unmount()));
  const strip = (nama) => view.root.findAllByType("button").find((n) => n.children.includes(nama));
  const tab = (nama) => view.root.findAllByProps({ role: "tab" }).find((n) => n.findAllByType("span").some((s) => s.children.includes(nama)));
  act(() => strip("report").props.onClick());
  await act(async () => { view.root.findByProps({ "data-uji": "buat-report" }).props.onClick(); await Promise.resolve(); });
  assert.equal(laporan.keadaan.status, "jalan");
  assert.equal(cari, 1);
  const Grafik = muat("src/halaman/PapanAnalisis/komponen/grafikLaporan.jsx").default;
  act(() => view.root.findAllByType("button").find((n) => n.children.includes("WDL")).props.onClick());
  act(() => strip("engine").props.onClick());
  for (const nama of ["info", "anotasi", "database", "analisis"]) act(() => tab(nama).props.onClick());
  act(() => strip("report").props.onClick());
  assert.equal(view.root.findByType(Grafik).props.mode, "wdl");
  assert.equal(laporan.keadaan.status, "jalan");
  assert.equal(view.root.findByProps({ "data-uji": "buat-report" }).props["aria-label"], "batalLaporan");
  const tombolProses = view.root.findByProps({ "data-uji": "buat-report" });
  assert.equal(tombolProses.props["aria-busy"], true);
  assert.ok(tombolProses.findByProps({ "aria-live": "polite" }).children.includes("sedangProses"));
  assert.equal(view.root.findAllByType("p").filter((n) => n.children.includes("progresLaporan")).length, 0);
  assert.equal(cari, 1);
  assert.equal(tamat, 0);
  act(() => view.root.findByProps({ "data-uji": "buat-report" }).props.onClick());
  assert.equal(tamat, 1);
  assert.equal(laporan.keadaan.status, "kosong");
  assert.ok(view.root.findByProps({ "data-uji": "buat-report" }).findByProps({ "aria-live": "polite" }).children.includes("buatReport"));
});

test("refactor Notasi: loncat langkah, batas tombol dan penggantian kelanjutan tetap memakai riwayat papan", (t) => {
  const dokumen = globalThis.document;
  globalThis.document = { addEventListener() {}, removeEventListener() {} };
  let view;
  t.after(() => {
    act(() => view?.unmount());
    if (dokumen === undefined) delete globalThis.document; else globalThis.document = dokumen;
  });
  act(() => { view = TestRenderer.create(React.createElement(PapanAnalisis, { aktif: false })); });
  const tombol = (k) => view.root.findByProps({ "aria-label": `analisa.papanAnalisis.${k}` });
  const tekan = (k) => act(() => tombol(k).props.onClick());
  const papan = () => view.root.findByType(Board);
  for (const k of ["awal", "sebelum", "sesudah", "akhir"]) assert.equal(tombol(k).props.disabled, true);
  for (const [k, glyph] of [["awal", "start"], ["sebelum", "left"], ["sesudah", "right"], ["akhir", "end"]]) {
    assert.equal(tombol(k).findByType("svg").props["data-glyph"], `arrow-chevron-${glyph}`);
  }
  for (const langkah of [{ from: "e2", to: "e4" }, { from: "e7", to: "e5" }, { from: "g1", to: "f3" }]) act(() => papan().props.onLangkah(langkah));
  const akhir = papan().props.fen;
  assert.equal(tombol("akhir").props.disabled, true);
  assert.equal(tombol("awal").props.disabled, false);
  const pilihSan = (san) => act(() => view.root.findAllByType("button").find((n) => n.findAllByType("span").some((s) => s.children.includes(san))).props.onClick());
  const aktif = () => view.root.findByProps({ "aria-current": "step" });
  pilihSan("e4");
  assert.ok(aktif().findAllByType("span").some((s) => s.children.includes("e4")));
  tekan("daftarDuaKolom");
  assert.equal(view.root.findAllByProps({ "data-uji": "notasi-dua-kolom" }).length, 1);
  pilihSan("e5");
  tekan("tampilanPohon");
  assert.equal(tombol("daftarDuaKolom").props["aria-pressed"], false);
  assert.equal(view.root.findAllByProps({ "data-uji": "notasi-pohon" }).length, 1);
  pilihSan("Nf3");
  assert.equal(papan().props.fen, akhir);
  tekan("awal");
  assert.equal(papan().props.fen, new Chess().fen());
  assert.equal(tombol("sebelum").props.disabled, true);
  assert.equal(view.root.findAllByProps({ "aria-current": "step" }).length, 0);
  tekan("sesudah");
  const setelahE4 = papan().props.fen;
  tekan("akhir");
  tekan("sebelum");
  tekan("sebelum");
  assert.equal(papan().props.fen, setelahE4);
  act(() => papan().props.onLangkah({ from: "c7", to: "c5" }));
  const Panel = muat("src/halaman/PapanAnalisis/PanelAnalisis.jsx").default;
  assert.deepEqual(view.root.findByType(Panel).props.riwayat.map((e) => e.san), [null, "e4", "c5"]);
  assert.equal(tombol("akhir").props.disabled, true);
  assert.equal(tombol("tampilanPohon").props["aria-pressed"], true);
});

test("refactor Notasi: pintasan tidak merebut input/tab dan navigasi diblokir dalam editor", (t) => {
  const dokumen = globalThis.document;
  const pendengar = new Set();
  globalThis.document = {
    addEventListener(jenis, fn) { if (jenis === "keydown") pendengar.add(fn); },
    removeEventListener(jenis, fn) { if (jenis === "keydown") pendengar.delete(fn); },
  };
  let view;
  t.after(() => {
    act(() => view?.unmount());
    if (dokumen === undefined) delete globalThis.document; else globalThis.document = dokumen;
  });
  act(() => { view = TestRenderer.create(React.createElement(PapanAnalisis, { aktif: true, pgnAwal: "1. e4 e5 2. Nf3 *" })); });
  const Panel = muat("src/halaman/PapanAnalisis/PanelAnalisis.jsx").default;
  const panel = () => view.root.findByType(Panel);
  let dicegah = 0;
  const tekan = (key, terlindung = false, defaultPrevented = false) => act(() => {
    for (const fn of [...pendengar]) fn({ key, defaultPrevented, target: { closest: () => terlindung }, preventDefault: () => { dicegah++; } });
  });
  tekan("ArrowRight");
  assert.equal(panel().props.indeks, 1);
  tekan("ArrowRight", true); // input/textarea/select/contenteditable/dialog/petak/tablist guard
  tekan("ArrowRight", false, true);
  assert.equal(panel().props.indeks, 1);
  assert.equal(dicegah, 1);
  tekan("ArrowLeft");
  tekan("ArrowLeft");
  assert.equal(panel().props.indeks, 0);
  act(() => panel().props.navigasi(999));
  assert.equal(panel().props.indeks, 3);
  tekan("ArrowRight");
  assert.equal(panel().props.indeks, 3);
  act(() => view.root.findByProps({ "aria-label": "analisa.papanAnalisis.editPosisi" }).props.onClick());
  assert.equal(view.root.findAllByProps({ "aria-label": "analisa.papanAnalisis.navigasi" }).length, 0);
  act(() => panel().props.navigasi(0));
  tekan("ArrowLeft");
  assert.equal(panel().props.indeks, 3);
  act(() => view.root.findByProps({ "aria-label": "analisa.papanAnalisis.tutupEditor" }).props.onClick());
  tekan("ArrowLeft");
  assert.equal(panel().props.indeks, 2);
  act(() => panel().props.navigasi(-999));
  assert.equal(panel().props.indeks, 0);
  act(() => view.update(React.createElement(PapanAnalisis, { aktif: false })));
  tekan("ArrowRight");
  assert.equal(panel().props.indeks, 0);
});

test("toolbar Notasi menyalin PGN dan mereset partai tanpa menggandakan state", async (t) => {
  const dokumen = globalThis.document;
  const navigatorAsli = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  globalThis.document = { addEventListener() {}, removeEventListener() {} };
  let salinan; let view;
  Object.defineProperty(globalThis, "navigator", { configurable: true, value: { clipboard: { writeText: async (teks) => { salinan = teks; } } } });
  t.after(() => {
    act(() => view?.unmount());
    if (dokumen === undefined) delete globalThis.document; else globalThis.document = dokumen;
    if (navigatorAsli) Object.defineProperty(globalThis, "navigator", navigatorAsli); else delete globalThis.navigator;
  });
  act(() => { view = TestRenderer.create(React.createElement(PapanAnalisis, { aktif: false, pgnAwal: '[White "Uji"]\n\n1. e4 e5 *' })); });
  const Notasi = muat("src/halaman/PapanAnalisis/komponen/notasi/PanelNotasi.jsx").default;
  const tombol = (k) => view.root.findByType(Notasi).findByProps({ "aria-label": `analisa.papanAnalisis.${k}` });
  assert.equal(view.root.findAllByProps({ "aria-label": "analisa.papanAnalisis.opsiLain" }).length, 0);
  const tooltipToolbar = view.root.findByType(Notasi).findAll((n) => typeof n.type === "function" && ["right", "top"].includes(n.props.side) && n.props.label);
  assert.equal(tooltipToolbar.length, 6);
  const headerAksi = view.root.findByProps({ "data-uji": "notasi-aksi-header" });
  assert.match(headerAksi.props.className, /shrink-0/);
  assert.match(headerAksi.props.className, /max-w-full/);
  assert.match(view.root.findByProps({ "data-uji": "judul-notasi" }).props.className, /min-w-0 flex-1 truncate/);
  const toolbarKiri = view.root.findAllByType("div").find((n) => n.props.className?.includes("papan-notasi-toolbar"));
  for (const kunci of ["ambilSnapshot", "simpanPgn", "salinPgn"]) {
    assert.equal(headerAksi.findAllByProps({ "aria-label": `analisa.papanAnalisis.${kunci}` }).length, 1);
    assert.equal(toolbarKiri.findAllByProps({ "aria-label": `analisa.papanAnalisis.${kunci}` }).length, 0);
  }
  assert.equal(headerAksi.findAllByProps({ "aria-label": "analisa.papanAnalisis.tandaiLangkah" }).length, 0);
  const PanelEngine = muat("src/halaman/PapanAnalisis/komponen/analisis/PanelEngine.jsx").default;
  assert.equal(view.root.findByType(PanelEngine).findAllByProps({ "aria-label": "analisa.papanAnalisis.tandaiLangkah" }).length, 1);
  for (const kunci of ["editPosisi", "resetPapan", "balik"]) {
    assert.equal(toolbarKiri.findAllByProps({ "aria-label": `analisa.papanAnalisis.${kunci}` }).length, 1);
  }
  for (const tooltip of tooltipToolbar) {
    const button = tooltip.findByType("button");
    assert.equal(button.props.title, undefined);
    assert.equal(button.props["aria-label"], tooltip.props.label);
  }
  await act(async () => { await tombol("salinPgn").props.onClick(); });
  assert.match(salinan, /e4 e5/);
  assert.match(salinan, /White "Uji"/);
  act(() => tombol("resetPapan").props.onClick());
  const Panel = muat("src/halaman/PapanAnalisis/PanelAnalisis.jsx").default;
  assert.equal(view.root.findByType(Panel).props.indeks, 0);
  assert.equal(view.root.findByType(Panel).props.riwayat.length, 1);
  assert.deepEqual(view.root.findByType(Panel).props.headers, {});
  assert.equal(view.root.findByType(Board).props.fen, new Chess().fen());
  for (const k of ["awal", "sebelum", "sesudah", "akhir"]) assert.equal(tombol(k).props.disabled, true);
});


test("Papan Analisis hanya mempertahankan title native pada grafik CP/WDL", async () => {
  const { readdirSync, readFileSync } = await import("node:fs");
  const ts = await import("typescript");
  const akar = new URL("../src/halaman/PapanAnalisis/", import.meta.url);
  const native = [];
  function periksa(folder) {
    for (const entri of readdirSync(folder, { withFileTypes: true })) {
      const url = new URL(entri.name + (entri.isDirectory() ? "/" : ""), folder);
      if (entri.isDirectory()) { periksa(url); continue; }
      if (!entri.name.endsWith(".jsx")) continue;
      const source = ts.createSourceFile(url.pathname, readFileSync(url, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.JSX);
      function kunjungi(node) {
        if (ts.isJsxAttribute(node) && node.name.getText(source) === "title") native.push(entri.name);
        ts.forEachChild(node, kunjungi);
      }
      kunjungi(source);
    }
  }
  periksa(akar);
  assert.deepEqual(native, ["grafikLaporan.jsx"]);
});

test("kartu Engine memakai ruang tetap dengan hasil scroll dan kontrol bawah terpisah", () => {
  const Engine = muat("src/halaman/PapanAnalisis/komponen/analisis/PanelEngine.jsx").default;
  const props = {
    label: (k) => k, engineLabel: "Stockfish", DAFTAR_ENGINE: [],
    gaya: { kartu: "kartu", ikon: "ikon", tombol: "tombol" },
  };
  let view;
  try {
    for (const jumlah of [0, 1, 80]) {
      const analisa = { kedalaman: 12, baris: Array.from({ length: jumlah }, (_, i) => ({ peringkat: i + 1, teks: "1. e4 e5", langkah: "e4", nilaiCp: i })) };
      act(() => {
        const element = React.createElement(Engine, { ...props, analisa, daftarEngine: jumlah === 80 });
        if (view) view.update(element); else view = TestRenderer.create(element);
      });
      assert.match(view.root.findByProps({ "data-uji": "panel-engine-stabil" }).props.className, /flex-1/);
      assert.match(view.root.findByProps({ "data-uji": "kartu-engine" }).props.className, /min-h-0 flex-1 flex-col/);
      assert.match(view.root.findByProps({ "data-uji": "engine-kontrol-bawah" }).props.className, /shrink-0/);
      if (jumlah) assert.match(view.root.findByProps({ "data-uji": "baris-analisis" }).props.className, /flex-1 overflow-y-auto/);
      if (jumlah === 1) {
        const sel = view.root.findByType("tbody").findByType("tr").findAllByType("td");
        const tombolLangkah = sel[1].findByType("button");
        assert.ok(tombolLangkah.props.className.includes("w-[5.5rem]") && tombolLangkah.props.className.includes("justify-center"), "kelompok langkah tetap berada di tengah sel");
        assert.ok(tombolLangkah.findAllByType("span")[0].props.className.includes("w-[5.5rem]"));
        const teksLangkah = tombolLangkah.findAllByType("span").find((node) => node.children.includes("e4"));
        assert.ok(teksLangkah.props.className.includes("w-[3.75rem]") && teksLangkah.props.className.includes("text-center"));
        assert.doesNotMatch(sel[3].props.className ?? "", /text-left/, "kolom balasan tetap mewarisi perataan tengah tabel");
        assert.ok(sel[3].findAllByType("span")[0].props.className.includes("w-[5.5rem]"));
        const teksBalasan = sel[3].findAllByType("span").find((node) => node.children.includes("—"));
        assert.ok(teksBalasan.props.className.includes("w-[3.75rem]") && teksBalasan.props.className.includes("text-center"));
      }
      if (jumlah === 80) assert.match(view.root.findByProps({ role: "menu" }).props.className, /absolute.*bottom-full/);
    }
  } finally { if (view) act(() => view.unmount()); }
});


test("Report menyiapkan worker tidak menyalakan sakelar atau pencarian Papan Analisis", async (t) => {
  const asli = globalThis.document;
  globalThis.document = { addEventListener() {}, removeEventListener() {} };
  t.after(() => { if (asli === undefined) delete globalThis.document; else globalThis.document = asli; });
  const { KonteksMesin } = muat("src/modul/sesi/mesin.js");
  let cari = 0, matikan = 0;
  const engine = { cari: async () => { cari++; return { info: { cp: 0 }, daftarPv: [] }; }, setop() {} };
  const mesin = { status: "mati", opsi: {}, ambilMesin: () => ({ engine }), matikan: () => matikan++ };
  const pohon = (aktif) => React.createElement(KonteksMesin.Provider, { value: { ...mesin } }, React.createElement(PapanAnalisis, { aktif }));
  let view;
  act(() => { view = TestRenderer.create(pohon(true)); });
  const tombol = () => view.root.findAllByType("button").find((n) => n.props["data-status"]);
  mesin.status = "siap"; // Report menggunakan worker bersama.
  act(() => view.update(pohon(false)));
  act(() => view.update(pohon(true)));
  await act(async () => { await new Promise((r) => setTimeout(r, 240)); });
  assert.equal(tombol().props["aria-pressed"], false);
  assert.equal(tombol().props["data-status"], "mati");
  assert.equal(cari, 0, "termasuk pencarian seluruh langkah PeshkaChess tidak dimulai");
  act(() => tombol().props.onClick());
  await act(async () => { await new Promise((r) => setTimeout(r, 240)); });
  assert.equal(tombol().props["aria-pressed"], true);
  assert.ok(cari > 0);
  act(() => tombol().props.onClick());
  assert.equal(tombol().props["aria-pressed"], false);
  assert.equal(matikan, 0);
  const sebelum = cari;
  act(() => view.update(pohon(false)));
  act(() => view.update(pohon(true)));
  await act(async () => { await new Promise((r) => setTimeout(r, 240)); });
  assert.equal(cari, sebelum);
  act(() => view.unmount());
});
