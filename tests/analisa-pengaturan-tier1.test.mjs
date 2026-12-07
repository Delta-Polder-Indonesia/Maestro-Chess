import { PapanVisual } from "./bantuPapanVisual.mjs";
import * as geometriBersama from "../src/modul/papan/index.js";
import { HIGHLIGHT_COLORS, PIECES_VALUES } from "../src/halaman/Analisa/komponen/game/data/index.js";
import { muatCoronation } from "./bantuCoronation.mjs";
import { adaptSquare, flipBoard, getCastleRookFromSquare, getCastleRookToSquare, getSquareId, isEven } from "../src/halaman/Analisa/komponen/game/util/index.js";
// Karakterisasi preferensi papan Tier 1 adopsi En Croissant:
// koordinat (no/edge/all), sorot langkah terakhir, auto-promosi menteri,
// dan hapus panah saat klik. Menguji lapisan provider, perilaku papan nyata,
// dan persistensi kontrol pengaturan — tanpa mengubah skor/analisis inti.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { runInThisContext } from "node:vm";
import React from "react";
import TestRenderer from "react-test-renderer";
import { Chess } from "chess.js";
import ts from "typescript";
import * as configContext from "../src/halaman/Analisa/konteks/configKonteks.js";
import { boardThemes } from "../src/halaman/Analisa/komponen/pengaturan/boardThemes.js";
import { deformatSquare, formatSquare } from "../src/halaman/Analisa/mesin/engine.js";
import { analisa } from "../src/lib/terjemahan/id/analisa.js";
import { tekaTeki } from "../src/lib/terjemahan/id/tekaTeki.js";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const require = createRequire(import.meta.url);
const { act } = TestRenderer;
const flush = () => new Promise((resolve) => setImmediate(resolve));
const noop = () => {};
const translate = (key, args = {}) => {
  let value = key.split(".").reduce((node, part) => node?.[part], { analisa, tekaTeki }) ?? key;
  for (const [name, replacement] of Object.entries(args)) value = value.replaceAll(`{${name}}`, replacement);
  return value;
};

/* ----------------------------- Provider ----------------------------- */

function pasangStorage(tes, awal = []) {
  const lama = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const data = new Map(awal);
  const tulisan = [];
  const storage = {
    data, tulisan,
    getItem: (key) => data.get(key) ?? null,
    setItem(key, nilai) { tulisan.push([key, nilai]); data.set(key, String(nilai)); },
  };
  Object.defineProperty(globalThis, "localStorage", { configurable: true, writable: true, value: storage });
  tes.after(() => { if (lama) Object.defineProperty(globalThis, "localStorage", lama); else delete globalThis.localStorage; });
  return storage;
}

function siapkanProvider(tes, children = null) {
  const muat = buatPemuatJsx({
    "src/modul/pekerjaan/index.js": { KUNCI_FITUR: {}, ID_DRAF_IMPOR: "draf:impor", pekerjaan: {}, buatIdDrafImpor: () => "draf:uji" },
  });
  const provider = muat("src/halaman/Analisa/konteks/config.jsx").default;
  const konteks = muat("src/halaman/Analisa/konteks/configKonteks.js");
  const amatan = {};
  let renderer;
  function Probe() { amatan.nilai = React.useContext(konteks.ConfigContext); return null; }
  tes.after(() => { if (renderer) act(() => renderer.unmount()); });
  return {
    amatan, konteks,
    async mount() { await act(async () => { renderer = TestRenderer.create(React.createElement(provider, null, React.createElement(Probe), children)); await flush(); }); },
    get renderer() { return renderer; },
  };
}

test("provider exposes the four Tier 1 defaults that preserve current board behaviour", async (tes) => {
  pasangStorage(tes);
  const config = siapkanProvider(tes);
  await config.mount();
  const nilai = config.amatan.nilai;
  assert.equal(nilai.coordinates[0], "edge");
  assert.equal(nilai.moveHighlight[0], true);
  assert.equal(nilai.autoPromote[0], false);
  assert.equal(nilai.eraseArrowsOnClick[0], true);
  for (const nama of ["coordinates", "moveHighlight", "autoPromote", "eraseArrowsOnClick"]) {
    assert.equal(typeof nilai[nama][1], "function", nama);
  }
});

