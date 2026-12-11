import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const { act } = TestRenderer;
const Board = () => null;
const Context = React.createContext({ boardSounds: [true] });
const ikon = () => null;
const ikonNavigasi = {
  IkonAwalPartai: buatPemuatJsx()("src/components/svg/navigasi/IkonAwalPartai.jsx").default,
  IkonLangkahMundur: buatPemuatJsx()("src/components/svg/navigasi/IkonLangkahMundur.jsx").default,
  IkonLangkahMaju: buatPemuatJsx()("src/components/svg/navigasi/IkonLangkahMaju.jsx").default,
  IkonAkhirPartai: buatPemuatJsx()("src/components/svg/navigasi/IkonAkhirPartai.jsx").default,
};
const muat = buatPemuatJsx({
  "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children },
  "src/halaman/TekaTeki/papan/papanTekaTeki.jsx": { default: Board },
  "src/components/svg/index.js": { ...ikonNavigasi, IkonJeda: ikon, PieceSVG: ikon },
  "src/components/ui/index.js": { PilihRingkas: ikon, PanelLayar: ({ children }) => React.createElement("section", null, children) },
  "src/lib/i18n.jsx": { useI18n: () => ({ t: (key) => key }) },
  "src/modul/sesi/preferensi.js": { ConfigContext: Context },
  "src/lib/suara.js": { mainkanSuaraLangkah: () => {} },
  "src/halaman/PapanAnalisis/database/useDatabaseLokal.js": { useDatabaseLokal: () => ({ status: "kosong" }) },
}, {
  recharts: Object.fromEntries(["Area", "AreaChart", "ResponsiveContainer", "XAxis", "YAxis"].map((k) => [k, ikon])),
  "lucide-react": Object.fromEntries(["ArrowDownUp", "Camera", "ChevronDown", "ChevronLeft", "ChevronRight", "ChevronsLeft", "ChevronsRight", "Copy", "Database", "Eye", "FileText", "GripVertical", "Info", "List", "Pin", "Play", "RefreshCw", "RotateCcw", "Save", "Search", "Settings", "Share2", "SquarePen", "Target", "Terminal", "X"].map((k) => [k, ikon])),
});
const Papan = muat("src/halaman/PapanAnalisis/PapanAnalisis.jsx").default;

function buatPapan(t, pgnAwal) {
  const documentAsli = globalThis.document;
  globalThis.document = { addEventListener() {}, removeEventListener() {} };
  t.after(() => { if (documentAsli === undefined) delete globalThis.document; else globalThis.document = documentAsli; });
  let view;
  act(() => { view = TestRenderer.create(React.createElement(Papan, { aktif: false, pgnAwal })); });
  return view;
}
const klik = (view, nama) => act(() => view.root.findByProps({ "aria-label": `analisa.papanAnalisis.${nama}` }).props.onClick());
const cariHasil = (view) => view.root.findAll((n) => n.props?.["data-uji"] === "hasil-papan");
const cariPeraturan = (view) => view.root.findAll((n) => n.props?.["data-uji"] === "peraturan-papan");
const teksSemua = (view) => view.root.findAll(() => true).flatMap((n) => [n.children].flat()).filter((c) => typeof c === "string");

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

test("tiga kali pengulangan belum bisa diklaim bukan hasil seri", (t) => {
  const view = buatPapan(t, "1. Nf3 Nf6 2. Ng1 Ng8 3. Nf3 Nf6 4. Ng1 Ng8 5. Nf3 Nf6");
  klik(view, "akhir");
  assert.equal(cariPeraturan(view).length, 0);
  assert.equal(cariHasil(view).length, 0);
  act(() => view.unmount());
});

test("permainan yang belum berakhir tidak menampilkan hasil", (t) => {
  const view = buatPapan(t, "1. Nf3 Nf6 2. Ng1 Ng8 *");
  assert.equal(cariHasil(view).length, 0);
  act(() => view.unmount());
});
