import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const { act } = TestRenderer;
const Board = () => null;
const Context = React.createContext({ boardSounds: [true] });
const ikon = () => null;
const IkonMagnifierChecker = buatPemuatJsx()("src/components/svg/ikon/IkonMagnifierChecker.jsx").default;
const IkonKlasifikasiLangkah = buatPemuatJsx()("src/components/svg/ikon/IkonKlasifikasiLangkah.jsx").default;
const bunyi = [];
const ikonNavigasi = {
  IkonAwalPartai: buatPemuatJsx()("src/components/svg/navigasi/IkonAwalPartai.jsx").default,
  IkonLangkahMundur: buatPemuatJsx()("src/components/svg/navigasi/IkonLangkahMundur.jsx").default,
  IkonLangkahMaju: buatPemuatJsx()("src/components/svg/navigasi/IkonLangkahMaju.jsx").default,
  IkonAkhirPartai: buatPemuatJsx()("src/components/svg/navigasi/IkonAkhirPartai.jsx").default,
};
const muat = buatPemuatJsx({
  "src/halaman/PapanAnalisis/logika/useNamaPembukaan.js": { default: () => "" },
  "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children },
  "src/halaman/TekaTeki/papan/papanTekaTeki.jsx": { default: Board },
  "src/components/svg/index.js": { ...ikonNavigasi, IkonJeda: ikon, IkonResetPapan: IkonMagnifierChecker, IkonMagnifierChecker, IkonKlasifikasiLangkah, IkonBalikPapan: ikon, IkonHandPawn: ikon, IkonClipboard: buatPemuatJsx()("src/components/svg/ikon/IkonClipboard.jsx").default, IkonDocumentBookPawn: ikon, PieceSVG: ikon },
  "src/components/ui/index.js": { PilihRingkas: ikon, PanelLayar: ({ children }) => React.createElement("section", null, children) },
  "src/lib/i18n.jsx": { useI18n: () => ({ t: (key) => key }) },
  "src/modul/sesi/preferensi.js": { ConfigContext: Context, boardThemes: [{ white: "white", black: "black", highlight: "yellow" }] },
  "src/lib/suara.js": { mainkanSuaraLangkah: () => {}, mainkanSuara: (nama) => bunyi.push(nama), SUARA: { mulai: "game-start", selesai: "game-end" } },
  "src/halaman/PapanAnalisis/database/useDatabaseLokal.js": { useDatabaseLokal: () => ({ status: "kosong" }) },
}, {
  "react-dom": { createPortal: (node) => node },
  recharts: Object.fromEntries(["Area", "AreaChart", "ResponsiveContainer", "XAxis", "YAxis"].map((k) => [k, ikon])),
  "lucide-react": Object.fromEntries(["ArrowDownUp", "Camera", "ChevronDown", "ChevronLeft", "ChevronRight", "ChevronsLeft", "ChevronsRight", "Copy", "Database", "Eye", "FileText", "GripVertical", "Info", "List", "Pin", "Play", "RefreshCw", "RotateCcw", "Save", "Search", "Settings", "Share2", "SquarePen", "Target", "Terminal", "X"].map((k) => [k, ikon])),
});
const Papan = muat("src/halaman/PapanAnalisis/PapanAnalisis.jsx").default;

function buatPapan(t, pgnAwal, aktif = false, nyala = true) {
  const documentAsli = globalThis.document;
  globalThis.document = { addEventListener() {}, removeEventListener() {} };
  t.after(() => { if (documentAsli === undefined) delete globalThis.document; else globalThis.document = documentAsli; });
  let view;
  act(() => { view = TestRenderer.create(React.createElement(Context.Provider, { value: { boardSounds: [nyala] } }, React.createElement(Papan, { aktif, pgnAwal }))); });
  return view;
}
const klik = (view, nama) => act(() => view.root.findByProps({ "aria-label": `analisa.papanAnalisis.${nama}` }).props.onClick());
const cariHasil = (view) => view.root.findAll((n) => n.props?.["data-uji"] === "hasil-papan");
const cariPeraturan = (view) => view.root.findAll((n) => n.props?.["data-uji"] === "peraturan-papan");
const teksSemua = (view) => view.root.findAll(() => true).flatMap((n) => [n.children].flat()).filter((c) => typeof c === "string");

