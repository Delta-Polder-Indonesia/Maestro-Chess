import { PapanVisual } from "./bantuPapanVisual.mjs";
import * as geometriBersama from "../src/modul/papan/index.js";
import { HIGHLIGHT_COLORS, PIECES_VALUES } from "../src/halaman/Analisa/komponen/game/data/index.js";
import { muatCoronation } from "./bantuCoronation.mjs";
import { adaptSquare, flipBoard, getCastleRookFromSquare, getCastleRookToSquare, getSquareId, isEven } from "../src/halaman/Analisa/komponen/game/util/index.js";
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

const require = createRequire(import.meta.url);
const { act } = TestRenderer;
const noop = () => {};
const ArrowProbe = (props) => React.createElement("div", {
  "data-arrow-probe": "1",
  "data-arrow-move": JSON.stringify(props.move),
  "data-arrow-white": String(props.white),
});
const translate = (key, args = {}) => {
  let value = key.split(".").reduce((node, part) => node?.[part], { analisa, tekaTeki }) ?? key;
  for (const [name, replacement] of Object.entries(args)) value = value.replaceAll(`{${name}}`, replacement);
  return value;
};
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
  "../../../../components/chess/index.js": { Arrow: ArrowProbe, PapanVisual },
    "../../../../modul/papan/index.js": geometriBersama,
  "../../../../components/svg/index.js": { PieceSVG: (p) => React.createElement("span", { "data-piece": true, "data-jenis": p.piece, "data-warna": p.color }), RatingSVG: () => null, ResultSVG: () => null },
  "../../../../components/ui/index.js": { Gambar: () => null },
  "../../../../lib/asets.js": { berkasPublik: (path) => path },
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

function mount(t, { fen = new Chess().fen(), white = true, boardProps = {}, boardOrientation = "auto" } = {}) {
  const oldDocument = globalThis.document;
  const listeners = new Map();
  globalThis.document = {
    body: { style: {} },
    addEventListener(name, fn) { if (!listeners.has(name)) listeners.set(name, new Set()); listeners.get(name).add(fn); },
    removeEventListener(name, fn) { listeners.get(name)?.delete(fn); },
  };
  t.after(() => { if (oldDocument === undefined) delete globalThis.document; else globalThis.document = oldDocument; });
  const calls = [];
  const focused = [];
  const animasi = [];
  const settings = {
    boardOrientation: [boardOrientation, noop],
    usedRatings: [configContext.defaultUsedRatings, noop], highlightByRating: [true, noop],
    showArrows: [true, noop], arrowAfterMove: [true, noop], showLegalMoves: [true, noop],
    animateMoves: [true, noop], boardSounds: [false, noop], boardTheme: [0, noop],
  };
  let state;
  function Harness() {
    const drag = React.useState({ is: false, id: "" });
    state = drag[0];
    return React.createElement(configContext.ConfigContext.Provider, { value: settings }, React.createElement(Board, {
      fen, white, t: translate, boardSize: 320, forward: true, animation: false, arrows: [],
      drag: drag[0], setDrag: drag[1], setMaterialAdvantage: noop, setPlaying: noop,
      setAnimation: noop, cleanArrows: noop, pushArrow: noop, analyzeMove: (...args) => calls.push(args),
      ...boardProps,
    }));
  }
  const boardNode = {
    getBoundingClientRect: () => ({ x: 0, y: 0, left: 0, top: 0, right: 320, bottom: 320, width: 320, height: 320 }),
    querySelector: (selector) => ({ focus: () => focused.push(selector) }),
  };
  let renderer;
  act(() => { renderer = TestRenderer.create(React.createElement(Harness), { createNodeMock: (node) => {
    if (node.props["data-dontcleandrag"]) {
      const el = { style: {}, animate: (frames, options) => {
        const entri = { frames, options, zIndex: el.style.zIndex, dibatalkan: false };
        animasi.push(entri);
        return { finished: new Promise((resolve) => { entri.selesai = resolve; }), cancel: () => { entri.dibatalkan = true; } };
      } };
      return el;
    }
    if (node.props.role === "group" && node.props["aria-describedby"]) return boardNode;
    if (node.props.role === "dialog") return { querySelectorAll: () => [{ focus: noop }], contains: () => false };
    if (node.props.role === "group") return { querySelector: () => ({ focus: noop }), contains: () => false };
    return null;
  } }); });
  const square = (id) => renderer.root.findByProps({ "data-square": id });
  const key = (id, name) => {
    const event = { key: name, prevented: false, stopped: false, preventDefault() { this.prevented = true; }, stopPropagation() { this.stopped = true; } };
    act(() => square(id).props.onKeyDown(event));
    return event;
  };
  const emit = (name, value) => act(() => { for (const fn of [...(listeners.get(name) || [])]) fn(value); });
  const pointer = (id, x, y, pointerId = 1) => {
    const piece = square(id).find((node) => typeof node.props.onPointerDown === "function");
    const element = { getBoundingClientRect: () => ({ x: x - 20, y: y - 20, width: 40, height: 40 }), setPointerCapture: noop, hasPointerCapture: () => true, releasePointerCapture: noop };
    const event = { pointerType: "touch", button: 0, isPrimary: true, pointerId, clientX: x, clientY: y, currentTarget: element, preventDefault: noop };
    act(() => piece.props.onPointerDown(event));
  };
  const ubahFen = (baru) => { fen = baru; act(() => renderer.update(React.createElement(Harness))); };
  const ubahWhite = (baru) => { white = baru; act(() => renderer.update(React.createElement(Harness))); };
  return { renderer, square, key, pointer, emit, calls, focused, animasi, ubahFen, ubahWhite, get state() { return state; } };
}


