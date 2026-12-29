import assert from "node:assert/strict";
import test from "node:test";
import { Chess } from "chess.js";
import { readFileSync } from "node:fs";
import React from "react";
import TestRenderer from "react-test-renderer";
import { createRequire } from "node:module";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";
import { ENGINE_AWAL, FEN_AWAL, MAIA, bacaSesiMain, hapusSesiMain, hasilAkhir, hasilMenyerah, jamAwal, jumlahTakeback, kontrolWaktu, langkahBuku, manusiaTunggal, namaPemain, normalisasiSetup, opsiPencarian, orientasiAwal, partaiPgn, pemainBawaan, pemainPartai, samakanWaktu, setupBawaan, simpanSesiMain, sisiMenyerah, tukarWarna, ubahPemain } from "../src/halaman/MainCatur/domain.js";
import { bacaDraft, FEN_KOSONG } from "../src/halaman/PapanAnalisis/logika/editorPosisi.js";

const require = createRequire(import.meta.url);
const muat = buatPemuatJsx({}, { "lucide-react": require("lucide-react") });
const Setup = muat("src/halaman/MainCatur/SetupPanel.jsx").default;
const PilihRingkas = muat("src/components/ui/pilihRingkas.jsx").default;
const Notation = muat("src/halaman/MainCatur/NotationPanel.jsx").default;
const label = (key) => key;
const engines = [{ id: ENGINE_AWAL, label: "Stockfish 16.1" }];
const find = (view, name) => view.root.findAllByType("button").find((node) => node.children.join("") === name || node.props["aria-label"] === name);

function storage() { const data = new Map(); return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)), removeItem: (k) => data.delete(k) }; }

test("Main Catur keeps Black engine / White human and cycles colors without moving player columns", () => {
  const setup = setupBawaan();
  assert.deepEqual(setup.order, ["b", "w"]);
  assert.equal(setup.color, "w");
  assert.equal(setup.b.type, "engine");
  assert.equal(setup.b.engine, ENGINE_AWAL);
  assert.equal(setup.w.type, "human");
  assert.deepEqual(kontrolWaktu(setup.w), { base: 180, inc: 2 });
  assert.equal(setup.b.limitValue, 24);
  assert.equal(setup.b.hash, 35);
  const tukar = tukarWarna(setup);
  assert.equal(tukar.color, "b");
  assert.deepEqual(tukar.order, ["w", "b"]);
  assert.equal(tukar.w.type, "engine");
  assert.equal(tukar.b.type, "human");
  assert.equal(tukar[tukar.order[0]].type, "engine");
  const random = tukarWarna(tukar);
  assert.equal(random.color, "r");
  assert.deepEqual(random.order, tukar.order);
  assert.equal(random[random.order[0]].type, "engine");
  assert.equal(pemainPartai(random, () => 0.75).w.type, "engine");
  assert.equal(pemainPartai(random, () => 0.25).b.type, "engine");
  assert.deepEqual(tukarWarna(random), setup);
  assert.deepEqual(normalisasiSetup({ w: setup.w, b: setup.b, order: ["w", "b"] }).color, "b");
});