test("provider validates the coordinate enum and reads the boolean switches from storage", async (tes) => {
  const storage = pasangStorage(tes, [
    ["maestro-analisa-coordinates", "all"],
    ["maestro-analisa-moveHighlight", "0"],
    ["maestro-analisa-autoPromote", "1"],
    ["maestro-analisa-eraseArrowsOnClick", "0"],
  ]);
  const config = siapkanProvider(tes);
  await config.mount();
  const nilai = config.amatan.nilai;
  assert.equal(nilai.coordinates[0], "all");
  assert.equal(nilai.moveHighlight[0], false);
  assert.equal(nilai.autoPromote[0], true);
  assert.equal(nilai.eraseArrowsOnClick[0], false);
  assert.deepEqual(storage.tulisan, []);
});

test("an invalid coordinate value falls back to edge without rewriting storage", async (tes) => {
  const storage = pasangStorage(tes, [["maestro-analisa-coordinates", "diagonal"]]);
  const config = siapkanProvider(tes);
  await config.mount();
  assert.equal(config.amatan.nilai.coordinates[0], "edge");
  assert.deepEqual(storage.tulisan, []);
});

/* --------------------------- Perilaku papan --------------------------- */

const source = readFileSync(new URL("../src/halaman/Analisa/komponen/game/board.jsx", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const dependencies = {
  "./data/index.js": { HIGHLIGHT_COLORS, PIECES_VALUES },
  "./util/index.js": { adaptSquare, flipBoard, getCastleRookFromSquare, getCastleRookToSquare, getSquareId, isEven },
  "../../mesin/engine.js": { deformatSquare, formatSquare },
  "../suaraPapan.js": { buatSuara: () => ({ play: noop }) },
  "../../../../modul/sesi/preferensi.js": { ...configContext, boardThemes },
  "../svg/piece.jsx": { default: () => React.createElement("span", { "data-piece": true }) },
  "../../../../components/chess/index.js": { Arrow: () => null, PapanVisual },
    "../../../../modul/papan/index.js": geometriBersama,
  "../../../../components/svg/index.js": { PieceSVG: () => React.createElement("span", { "data-piece": true }), RatingSVG: () => null, ResultSVG: () => null },
  "../../../../components/ui/index.js": { Gambar: () => null },
  "../../../../lib/asets.js": { berkasPublik: (path) => path },
  "../../../TekaTeki/papan/animasiBidak.js": { GESER_ISEPIC: { durasi: 300, kurva: "ease" } },
  "../../../../lib/suara.js": { aturSuaraAktif: noop, mainkanSuara: noop, suaraLangkah: () => "move-self", aturVolumePengguna: noop, aturKoleksiPengguna: noop },
};
dependencies["./komponen/index.js"] = muatCoronation(dependencies);
const compiledModule = { exports: {} };
runInThisContext(`(function (require, module, exports) {\n${compiled}\n})`)((id) => {
  if (id in dependencies) return dependencies[id];
  if (["react", "react/jsx-runtime", "chess.js"].includes(id)) return require(id);
  throw new Error(`Unexpected dependency: ${id}`);
}, compiledModule, compiledModule.exports);
const Board = compiledModule.exports.default;

function mountPapan(tes, { fen = new Chess().fen(), white = true, move = [], moveRating, preferensi = {}, cleanArrows = noop } = {}) {
  const oldDocument = globalThis.document;
  globalThis.document = { body: { style: {} }, addEventListener() {}, removeEventListener() {} };
  tes.after(() => { if (oldDocument === undefined) delete globalThis.document; else globalThis.document = oldDocument; });
  const calls = [];
  const settings = {
    usedRatings: [preferensi.usedRatings ?? configContext.defaultUsedRatings, noop], highlightByRating: [preferensi.highlightByRating ?? true, noop],
    showArrows: [true, noop], arrowAfterMove: [true, noop], showLegalMoves: [true, noop],
    animateMoves: [true, noop], boardSounds: [false, noop], boardTheme: [0, noop],
    coordinates: [preferensi.coordinates ?? "edge", noop],
    moveHighlight: [preferensi.moveHighlight ?? true, noop],
    autoPromote: [preferensi.autoPromote ?? false, noop],
    eraseArrowsOnClick: [preferensi.eraseArrowsOnClick ?? true, noop],
  };
  let renderer;
  function Harness() {
    const drag = React.useState({ is: false, id: "" });
    return React.createElement(configContext.ConfigContext.Provider, { value: settings }, React.createElement(Board, {
      fen, white, move, moveRating, t: translate, boardSize: 320, forward: true, animation: false, arrows: [],
      drag: drag[0], setDrag: drag[1], setMaterialAdvantage: noop, setPlaying: noop,
      setAnimation: noop, cleanArrows, pushArrow: noop, analyzeMove: (...args) => calls.push(args),
    }));
  }
  act(() => { renderer = TestRenderer.create(React.createElement(Harness), { createNodeMock: (node) => {
    if (node.props.role === "group") return { querySelector: () => ({ focus: noop }), contains: () => false, getBoundingClientRect: () => ({ x: 0, y: 0, left: 0, top: 0, width: 320, height: 320 }) };
    return null;
  } }); });
  const square = (id) => renderer.root.findByProps({ "data-square": id });
  const key = (id, name) => {
    const event = { key: name, prevented: false, stopped: false, preventDefault() { this.prevented = true; }, stopPropagation() { this.stopped = true; } };
    act(() => square(id).props.onKeyDown(event));
    return event;
  };
  const jumlahKelas = (potongan) => renderer.root.findAll((n) => typeof n.props.className === "string" && n.props.className.includes(potongan)).length;
  // Panduan koordinat memakai kelas persis; cincin seret berbagi awalan
  // "absolute top-0" sehingga pencocokan substring akan salah menghitung.
  const jumlahKelasPersis = (kelas) => renderer.root.findAll((n) => n.props.className === kelas).length;
  return { renderer, square, key, calls, jumlahKelas, jumlahKelasPersis };
}

test("auto-promote moves a pawn straight to a queen without opening the picker", (tes) => {
  const app = mountPapan(tes, { fen: "7k/P7/8/8/8/8/8/7K w - - 0 1", preferensi: { autoPromote: true } });
  app.key("a7", "Enter");
  app.key("a8", "Enter");
  assert.deepEqual(app.calls[0][1], { from: "a7", to: "a8", promotion: "q" });
  assert.equal(app.renderer.root.findAllByProps({ "aria-label": "Pilih bidak promosi" }).length, 0);
  act(() => app.renderer.unmount());
});

test("with auto-promote off the promotion picker still opens (default behaviour)", async (tes) => {
  const app = mountPapan(tes, { fen: "7k/P7/8/8/8/8/8/7K w - - 0 1" });
  app.key("a7", "Enter");
  app.key("a8", "Enter");
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); });
  assert.ok(app.renderer.root.findByProps({ "aria-label": "Pilih bidak promosi" }));
  assert.equal(app.calls.length, 0);
  act(() => app.renderer.unmount());
});