test("editor Main pada Board Report memilih bidak sekali dan memindahkan, menghapus, serta mengunci aturan", (t) => {
  const calls = [];
  const app = mount(t, { boardProps: { dataPetak: true, terkunci: true, editor: { petak: { e4: "N" }, bidak: null, onLetak: (...v) => calls.push(["letak", ...v]), onPindah: (...v) => calls.push(["pindah", ...v]) } } });
  const square = app.square("e4");
  assert.equal(square.props["data-petak"], "e4");
  const piece = square.find((node) => node.props["data-bidak"] === "N");
  const event = { button: 0, clientX: 180, clientY: 180, currentTarget: { getBoundingClientRect: () => ({ x: 160, y: 160, width: 40, height: 40 }) }, preventDefault: noop };
  event.nativeEvent = event;
  act(() => piece.props.onMouseDown(event));
  app.emit("mouseup", { button: 0, clientX: 180, clientY: 180 });
  assert.equal(app.state.id, "e4");
  const klik = (id) => act(() => app.square(id).props.onClick({ detail: 1, target: { closest: () => null }, currentTarget: {} }));
  klik("e4");
  assert.equal(app.state.id, "e4", "klik sintetis setelah mouseup tidak membatalkan seleksi");
  klik("d6");
  assert.deepEqual(calls, [["pindah", "e4", "d6"]]);
  app.key("e4", "Delete");
  assert.deepEqual(calls, [["pindah", "e4", "d6"], ["pindah", "e4", null]]);
  assert.deepEqual(app.calls, [], "editor tidak memanggil aturan langkah Report");
  act(() => app.renderer.unmount());
});

test("material papan mempertahankan nilai bidak untuk kedua warna dan orientasi", (t) => {
  const errors = t.mock.method(console, "error", () => {});
  t.after(() => assert.deepEqual(errors.mock.calls, [], "callback material yang mengembalikan angka bukan cleanup efek"));
  for (const white of [true, false]) {
    for (const [piece, value] of [["p", 1], ["n", 3], ["b", 3], ["r", 5], ["q", 9]]) {
      for (const color of ["w", "b"]) {
        const chess = new Chess("7k/8/8/8/8/8/8/K7 w - - 0 1");
        chess.put({ type: piece, color }, "d4");
        const hasil = [];
        const app = mount(t, { fen: chess.fen(), white, boardProps: { setMaterialAdvantage: (nilai) => hasil.push(nilai) } });
        assert.deepEqual(hasil, [color === "w" ? value : -value], `${piece} ${color}, white=${white}`);
        act(() => app.renderer.unmount());
      }
    }
    for (const fen of ["7k/8/8/8/8/8/8/K7 w - - 0 1", new Chess().fen()]) {
      const hasil = [];
      const app = mount(t, { fen, white, boardProps: { setMaterialAdvantage: (nilai) => hasil.push(nilai) } });
      assert.deepEqual(hasil, [0]);
      act(() => app.renderer.unmount());
    }
  }
});