test("time controls synchronize from the left column without copying independent engine limits", () => {
  let setup = setupBawaan();
  setup = ubahPemain(setup, "b", { timeMode: "unlimited", limitMode: "nodes", limitValue: 75000 });
  assert.equal(setup.w.timeMode, "unlimited");
  assert.equal(setup.w.limitMode, "depth");
  assert.equal(setup.w.limitValue, 24);
  assert.deepEqual(kontrolWaktu(setup.w), { base: 0, inc: 0 });
  assert.deepEqual(opsiPencarian(setup.b), { kedalaman: null, movetime: null, nodes: 75000 });
  setup = samakanWaktu(setup, false);
  setup = ubahPemain(setup, "b", { limitMode: "depth", limitValue: 30, time: 9 });
  assert.equal(setup.w.time, 3);
  assert.equal(setup.w.limitMode, "depth");
  assert.deepEqual(opsiPencarian(setup.b), { kedalaman: 30, movetime: null, nodes: null });
  setup = samakanWaktu(setup, true);
  assert.equal(setup.w.time, 9);
  assert.equal(setup.w.limitValue, 24);
  assert.equal(setup.b.limitValue, 30);
  const kembali = ubahPemain(setup, "w", { timeMode: "time" });
  assert.deepEqual(kontrolWaktu(kembali.w), { base: 180, inc: 2 });
  assert.deepEqual(kontrolWaktu(kembali.b), { base: 180, inc: 2 });
  assert.equal(kembali.b.limitValue, 30);
  assert.deepEqual(opsiPencarian({ ...pemainBawaan("engine"), timeMode: "time" }, 120000), { kedalaman: null, movetime: 1000, nodes: null });
  assert.deepEqual(opsiPencarian({ ...pemainBawaan("engine"), timeMode: "time" }, 2000), { kedalaman: null, movetime: 50, nodes: null });
  assert.deepEqual(opsiPencarian({ ...pemainBawaan("engine"), timeMode: "unlimited", limitMode: "time", limitValue: 850 }), { kedalaman: null, movetime: 850, nodes: null });
});

test("names, resignation and PGN use actual players and moves", () => {
  const setup = setupBawaan();
  setup.w.name = "Ayu";
  setup.b.engine = MAIA;
  assert.equal(namaPemain(setup.w, engines), "Ayu");
  assert.equal(namaPemain(setup.b, engines), "Maia 3");
  assert.equal(sisiMenyerah(setup, "b"), "w");
  assert.deepEqual(hasilMenyerah("w"), { result: "0-1", reason: "resign" });
  assert.deepEqual(hasilMenyerah("b"), { result: "1-0", reason: "resign" });
  const human = { ...setup, b: pemainBawaan() };
  assert.equal(sisiMenyerah(human, "b"), "b");
  const enginesOnly = { ...setup, w: pemainBawaan("engine") };
  assert.equal(sisiMenyerah(enginesOnly, "b"), null);
  assert.deepEqual(hasilAkhir(enginesOnly, "b"), { result: "*", reason: "aborted" });
  const aborted = partaiPgn(FEN_AWAL, [], enginesOnly, hasilAkhir(enginesOnly, "b"), engines);
  const abortedGame = new Chess(); abortedGame.loadPgn(aborted);
  assert.equal(abortedGame.getHeaders().Result, "*");
  assert.equal(abortedGame.getHeaders().Termination, "aborted");
  const pgn = partaiPgn(FEN_AWAL, ["e4", "e5", "Nf3"], setup, hasilMenyerah("b"), engines);
  assert.match(pgn, /\[White "Ayu"\]/);
  assert.match(pgn, /\[Black "Maia 3"\]/);
  assert.match(pgn, /\[Result "1-0"\]/);
  assert.match(pgn, /\[Termination "resign"\]/);
  const game = new Chess(); game.loadPgn(pgn);
  assert.deepEqual(game.history(), ["e4", "e5", "Nf3"]);
  assert.equal(game.get("f3").type, "n");
  const kosong = partaiPgn(FEN_AWAL, [], setup, null, engines);
  assert.match(kosong, /\[Result "\*"\]/);
  assert.doesNotMatch(kosong, /1\. e4/);
  const gameKosong = new Chess(); gameKosong.loadPgn(kosong);
  assert.deepEqual(gameKosong.history(), []);
  const resignKosong = partaiPgn(FEN_AWAL, [], setup, hasilMenyerah("w"), engines);
  const selesaiKosong = new Chess(); selesaiKosong.loadPgn(resignKosong);
  assert.equal(selesaiKosong.getHeaders().Result, "0-1");
  const invalid = partaiPgn(FEN_AWAL, ["e4", "e5", "e7"], setup, null, engines);
  assert.doesNotMatch(invalid, /e7/);
});

test("opening-book continuation is legal and scoped to the live line", () => {
  const book = [{ opening: "First", moves: "e2e4 e7e5", games: 100 }, { opening: "Other", moves: "d2d4 d7d5", games: 80 }];
  assert.equal(langkahBuku(book, []), "e2e4");
  assert.equal(langkahBuku(book, ["e2e4"]), "e7e5");
  assert.equal(langkahBuku(book, ["e2e4", "e7e5"]), null);
  const game = new Chess(); game.move({ from: "e2", to: "e4" });
  assert.equal(game.move({ from: "e7", to: "e5" }).san, "e5");
});