test("tab Analisis dan tombol Laporan memakai SVG magnifier-checker berukuran 16 px", (t) => {
  const view = buatPapan(t, "1. e4 *");
  t.after(() => act(() => view.unmount()));
  const tabAnalisis = view.root.findAllByProps({ role: "tab" }).find((n) => n.props.id.endsWith("-analisis"));
  const ikonTab = tabAnalisis.findByType("svg");
  assert.equal(ikonTab.props["data-glyph"], "tool-magnifier-checker-1");
  assert.equal(ikonTab.props.width, 16);
  assert.equal(ikonTab.props.height, 16);
  const tombolStripReport = view.root.findAllByType("button").find((n) => n.children.some((c) => typeof c === "string" && c.endsWith(".report")));
  act(() => tombolStripReport.props.onClick());
  const ikonLaporan = view.root.findByProps({ "data-uji": "buat-report" }).findByType("svg");
  assert.equal(ikonLaporan.props["data-glyph"], "tool-magnifier-checker-1");
  assert.equal(ikonLaporan.props.width, 16);
  assert.equal(ikonLaporan.props.height, 16);
  const statistik = view.root.findByProps({ "data-uji": "statistik-nag" });
  const ikonStatistik = statistik.findAllByType(IkonKlasifikasiLangkah);
  assert.equal(ikonStatistik.length, 11);
  assert.equal(statistik.findAllByType("image").length, ikonStatistik.length);
  assert.equal(ikonStatistik[0].props.kategori, "brilliant");
  assert.equal(ikonStatistik[0].findByType("svg").props["aria-label"], ikonStatistik[0].props.label);
});

test("skakmat: note bawah menampilkan skor dan label hasil, tanpa kotak peraturan", (t) => {
  const view = buatPapan(t, "1. f3 e5 2. g4 Qh4#");
  klik(view, "akhir");
  assert.equal(cariPeraturan(view).length, 0);
  const hasil = cariHasil(view);
  assert.equal(hasil.length, 1);
  const isi = teksSemua(view).join(" ");
  assert.ok(isi.includes("0-1"));
  assert.ok(isi.includes("analisa.papanAnalisis.menangHitam"));
  assert.equal(isi.toLowerCase().includes("klaim"), false);
  act(() => view.unmount());
});

test("skakmat: label hasil tidak tampil di posisi sebelum akhir", (t) => {
  const view = buatPapan(t, "1. f3 e5 2. g4 Qh4#");
  assert.equal(cariHasil(view).length, 0);
  klik(view, "awal");
  assert.equal(cariHasil(view).length, 0);
  act(() => view.unmount());
});

test("draw otomatis lima kali pengulangan menampilkan 1/2-1/2 dan Seri", (t) => {
  const view = buatPapan(t, "1. Nf3 Nf6 2. Ng1 Ng8 3. Nf3 Nf6 4. Ng1 Ng8 5. Nf3 Nf6 6. Ng1 Ng8 7. Nf3 Nf6 8. Ng1 Ng8");
  klik(view, "akhir");
  const isi = teksSemua(view).join(" ");
  assert.equal(cariPeraturan(view).length, 0);
  assert.equal(cariHasil(view).length, 1);
  assert.ok(isi.includes("1/2-1/2"));
  assert.ok(isi.includes("analisa.papanAnalisis.seri"));
  assert.equal(isi.toLowerCase().includes("klaim"), false);
  act(() => view.unmount());
});

test("hak klaim tiga kali pengulangan tidak otomatis mencatat hasil di mode analisis", (t) => {
  const view = buatPapan(t, "1. Nf3 Nf6 2. Ng1 Ng8 3. Nf3 Nf6 4. Ng1 Ng8 5. Nf3 Nf6");
  klik(view, "akhir");
  assert.equal(cariPeraturan(view).length, 0);
  assert.equal(cariHasil(view).length, 0);
  assert.equal(view.root.findAllByProps({ "data-uji": "klaim-draw-papan" }).length, 0);
  assert.equal(teksSemua(view).join(" ").toLowerCase().includes("klaim"), false);
  act(() => view.unmount());
});

test("permainan yang belum berakhir tidak menampilkan hasil", (t) => {
  const view = buatPapan(t, "1. Nf3 Nf6 2. Ng1 Ng8 *");
  assert.equal(cariHasil(view).length, 0);
  act(() => view.unmount());
});


test("bunyi game-end untuk skakmat dan remis otomatis, sekali walau dinavigasi kembali", (t) => {
  for (const pgn of ["1. f3 e5 2. g4 Qh4#", "1. Nf3 Nf6 2. Ng1 Ng8 3. Nf3 Nf6 4. Ng1 Ng8 5. Nf3 Nf6 6. Ng1 Ng8 7. Nf3 Nf6 8. Ng1 Ng8"]) {
    bunyi.length = 0;
    const view = buatPapan(t, pgn, true);
    assert.deepEqual(bunyi, ["game-start"]);
    klik(view, "akhir");
    assert.deepEqual(bunyi, ["game-start", "game-end"]);
    klik(view, "awal");
    klik(view, "akhir");
    assert.equal(bunyi.filter((n) => n === "game-end").length, 1);
    act(() => view.unmount());
  }
});

test("game-end tidak berbunyi pada remis yang belum diklaim atau saat mute", (t) => {
  for (const [pgn, nyala] of [["1. Nf3 Nf6 2. Ng1 Ng8 3. Nf3 Nf6 4. Ng1 Ng8", true], ["1. f3 e5 2. g4 Qh4#", false]]) {
    bunyi.length = 0;
    const view = buatPapan(t, pgn, true, nyala);
    klik(view, "akhir");
    assert.ok(!bunyi.includes("game-end"));
    act(() => view.unmount());
  }
});