test("castling rook animation uses the same coordinates forward and backward", (t) => {
  const move = [formatSquare("e1"), formatSquare("g1")];
  for (const white of [true, false]) {
    for (const forward of [true, false]) {
      const fen = forward ? "4k3/8/8/8/8/8/8/5RK1 b - - 0 1" : "4k3/8/8/8/8/8/8/4K2R w K - 0 1";
      const app = mount(t, { fen, white, boardProps: { forward, animation: true, castle: forward ? "k" : undefined, nextCastle: forward ? undefined : "k", move: forward ? move : [], nextMove: forward ? [] : move } });
      const rook = app.animasi.filter((entry) => entry.zIndex === "50");
      assert.equal(rook.length, 1);
      const distance = white ? -80 : 80;
      assert.deepEqual(rook[0].frames, [
        { transform: `translate(${forward ? -distance : 0}px, 0px)` },
        { transform: `translate(${forward ? 0 : distance}px, 0px)` },
      ]);
      assert.equal(rook[0].options.direction, forward ? "normal" : "reverse");
      app.key("a8", "ArrowDown");
      assert.equal(app.animasi.filter((entry) => entry.zIndex === "50").length, 1, "unrelated state updates do not restart the rook animation");
      act(() => app.renderer.unmount());
    }
  }
});

test("Board melaporkan FEN hanya setelah semua animasi langkah selesai, bukan saat dibatalkan", async (t) => {
  const fen = "4k3/8/8/8/8/8/8/5RK1 b - - 0 1";
  const move = [formatSquare("e1"), formatSquare("g1")];
  const selesai = [];
  const app = mount(t, { fen, boardProps: { animation: true, castle: "k", move, onAnimasiSelesai: (f) => selesai.push(f) } });
  assert.equal(app.animasi.length, 2);
  await act(async () => { app.animasi[0].selesai(); await Promise.resolve(); });
  assert.deepEqual(selesai, []);
  await act(async () => { app.animasi[1].selesai(); await Promise.resolve(); });
  assert.deepEqual(selesai, [fen]);
  app.ubahWhite(false);
  assert.deepEqual(selesai, [fen]);
  act(() => app.renderer.unmount());
});

test("flip dan perubahan posisi Report membatalkan animasi aktif tanpa mengubah posisi", (t) => {
  const fen = "4k3/8/8/8/8/8/8/5RK1 b - - 0 1";
  const move = [formatSquare("e1"), formatSquare("g1")];
  const app = mount(t, { fen, boardProps: { animation: true, castle: "k", move } });
  assert.ok(app.animasi.length);
  app.ubahWhite(false);
  assert.ok(app.animasi.every((a) => a.dibatalkan), "semua animasi dibatalkan ketika flip");
  assert.equal(app.square("g1").findAllByProps({ "data-jenis": "k", "data-warna": "w" }).length, 1);
  assert.equal(app.square("f1").findAllByProps({ "data-jenis": "r", "data-warna": "w" }).length, 1);
  act(() => app.renderer.unmount());
});

test("board renders all 64 square identities in both orientations", (t) => {
  for (const white of [true, false]) {
    const app = mount(t, { white });
    const actual = app.renderer.root.findAll((node) => typeof node.props["data-square"] === "string").map((node) => node.props["data-square"]);
    const expected = [];
    for (let row = 0; row < 8; row += 1) {
      for (let col = 0; col < 8; col += 1) {
        expected.push(`${"abcdefgh"[white ? col : 7 - col]}${white ? 8 - row : row + 1}`);
      }
    }
    assert.deepEqual(actual, expected);
    act(() => app.renderer.unmount());
  }
});

test("board preserves the colors of all 64 squares in both orientations", (t) => {
  for (const white of [true, false]) {
    const app = mount(t, { white });
    for (let row = 0; row < 8; row += 1) {
      for (let col = 0; col < 8; col += 1) {
        const id = `${"abcdefgh"[col]}${8 - row}`;
        const expected = (row + col) % 2 === 0 ? boardThemes[0].white : boardThemes[0].black;
        assert.equal(app.square(id).props.style.backgroundColor, expected, `${id}, orientasi putih ${white}`);
      }
    }
    act(() => app.renderer.unmount());
  }
});