test("session data is scoped, restores only valid SAN, and is cleared on finish", () => {
  const store = storage();
  const setup = setupBawaan(), match = { ...setup, id: "id", date: 1700000000000 };
  assert.equal(simpanSesiMain("a", { phase: "playing", setup, match, fen: FEN_AWAL, moves: ["e4", "e5", "e7"], orientation: "b", clock: { w: 120000, b: 130000 }, clocks: [{ w: 180000, b: 180000 }, { w: 179000, b: 180000 }, { w: 179000, b: 178000 }, { w: -1, b: 0 }] }, store), true);
  assert.equal(bacaSesiMain("b", store), null);
  const sesi = bacaSesiMain("a", store);
  assert.deepEqual(sesi.moves, ["e4", "e5"]);
  assert.equal(sesi.orientation, "b");
  assert.deepEqual(sesi.clock, { w: 120000, b: 130000 });
  assert.deepEqual(sesi.clocks, [{ w: 180000, b: 180000 }, { w: 179000, b: 180000 }, { w: 179000, b: 178000 }]);
  assert.equal(sesi.match.id, "id");
  assert.equal(sesi.match.autoFlip, true);
  hapusSesiMain("a", store);
  assert.equal(bacaSesiMain("a", store), null);
  assert.deepEqual(normalisasiSetup({ w: null, b: null }), setup);
  store.setItem("maestro-main-catur:a", "{invalid");
  assert.equal(bacaSesiMain("a", store), null);
});

test("setup buttons and unlimited engine controls are interactive", () => {
  const calls = [];
  const setup = setupBawaan(); setup.b.timeMode = "unlimited";
  const view = TestRenderer.create(React.createElement(Setup, { setup, engines, ubah: (...args) => calls.push(args), tukar: () => calls.push("swap"), samaWaktu: (v) => calls.push(v), buku: (v) => calls.push(v), mulai: () => calls.push("start"), t: label }));
  assert.equal(view.root.findAllByType("section").length, 3);
  const b = view.root.findAllByType("section").find((node) => node.props["aria-label"] === "black");
  const enginePicker = b.findAllByType(PilihRingkas)[0];
  assert.equal(enginePicker.props.nilai, ENGINE_AWAL);
  assert.equal(enginePicker.props.lebar, "w-full");
  assert.equal(b.findAllByType("select")[0].props.value, "depth");
  assert.equal(b.findAllByType("input").find((node) => node.props.type === "range").props.value, 35);
  find(view, "swap").props.onClick(); find(view, "start").props.onClick();
  b.findAllByType("select")[0].props.onChange({ target: { value: "nodes" } });
  assert.deepEqual(calls, ["swap", "start", ["b", { limitMode: "nodes", limitValue: 1000000 }]]);
  view.unmount();
});

test("engine picker uses the shared compact dropdown without changing setup updates", () => {
  const calls = [];
  const setup = setupBawaan();
  const view = TestRenderer.create(React.createElement(Setup, { setup, engines, ubah: (...args) => calls.push(args), tukar: () => {}, samaWaktu: () => {}, buku: () => {}, mulai: () => {}, t: label }));
  const black = view.root.findAllByType("section").find((node) => node.props["aria-label"] === "black");
  const picker = black.findByType(PilihRingkas);
  assert.equal(picker.props.nilai, ENGINE_AWAL);
  assert.equal(picker.props.lebar, "w-full");
  picker.props.onChange("maia");
  assert.deepEqual(calls, [["b", { engine: "maia" }]]);
  view.unmount();
});