test("highlight-last-move toggles the coloured squares of the previous move", (tes) => {
  const move = [formatSquare("e2"), formatSquare("e4")];
  const aktif = mountPapan(tes, { move, preferensi: { moveHighlight: true } });
  assert.equal(aktif.jumlahKelas("z-[10]"), 2);
  act(() => aktif.renderer.unmount());
  const mati = mountPapan(tes, { move, preferensi: { moveHighlight: false } });
  assert.equal(mati.jumlahKelas("z-[10]"), 0);
  act(() => mati.renderer.unmount());
});

test("highlighted move squares retain their identities in both orientations", (tes) => {
  const move = [formatSquare("e2"), formatSquare("e4")];
  for (const white of [true, false]) {
    const app = mountPapan(tes, { white, move, preferensi: { moveHighlight: true } });
    const highlighted = app.renderer.root.findAll((node) => typeof node.props["data-square"] === "string")
      .filter((square) => square.findAll((node) => typeof node.props.className === "string" && node.props.className.includes("z-[10]")).length > 0)
      .map((square) => square.props["data-square"]).sort();
    assert.deepEqual(highlighted, ["e2", "e4"]);
    act(() => app.renderer.unmount());
  }
});

test("rating highlight keeps critical, forced and theme fallback behavior", (tes) => {
  const move = [formatSquare("e2"), formatSquare("e4")];
  const tema = boardThemes[0].highlight;
  const cases = [
    { rating: "critical", usedRatings: { best: true }, expected: "var(--highlightBest)" },
    { rating: "critical", usedRatings: { best: false, critical: true }, expected: tema },
    { rating: "forced", usedRatings: { forced: true }, expected: tema },
    { rating: "great", usedRatings: { great: true }, expected: "var(--highlightGreat)" },
    { rating: "great", usedRatings: { great: false }, expected: tema },
    { rating: "great", usedRatings: { great: true }, highlightByRating: false, expected: tema },
    { rating: "tidak-dikenal", usedRatings: { "tidak-dikenal": true }, expected: tema },
  ];
  for (const { rating, usedRatings, highlightByRating, expected } of cases) {
    const app = mountPapan(tes, { move, moveRating: rating, preferensi: { usedRatings, highlightByRating } });
    for (const id of ["e2", "e4"]) {
      const sorotan = app.square(id).findAll((node) => typeof node.props.className === "string" && node.props.className.includes("z-[10]"));
      assert.equal(sorotan.length, 1);
      assert.equal(sorotan[0].props.style.backgroundColor, expected, rating);
    }
    act(() => app.renderer.unmount());
  }
});