test("global orientation flips Report geometry without changing moves or the position", (t) => {
  for (const [white, boardOrientation, firstSquare] of [
    [true, "b", "h1"],
    [false, "w", "a8"],
  ]) {
    const app = mount(t, { white, boardOrientation });
    const squares = app.renderer.root.findAll((node) => typeof node.props["data-square"] === "string");
    assert.equal(squares[0].props["data-square"], firstSquare);
    app.key("e2", "Enter");
    app.key("e4", "Enter");
    assert.equal(app.calls.length, 1);
    assert.deepEqual(app.calls[0][1], { from: "e2", to: "e4" });
    assert.equal(app.calls[0][0], new Chess().fen());
    act(() => app.renderer.unmount());
  }
});

test("last-move highlights follow the effective orientation", (t) => {
  const highlight = "var(--highlightBest)";
  for (const [white, boardOrientation] of [[true, "b"], [false, "w"]]) {
    const app = mount(t, {
      white,
      boardOrientation,
      boardProps: { move: [formatSquare("e2"), formatSquare("e4")], moveRating: "best" },
    });
    for (const square of ["e2", "e4"]) {
      assert.ok(app.square(square).findAll((node) => node.props.style?.backgroundColor === highlight).length > 0, `${square} must be highlighted`);
    }
    assert.equal(app.square("a8").findAll((node) => node.props.style?.backgroundColor === highlight).length, 0);
    act(() => app.renderer.unmount());
  }
});

test("engine arrows keep algebraic coordinates and use the visual orientation", (t) => {
  const move = [formatSquare("e2"), formatSquare("e4")];
  for (const [white, boardOrientation] of [[true, "b"], [false, "w"]]) {
    const app = mount(t, {
      white,
      boardOrientation,
      boardProps: { bestMove: move, previousBestMove: move, moveRating: "best" },
    });
    const arrows = app.renderer.root.findAll((node) => node.props["data-arrow-probe"] === "1");
    assert.equal(arrows.length, 1);
    assert.equal(arrows[0].props["data-arrow-white"], String(boardOrientation === "w"));
    assert.deepEqual(JSON.parse(arrows[0].props["data-arrow-move"]), [
      { col: 4, row: 6 },
      { col: 4, row: 4 },
    ]);
    act(() => app.renderer.unmount());
  }
});

test("board squares expose one keyboard stop, navigate with orientation, and permit legal moves", (t) => {
  const app = mount(t, { boardProps: { dataPetak: true } });
  assert.equal(app.renderer.root.findAll((n) => n.props["data-square"] && n.props.tabIndex === 0).length, 1);
  assert.match(app.square("e2").props["aria-label"], /e2, putih pion/);
  assert.equal(app.key("e2", "Enter").prevented, true);
  assert.equal(app.state.id, "e2");
  assert.match(app.square("e4").props["aria-label"], /langkah sah/);
  assert.equal(app.key("e2", "ArrowUp").stopped, true);
  assert.match(app.focused.at(-1), /e3/);
  app.key("e5", "Enter");
  assert.equal(app.calls.length, 0, "illegal destinations never execute a move");
  app.key("e2", " ");
  app.key("e4", "Enter");
  assert.deepEqual(app.calls[0][1], { from: "e2", to: "e4" });
  assert.equal(app.calls[0][4], true, "keyboard/klik meneruskan luncuran");
  assert.equal(app.square("e2").find((n) => n.props["data-bidak"] === "P").props.style.transition, "none", "CSS tidak menunda posisi bidak");
  act(() => app.renderer.unmount());

  const reversed = mount(t, { white: false });
  reversed.key("e2", "ArrowDown");
  assert.match(reversed.focused.at(-1), /e3/);
  reversed.key("e2", "ArrowUp");
  assert.match(reversed.focused.at(-1), /e1/);
  act(() => reversed.renderer.unmount());
});

test("intent Report dapat diterapkan core sekali dan flip tidak mengubah snapshot", (t) => {
  const fen = new Chess().fen();
  const app = mount(t, { fen });
  app.key("e2", "Enter"); app.key("e4", "Enter");
  assert.equal(app.calls.length, 1);
  const [snapshot, intent] = app.calls[0];
  assert.equal(snapshot, fen);
  const hasil = geometriBersama.buatTransisiLangkah(snapshot, intent);
  assert.equal(hasil.hasil.san, "e4");
  app.ubahFen(hasil.fen);
  app.ubahWhite(false);
  assert.equal(app.calls.length, 1, "flip tidak mengirim intent baru");
  assert.equal(app.square("e4").findAllByProps({ "data-jenis": "p", "data-warna": "w" }).length, 1);
  assert.equal(app.square("e2").findAllByProps({ "data-jenis": "p", "data-warna": "w" }).length, 0);
  assert.equal(hasil.game.fen(), hasil.fen);
  act(() => app.renderer.unmount());
});

