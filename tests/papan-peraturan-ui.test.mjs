import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const { act } = TestRenderer;
const Board = () => null;
const Context = React.createContext({ boardSounds: [true] });
let suara = 0;
const ikon = () => null;
const muat = buatPemuatJsx({
  "src/halaman/TekaTeki/papan/papanTekaTeki.jsx": { default: Board },
  "src/components/svg/index.js": { IkonJeda: ikon, PieceSVG: ikon },
  "src/components/ui/index.js": { PilihRingkas: ikon, PanelLayar: ({ children }) => React.createElement("section", null, children) },
  "src/lib/i18n.jsx": { useI18n: () => ({ t: (key) => key }) },
  "src/modul/sesi/preferensi.js": { ConfigContext: Context },
  "src/lib/suara.js": { mainkanSuaraLangkah: () => { suara += 1; } },
  "src/halaman/PapanAnalisis/database/useDatabaseLokal.js": { useDatabaseLokal: () => ({ status: "kosong" }) },
}, {
  recharts: Object.fromEntries(["Area", "AreaChart", "ResponsiveContainer", "XAxis", "YAxis"].map((k) => [k, ikon])),
  "lucide-react": Object.fromEntries(["ArrowDownUp", "Camera", "ChevronDown", "ChevronLeft", "ChevronRight", "ChevronsLeft", "ChevronsRight", "Copy", "Database", "Eye", "FileText", "GripVertical", "Info", "List", "Pin", "Play", "RefreshCw", "RotateCcw", "Save", "Search", "Settings", "Share2", "SquarePen", "Target", "Terminal", "X"].map((k) => [k, ikon])),
});
const Papan = muat("src/halaman/PapanAnalisis/PapanAnalisis.jsx").default;

test("klaim dari jalur aktif tampil, tidak bersuara, navigasi dan cabang konsisten", (t) => {
  const documentAsli = globalThis.document;
  globalThis.document = { addEventListener() {}, removeEventListener() {} };
  t.after(() => { if (documentAsli === undefined) delete globalThis.document; else globalThis.document = documentAsli; });
  suara = 0;
  let view;
  act(() => { view = TestRenderer.create(React.createElement(Papan, { aktif: false, pgnAwal: "1. Nf3 Nf6 2. Ng1 Ng8 3. Nf3 Nf6 4. Ng1 Ng8 *" })); });
  const klik = (nama) => act(() => view.root.findByProps({ "aria-label": `analisa.papanAnalisis.${nama}` }).props.onClick());
  const ada = (key) => view.root.findAll((n) => n.type === "p" && n.children.includes(`analisa.papanAnalisis.${key}`)).length > 0;
  klik("akhir");
  assert.ok(ada("klaimTigaKali"));
  const klaim = view.root.findAllByType("button").find((n) => n.children.includes("analisa.papanAnalisis.mintaDraw"));
  assert.ok(klaim);
  const fen = view.root.findByType(Board).props.fen;
  act(() => klaim.props.onClick());
  assert.equal(suara, 0); assert.ok(ada("drawDiklaim"));
  assert.equal(view.root.findByType(Board).props.fen, fen);
  klik("sebelum"); assert.equal(ada("drawDiklaim"), false);
  klik("akhir"); assert.equal(ada("drawDiklaim"), true);
  act(() => view.root.findByType(Board).props.onLangkah({ from: "e2", to: "e4" }));
  assert.equal(suara, 1); assert.equal(ada("drawDiklaim"), false);
  klik("sebelum"); assert.ok(ada("klaimTigaKali"));
  act(() => view.unmount());
});