test("erase-arrows-on-click controls whether a left click clears drawn arrows", (tes) => {
  const akarPapan = (app) => app.renderer.root.findAllByProps({ role: "group" }).find((n) => n.props["aria-describedby"]);
  const bersih = [];
  const hidup = mountPapan(tes, { preferensi: { eraseArrowsOnClick: true }, cleanArrows: () => bersih.push("hidup") });
  act(() => akarPapan(hidup).props.onMouseDown({ button: 0, target: { dataset: {} }, preventDefault: noop }));
  assert.deepEqual(bersih, ["hidup"]);
  act(() => hidup.renderer.unmount());
  const mati = mountPapan(tes, { preferensi: { eraseArrowsOnClick: false }, cleanArrows: () => bersih.push("mati") });
  act(() => akarPapan(mati).props.onMouseDown({ button: 0, target: { dataset: {} }, preventDefault: noop }));
  assert.deepEqual(bersih, ["hidup"], "left click must not clear arrows when the switch is off");
  act(() => mati.renderer.unmount());
});

test("coordinate modes render none, edge-only, or every-square guides", (tes) => {
  const tanpa = mountPapan(tes, { preferensi: { coordinates: "no" } });
  assert.equal(tanpa.jumlahKelasPersis("absolute bottom-0"), 0);
  assert.equal(tanpa.jumlahKelasPersis("absolute top-0"), 0);
  act(() => tanpa.renderer.unmount());
  const tepi = mountPapan(tes, { preferensi: { coordinates: "edge" } });
  assert.equal(tepi.jumlahKelasPersis("absolute bottom-0"), 8);
  assert.equal(tepi.jumlahKelasPersis("absolute top-0"), 8);
  act(() => tepi.renderer.unmount());
  const semua = mountPapan(tes, { preferensi: { coordinates: "all" } });
  assert.equal(semua.jumlahKelasPersis("absolute bottom-0"), 64);
  assert.equal(semua.jumlahKelasPersis("absolute top-0"), 64);
  act(() => semua.renderer.unmount());
});