test("assistive-technology clicks activate squares without duplicating normal pointer gestures", (t) => {
  const app = mount(t);
  const click = (id, detail) => {
    const element = {};
    act(() => app.square(id).props.onClick({ detail, target: element, currentTarget: element }));
  };
  click("e2", 1);
  assert.equal(app.state.id, "", "ordinary mouse clicks are handled by the pointer path");
  click("e2", 0);
  assert.equal(app.state.id, "e2");
  click("e4", 0);
  assert.deepEqual(app.calls[0][1], { from: "e2", to: "e4" });
  assert.equal(app.calls.length, 1);
  act(() => app.renderer.unmount());
});

test("touch drag, illegal release, pointer cancellation, and unmount clean up listeners", (t) => {
  const app = mount(t);
  const up = (x, y) => app.emit("pointerup", { pointerId: 1, clientX: x, clientY: y });
  app.pointer("e2", 180, 260);
  app.emit("pointermove", { pointerId: 1, clientX: 180, clientY: 140 }); // e5 is illegal
  up(180, 140);
  assert.equal(app.calls.length, 0);
  app.pointer("e2", 180, 260);
  app.emit("pointercancel", { pointerId: 1 });
  assert.equal(app.state.id, "");
  app.pointer("e2", 180, 260);
  app.emit("lostpointercapture", { pointerId: 1 });
  assert.equal(app.state.id, "", "hilang capture juga membatalkan gesture");
  app.pointer("e2", 180, 260);
  app.emit("pointermove", { pointerId: 1, clientX: 180, clientY: 180 });
  up(180, 180);
  assert.deepEqual(app.calls[0][1], { from: "e2", to: "e4" });
  assert.equal(app.calls[0][4], false, "seret tidak mengulang luncuran dari asal");
  app.pointer("e2", 180, 260);
  act(() => app.renderer.unmount());
  app.emit("pointerup", { pointerId: 1, clientX: 180, clientY: 180 });
  assert.equal(app.calls.length, 1, "listeners are removed when a dragged piece unmounts");
});

test("gesture Report mengabaikan pointer kedua lintas bidak dan cancel pointer lain", (t) => {
  const app = mount(t);
  app.pointer("e2", 180, 260, 1);
  app.pointer("d2", 140, 260, 2);
  app.emit("pointercancel", { pointerId: 2 });
  app.emit("pointerup", { pointerId: 2, clientX: 140, clientY: 180 });
  assert.equal(app.state.id, "e2");
  assert.equal(app.state.is, true);
  assert.equal(app.calls.length, 0);
  app.emit("pointermove", { pointerId: 1, clientX: 180, clientY: 180 });
  app.emit("pointerup", { pointerId: 1, clientX: 180, clientY: 180 });
  assert.deepEqual(app.calls[0][1], { from: "e2", to: "e4" });
  assert.equal(app.calls.length, 1);
  act(() => app.renderer.unmount());
});

test("perubahan FEN ketika pointer aktif membersihkan gesture dan menolak pelepasan basi", (t) => {
  const app = mount(t);
  app.pointer("e2", 180, 260);
  assert.equal(app.state.is, true);
  app.ubahFen(new Chess().fen().replace(" 0 1", " 1 1"));
  assert.equal(app.state.id, "");
  assert.equal(app.state.is, false);
  app.emit("pointerup", { pointerId: 1, clientX: 180, clientY: 180 });
  assert.equal(app.calls.length, 0);
  act(() => app.renderer.unmount());
});

test("keyboard promotion offers named buttons and Escape returns focus", async (t) => {
  const app = mount(t, { fen: "7k/P7/8/8/8/8/8/7K w - - 0 1" });
  app.key("a7", "Enter");
  app.key("a8", "Enter");
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); });
  const group = app.renderer.root.findByProps({ "aria-label": "Pilih bidak promosi" });
  assert.ok(group.findByProps({ "aria-label": "Menteri" }));
  const escape = { key: "Escape", preventDefault: noop, stopPropagation: noop };
  app.emit("keydown", escape);
  assert.equal(app.renderer.root.findByProps({ role: "dialog" }).props["aria-hidden"], true);
  assert.equal(app.calls.length, 0);
  // After cancel, reselect the pawn and choose a queen with a native button.
  app.key("a7", "Enter");
  app.key("a8", "Enter");
  act(() => app.renderer.root.findByProps({ "aria-label": "Menteri" }).props.onClick({ stopPropagation: noop }));
  assert.deepEqual(app.calls[0][1], { from: "a7", to: "a8", promotion: "q" });
  assert.equal(app.calls[0][4], true, "promosi dari keyboard/klik mempertahankan luncuran");
  act(() => app.renderer.unmount());
});