test("notation displays actual SAN, highlights navigation and keeps editing setup-only", () => {
  const calls = [];
  const base = { moves: ["e4", "e5", "Nf3"], startFen: FEN_AWAL, ply: 2, goto: (v) => calls.push(v), opening: "Open Game", flip: () => {}, hidden: false, setHidden: (v) => calls.push(v), screenshot: () => {}, save: () => {}, share: () => {}, editor: null, bukaEditor: () => calls.push("edit"), analyze: () => calls.push("analyze"), clear: () => calls.push("clear"), takeback: () => calls.push("takeback"), takebackDisabled: false, t: label };
  let view;
  TestRenderer.act(() => { view = TestRenderer.create(React.createElement(Notation, { ...base, phase: "playing" })); });
  assert.equal(view.root.findByType("section").props["data-uji"], "main-notasi");
  assert.equal(find(view, "edit"), undefined);
  assert.equal(find(view, "e5").props["aria-current"], "step");
  find(view, "Nf3").props.onClick(); find(view, "first").props.onClick(); find(view, "takeBack").props.onClick(); find(view, "analyze").props.onClick(); find(view, "clearDrawings").props.onClick();
  assert.deepEqual(calls, [3, 0, "takeback", "analyze", "clear"]);
  assert.equal(find(view, "last").props.disabled, false);
  find(view, "hideMoves").props.onClick();
  assert.equal(typeof calls.at(-1), "function");
  assert.equal(calls.at(-1)(false), true);
  TestRenderer.act(() => { view.update(React.createElement(Notation, { ...base, phase: "playing", hidden: true })); });
  assert.ok(find(view, "showMoves"));
  assert.equal(find(view, "e5").props.tabIndex, -1);
  assert.equal(view.root.findByProps({ className: "main-catur__selubung" }).props["aria-hidden"], "true");
  TestRenderer.act(() => { view.update(React.createElement(Notation, { ...base, phase: "setup", ply: 3 })); });
  assert.ok(find(view, "edit"));
  assert.equal(find(view, "last").props.disabled, true);
  view.unmount();
});

test("takeback and orientation follow the single human and local match", () => {
  const setup = setupBawaan();
  assert.equal(manusiaTunggal(setup), "w");
  assert.equal(jumlahTakeback(setup, "b", 1), 1);
  assert.equal(jumlahTakeback(setup, "w", 2), 2);
  assert.equal(jumlahTakeback(setup, "w", 0), 0);
  const hitam = tukarWarna(setup);
  assert.equal(manusiaTunggal(hitam), "b");
  assert.equal(jumlahTakeback(hitam, "b", 1), 1);
  assert.equal(orientasiAwal(setup), "w");
  assert.equal(orientasiAwal(hitam), "b");
  const humans = { ...setup, b: pemainBawaan(), autoFlip: true };
  assert.equal(manusiaTunggal(humans), null);
  assert.equal(jumlahTakeback(humans, "b", 2), 0);
  assert.equal(orientasiAwal(humans, FEN_AWAL), "w");
  assert.equal(orientasiAwal(humans, "8/8/8/8/8/8/8/K6k b - - 0 1"), "b");
  assert.equal(orientasiAwal({ ...humans, autoFlip: false }, "8/8/8/8/8/8/8/K6k b - - 0 1"), "w");
  assert.deepEqual(jamAwal({ w: { ...setup.w, timeMode: "unlimited" }, b: setup.b }), { w: 0, b: 180000 });
});

test("random setup shows two labels and keeps controls separate", () => {
  const setup = tukarWarna(tukarWarna(setupBawaan()));
  const calls = [];
  const view = TestRenderer.create(React.createElement(Setup, { setup, engines, ubah: (...args) => calls.push(args), tukar: () => {}, samaWaktu: () => {}, buku: () => {}, mulai: () => {}, t: label }));
  const sections = view.root.findAllByType("section");
  assert.equal(sections[1].props["aria-label"], "random 1");
  assert.equal(sections[2].props["aria-label"], "random 2");
  assert.equal(view.root.findByProps({ className: "main-catur__warna" }).findAllByType("span").map((node) => node.children.join("")).join(","), "random,random");
  const white = sections.find((node) => node.props["aria-label"] === "random 1");
  white.findAllByType("button").find((node) => node.children.includes("human")).props.onClick();
  assert.deepEqual(calls, [["w", { type: "human" }]]);
  view.unmount();
});