/* ------------------------- Persistensi kontrol ------------------------- */

function pasangDocument(tes) {
  const lama = globalThis.document;
  globalThis.document = { addEventListener() {}, removeEventListener() {} };
  tes.after(() => { if (lama === undefined) delete globalThis.document; else globalThis.document = lama; });
}

function kompilasi(path, dependencies) {
  const filename = new URL(path, import.meta.url);
  const out = ts.transpileModule(readFileSync(filename, "utf8"), {
    fileName: filename.pathname,
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const factory = runInThisContext(`(function (require, module, exports) {\n${out}\n})`);
  const result = { exports: {} };
  factory((id) => {
    if (id === "react" || id === "react/jsx-runtime" || id === "chess.js") return require(id);
    if (id in dependencies) return dependencies[id];
    if (id === "./index.js" && ("./sakelarPengaturan.jsx" in dependencies || "./barisPengaturan.jsx" in dependencies)) return {
      SakelarPengaturan: dependencies["./sakelarPengaturan.jsx"]?.default,
      BarisPengaturan: dependencies["./barisPengaturan.jsx"]?.default,
      PilihTema: dependencies["./pilihTema.jsx"]?.default,
      GeserPengaturan: dependencies["./geserPengaturan.jsx"]?.default,
    };
    if (id === "../../../components/ui/index.js" && "./pilihRingkas.jsx" in dependencies) return { PilihRingkas: dependencies["./pilihRingkas.jsx"].default };
    if (id === "../../../components/svg/index.js" && ("../svg/piece.jsx" in dependencies || "../svg/rating.jsx" in dependencies || "../svg/sound-mute.jsx" in dependencies || "../svg/soundMax.jsx" in dependencies)) return { PieceSVG: dependencies["../svg/piece.jsx"]?.default, RatingSVG: dependencies["../svg/rating.jsx"]?.default, SoundMute: dependencies["../svg/sound-mute.jsx"]?.default, SoundMax: dependencies["../svg/soundMax.jsx"]?.default };
    if (id === "../../../components/chess/index.js" && filename.pathname.endsWith("/bestMoves.jsx") && "../game/board.jsx" in dependencies) return dependencies["../game/board.jsx"];
    if (filename.pathname.includes("/halaman/Pengaturan/komponen/")) {
      const lama = {"../../../modul/sesi/preferensi.js": "../../../../modul/sesi/preferensi.js", "../../../lib/i18n.jsx": "../../../../lib/i18n.jsx", "../../Analisa/komponen/pengaturan/pilihRingkas.jsx": "./pilihRingkas.jsx", "../../../components/chess/index.js": "./setBidak.js", "../../Analisa/komponen/svg/piece.jsx": "../svg/piece.jsx", "../../Analisa/komponen/svg/rating.jsx": "../svg/rating.jsx", "../../Analisa/komponen/svg/soundMax.jsx": "../svg/soundMax.jsx", "../../Analisa/komponen/svg/sound-mute.jsx": "../svg/sound-mute.jsx", "../../Analisa/komponen/game/board.jsx": "../game/board.jsx"}[id];
      if (lama && lama in dependencies) return dependencies[lama];
    }
    throw new Error(`Unexpected dependency: ${id}`);
  }, result, result.exports);
  return result.exports.default;
}

test("the coordinates dropdown and the three switches persist their choices", async (tes) => {
  pasangDocument(tes);
  const tulisan = [];
  const preferensi = { ...configContext, boardThemes, bacaTeks: () => null, tulis: (key, value) => tulisan.push([key, value]) };
  const i18n = { useI18n: () => ({ t: (key) => key }) };
  const kosong = () => null;
  const Baris = kompilasi("../src/halaman/Pengaturan/komponen/barisPengaturan.jsx", {});
  const Sakelar = kompilasi("../src/halaman/Pengaturan/komponen/sakelarPengaturan.jsx", {});
  const Pilih = kompilasi("../src/components/ui/pilihRingkas.jsx", {});
  const Geser = kompilasi("../src/halaman/Pengaturan/komponen/geserPengaturan.jsx", {});
  const setBidak = await import("../src/components/chess/setBidak.js");
  const umum = { "../../../../modul/sesi/preferensi.js": preferensi, "../../../../lib/i18n.jsx": i18n, "./barisPengaturan.jsx": { default: Baris } };
  const Themes = kompilasi("../src/halaman/Pengaturan/komponen/themes.jsx", { ...umum, "./pilihRingkas.jsx": { default: Pilih }, "./setBidak.js": setBidak });
  const Moves = kompilasi("../src/halaman/Pengaturan/komponen/moves.jsx", { ...umum, "./sakelarPengaturan.jsx": { default: Sakelar }, "./pilihRingkas.jsx": { default: Pilih }, "./geserPengaturan.jsx": { default: Geser }, "../svg/piece.jsx": { default: kosong }, "../svg/soundMax.jsx": { default: kosong }, "../svg/sound-mute.jsx": { default: kosong } });
  const BestMoves = kompilasi("../src/halaman/Pengaturan/komponen/bestMoves.jsx", { ...umum, "./sakelarPengaturan.jsx": { default: Sakelar }, "./pilihRingkas.jsx": { default: Pilih }, "../svg/piece.jsx": { default: kosong }, "../game/board.jsx": { Arrow: kosong } });
  function Harness() {
    const value = {
      boardTheme: React.useState(0), pieceSet: React.useState("cburnett"),
      usedRatings: React.useState(configContext.defaultUsedRatings), highlightByRating: React.useState(true),
      showArrows: React.useState(true), arrowAfterMove: React.useState(true), showLegalMoves: React.useState(true),
      animateMoves: React.useState(true), boardSounds: React.useState(true),
      coordinates: React.useState("edge"), moveHighlight: React.useState(true),
      autoPromote: React.useState(false), eraseArrowsOnClick: React.useState(true),
    };
    return React.createElement(configContext.ConfigContext.Provider, { value },
      React.createElement(Themes), React.createElement(Moves, { aktif: false }), React.createElement(BestMoves));
  }
  let renderer;
  await act(async () => { renderer = TestRenderer.create(React.createElement(Harness)); });
  const sakelar = (label) => renderer.root.findAllByProps({ role: "switch" }).find((n) => n.props["aria-label"] === label);
  await act(async () => { sakelar("analisa.pengaturan.sorotLangkah").props.onClick(); });
  assert.deepEqual(tulisan.at(-1), ["moveHighlight", "0"]);
  await act(async () => { sakelar("analisa.pengaturan.autoPromosi").props.onClick(); });
  assert.deepEqual(tulisan.at(-1), ["autoPromote", "1"]);
  await act(async () => { sakelar("analisa.pengaturan.hapusPanahKlik").props.onClick(); });
  assert.deepEqual(tulisan.at(-1), ["eraseArrowsOnClick", "0"]);
  const trigger = renderer.root.findAllByProps({ "aria-haspopup": "listbox" }).find((n) => n.props["aria-label"] === "analisa.pengaturan.koordinatPapan");
  await act(async () => { trigger.props.onClick(); });
  const listbox = renderer.root.findAllByProps({ role: "listbox" }).find((n) => n.props["aria-label"] === "analisa.pengaturan.koordinatPapan");
  const opsi = listbox.findAllByProps({ role: "option" });
  assert.equal(opsi.length, 3);
  await act(async () => { opsi[2].findByType("button").props.onClick(); });
  assert.deepEqual(tulisan.at(-1), ["coordinates", "all"]);
  await act(async () => { renderer.unmount(); });
});