test("preview promosi Analisa menjaga posisi logis dan mengembalikan tangkapan ketika batal", async (t) => {
  for (const white of [true, false]) for (const { fen, from, to, pawn, captured } of [
    { fen: "7r/6P1/4k3/8/8/8/8/4K3 w - - 0 1", from: "g7", to: "h8", pawn: "w", captured: "b" },
    { fen: "4k3/8/8/8/8/4K3/1p6/R7 b - - 0 1", from: "b2", to: "a1", pawn: "b", captured: "w" },
  ]) {
    const app = mount(t, { fen, white });
    const bidak = (sq) => app.square(sq).findAllByProps({ "data-piece": true }).map((n) => [n.props["data-jenis"], n.props["data-warna"]]);
    app.key(from, "Enter"); app.key(to, "Enter");
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); });
    assert.deepEqual(bidak(from), []);
    assert.deepEqual(bidak(to), [["p", pawn]]);
    assert.equal(app.calls.length, 0);
    app.emit("keydown", { key: "Escape", preventDefault: noop, stopPropagation: noop });
    assert.deepEqual(bidak(from), [["p", pawn]]);
    assert.deepEqual(bidak(to), [["r", captured]]);
    assert.equal(app.calls.length, 0);
    app.key(from, "Enter"); app.key(to, "Enter");
    act(() => app.renderer.root.findByProps({ "aria-label": "Kuda" }).props.onClick({ stopPropagation: noop }));
    assert.deepEqual(app.calls.map((call) => call[1]), [{ from, to, promotion: "n" }]);
    act(() => app.renderer.unmount());
  }
});

test("perubahan FEN menutup promosi Analisa tanpa mengirim langkah lama", async (t) => {
  const app = mount(t, { fen: "7k/P7/8/8/8/8/8/7K w - - 0 1" });
  app.key("a7", "Enter"); app.key("a8", "Enter");
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); });
  app.ubahFen(new Chess().fen());
  assert.equal(app.renderer.root.findAllByProps({ role: "dialog" }).length, 0);
  assert.equal(app.calls.length, 0);
  act(() => app.renderer.unmount());
});

test("mouse drag prevents native text selection and the board itself is non-selectable", (t) => {
  const app = mount(t);
  // Papan ber-`select-none`: koordinat file/rank di tepi tidak ikut "terblok"
  // walau panel sekitarnya ber-`select-text`.
  const papan = app.renderer.root.findByProps({ role: "group" });
  assert.match(papan.props.className, /select-none/, "papan memakai select-none");
  // Menyeret bidak dengan mouse memanggil preventDefault pada mousedown supaya
  // gestur seleksi teks bawaan peramban tidak mengeblok notasi/status di samping
  // papan (pola chessground/chess.com). Jalur sentuh sudah melakukannya.
  const bidak = app.square("e2").find((n) => typeof n.props.onMouseDown === "function");
  let prevented = false;
  const elemen = { getBoundingClientRect: () => ({ x: 160, y: 240, width: 40, height: 40 }) };
  const down = { button: 0, clientX: 180, clientY: 260, currentTarget: elemen, nativeEvent: {}, preventDefault() { prevented = true; } };
  act(() => bidak.props.onMouseDown(down));
  assert.equal(prevented, true, "mousedown menyeret memanggil preventDefault");
  assert.equal(app.state.is, true);
  assert.equal(app.state.id, "e2");
  assert.equal(globalThis.document.body.style.cursor, "grabbing");
  // Lepas di kotak asal: kursor situs dipulihkan dan drag berakhir.
  app.emit("mouseup", { button: 0, clientX: 180, clientY: 260 });
  assert.equal(globalThis.document.body.style.cursor, "", "kursor dipulihkan setelah seret");
  assert.equal(app.state.is, false);
  act(() => app.renderer.unmount());
});