test("position editor exposes FEN, turn, castling and a selectable piece palette", () => {
  const calls = [];
  const editor = { draft: bacaDraft(FEN_AWAL), teks: FEN_AWAL, bidak: null, galat: false };
  const base = { phase: "setup", moves: [], startFen: FEN_AWAL, ply: 0, goto: () => {}, opening: "", flip: () => {}, hidden: false, setHidden: () => {}, screenshot: () => {}, save: () => {}, share: () => {}, editor, bukaEditor: () => {}, editorTeks: (v) => calls.push(["text", v]), editorDraft: (v) => calls.push(["draft", v]), editorPilih: (v) => calls.push(["piece", v]), editorLetak: (...v) => calls.push(["place", ...v]), editorTerapkan: () => calls.push("apply"), editorReset: () => calls.push("reset"), editorKosong: () => calls.push("clear"), setBidak: "cburnett", papanRef: { current: null }, analyze: () => {}, clear: () => {}, t: label };
  let view;
  TestRenderer.act(() => { view = TestRenderer.create(React.createElement(Notation, base)); });
  assert.equal(view.root.findByProps({ id: "main-editor-fen" }).props.value, FEN_AWAL);
  assert.equal(view.root.findAllByProps({ type: "checkbox" }).length, 4);
  assert.equal(view.root.findAllByType("button").filter((node) => node.props["data-piece"]).length, 12);
  view.root.findByProps({ "data-piece": "N" }).props.onClick();
  find(view, "apply").props.onClick(); find(view, "reset").props.onClick(); find(view, "clearBoard").props.onClick();
  assert.deepEqual(calls, [["piece", "N"], "apply", "reset", "clear"]);
  const turn = view.root.findByProps({ "aria-label": "turn" });
  turn.props.onChange({ target: { value: "b" } });
  assert.equal(calls.at(-1)[1].giliran, "b");
  assert.equal(bacaDraft(FEN_KOSONG).petak.e1, undefined);
  view.unmount();
});

test("setup nama manusia memakai placeholder terjemahan, bukan teks Inggris keras", () => {
  // Kontrak data tidak berubah: nama bawaan tetap "Player" di domain; yang
  // diselaraskan hanya placeholder tampilan (label t identitas di tes ini).
  const view = TestRenderer.create(React.createElement(Setup, { setup: setupBawaan(), engines, ubah: () => {}, tukar: () => {}, samaWaktu: () => {}, buku: () => {}, mulai: () => {}, t: label }));
  const nama = view.root.findAllByType("input").find((node) => node.props.className === "main-catur__nama");
  assert.ok(nama, "input nama manusia ada");
  assert.ok(String(nama.props.placeholder).endsWith("namePlaceholder"), "placeholder lewat kunci terjemahan");
  assert.notEqual(nama.props.placeholder, "Player", "bukan teks Inggris keras lagi");
  assert.ok(String(nama.props["aria-label"]).endsWith("name"), "aria-label tetap kunci name");
  view.unmount();
});

test("Main Catur styles are scoped and responsive without modifying global theme", () => {
  const css = readFileSync(new URL("../src/halaman/MainCatur/main-catur.css", import.meta.url), "utf8");
  assert.match(css, /--main-bg: #141517/);
  assert.match(css, /--main-panel: #1a1b1e/);
  assert.match(css, /--main-line: #2c2e33/);
  assert.match(css, /--main-accent: var\(--backgroundBoxBoxHighlighted, #81b64c\)/);
  assert.match(css, /--main-accent-hover: var\(--backgroundBoxBoxHighlightedHover, #8bc550\)/);
  assert.match(css, /--main-on-accent: #121212/);
  assert.match(css, /\.main-catur__mulai \{[^}]*background: var\(--main-accent\);[^}]*color: var\(--main-on-accent\);/);
  assert.doesNotMatch(css, /#1971c2|#18293a|#4dabf7|#1d354d/i);
  assert.match(css, /@media \(max-width: 900px\)/);
  assert.match(css, /grid-template-columns: minmax\(0, 1fr\) minmax\(380px, min\(50%, 610px\)\)/);
  assert.doesNotMatch(css, /box-shadow:(?!\s*none)[^;]+|text-shadow|glow/);
});
