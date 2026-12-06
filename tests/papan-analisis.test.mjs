import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import TestRenderer from "react-test-renderer";
import { Chess } from "chess.js";
import { posisiAwal, tambahLangkah, pgnPadaPosisi } from "../src/halaman/PapanAnalisis/posisi.js";
import { sesiBaru, perbaruiTab, bacaSesiTab, simpanSesiTab } from "../src/modul/sesi/tabKerja.js";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const { act } = TestRenderer;
const Board = () => null;
const ConfigContext = React.createContext({ boardSounds: [false] });
const muat = buatPemuatJsx({
  "src/halaman/TekaTeki/papan/papanTekaTeki.jsx": { default: Board },
  "src/components/ui/index.js": { PanelLayar: ({ children }) => React.createElement("section", null, children) },
  "src/lib/i18n.jsx": { useI18n: () => ({ t: (key) => key }) },
  "src/modul/sesi/preferensi.js": { ConfigContext },
  "src/lib/suara.js": { mainkanSuaraLangkah: () => {} },
}, { "lucide-react": Object.fromEntries(["ArrowDownUp", "Camera", "ChevronDown", "ChevronLeft", "ChevronRight", "ChevronsLeft", "ChevronsRight", "Copy", "Database", "Eye", "FileText", "GripVertical", "Info", "List", "Pin", "Play", "RefreshCw", "RotateCcw", "Save", "Search", "Settings", "Share2", "SquarePen", "Target", "Terminal", "X"].map((key) => [key, () => null])) });
const PapanAnalisis = muat("src/halaman/PapanAnalisis/PapanAnalisis.jsx").default;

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
  assert.equal(view.root.findAllByType("input").find((node) => node.props.readOnly).props.value, papan().props.fen);
  assert.match(view.root.findByType("pre").children.join(""), /e4/);
  for (const tab of ["database", "anotasi", "analisis"]) {
    act(() => view.root.findAllByProps({ role: "tab" }).find((node) => node.findAllByType("span").some((span) => span.children.includes(`analisa.papanAnalisis.${tab}`))).props.onClick());
    assert.equal(view.root.findAllByProps({ role: "tab" }).find((node) => node.findAllByType("span").some((span) => span.children.includes(`analisa.papanAnalisis.${tab}`))).props["aria-selected"], true);
  }
  act(() => view.unmount());
});
