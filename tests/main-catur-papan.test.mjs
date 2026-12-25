import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";
import { formatTime, hitungUkuranPapan, roundBoardSize } from "../src/halaman/Analisa/komponen/game/util/papanLaporan.js";

const noop = () => {};
const t = (key, values) => key === "analisa.waktu.hari" ? `${values.n} hari` : key;

function ukuran(lebar, tinggi, sejajar, navDiAtas = false) {
  return hitungUkuranPapan({ lebar, tinggi, componentHeight: sejajar ? tinggi - 16 : tinggi, statusBarHeight: sejajar ? 44 : 28, sejajar, navDiAtas });
}

test("Main dan Report memakai ukuran papan, jarak dan tinggi baris yang sama", () => {
  assert.deepEqual(ukuran(1318, 732, true), { boardSize: 608, gameHeight: 716, gap: 10 });
  assert.deepEqual(ukuran(1232, 684, true), { boardSize: 560, gameHeight: 668, gap: 10 });
  assert.deepEqual(ukuran(720, 808, false), { boardSize: 648, gameHeight: 716, gap: 6 });
  assert.deepEqual(ukuran(414, 820, false, true), { boardSize: 400, gameHeight: 400, gap: 6 });
  assert.deepEqual(ukuran(390, 768, false, true), { boardSize: 376, gameHeight: 376, gap: 6 });
  assert.deepEqual(ukuran(320, 492, false, true), { boardSize: 288, gameHeight: 288, gap: 6 });
  assert.equal(roundBoardSize(609), 608);
  assert.equal(roundBoardSize(1200), 1000);
});

test("latar penuh Main tetap #302E2B dan token dasar bersama tidak berubah", () => {
  const css = readFileSync(new URL("../src/halaman/MainCatur/main-catur.css", import.meta.url), "utf8");
  const aturan = (nama) => css.match(new RegExp(`\\.${nama} \\{([^}]+)\\}`))?.[1] ?? "";
  assert.match(aturan("main-catur"), /background:\s*#302e2b/i);
  assert.match(aturan("main-catur"), /--main-bg:\s*#141517/i);
  assert.match(aturan("main-catur__panel"), /background:\s*var\(--main-bg\)/);
  assert.match(aturan("main-catur__notasi-kotak"), /background:\s*var\(--main-bg\)/);
  assert.doesNotMatch(aturan("main-catur__layout"), /background/);
  assert.doesNotMatch(aturan("main-catur__papan"), /background/);
  assert.doesNotMatch(aturan("main-catur__samping"), /background/);
  assert.doesNotMatch(aturan("main-catur__board"), /background/);
});

test("format jam Report dipakai Main tanpa kehilangan persepuluh detik saat kritis", () => {
  assert.equal(formatTime(null, t), "--:--");
  assert.equal(formatTime(NaN, t), "--:--");
  assert.equal(formatTime(180, t), "03:00");
  assert.equal(formatTime(3599.6, t), "1:00:00");
  assert.equal(formatTime(86400, t), "1 hari");
  assert.equal(formatTime(19.99, t, { tenths: true }), "00:19.9");
  assert.equal(formatTime(19.9, t, { tenths: true }), "00:19.9");
  assert.equal(formatTime(10.1, t, { tenths: true }), "00:10.1");
  assert.equal(formatTime(0.3, t, { tenths: true }), "00:00.3");
  assert.equal(formatTime(0, t, { tenths: true }), "00:00.0");
});

test("jam bersama meneruskan identitas Main dan menandai waktu kritis tanpa mengubah Report", () => {
  const Clock = buatPemuatJsx()("src/halaman/Analisa/komponen/game/komponen/Clock.jsx").default;
  let view;
  TestRenderer.act(() => { view = TestRenderer.create(React.createElement(Clock, { white: true, colorMoving: "w", low: true, "data-clock": "w", "data-running": true }, "00:19.9")); });
  const node = view.toJSON();
  assert.equal(node.props["data-clock"], "w");
  assert.equal(node.props["data-running"], true);
  assert.equal(node.props["data-low"], true);
  assert.equal(node.props.style.color, "#f08c8c");
  assert.doesNotMatch(node.props.className, /opacity-50/);
  assert.deepEqual(node.children, ["00:19.9"]);
  view.unmount();
});

test("adaptor Main memanggil Board, Name, Clock dan Evaluation Report serta meneruskan editor dan material", () => {
  const Board = () => null, Name = () => null, Clock = () => null, Evaluation = () => null, Rating = () => null;
  const muat = buatPemuatJsx({
    "src/halaman/Analisa/komponen/game/board.jsx": { default: Board },
    "src/halaman/Analisa/komponen/game/name.jsx": { default: Name },
    "src/halaman/Analisa/komponen/game/komponen/Clock.jsx": { default: Clock },
    "src/halaman/Analisa/komponen/game/komponen/Evaluation.jsx": { default: Evaluation },
    "src/components/svg/index.js": { RatingSVG: Rating },
    "src/modul/profil/index.js": { useKartuPemain: () => null },
    "src/lib/suara.js": { mainkanSuara: noop, SUARA: { ilegal: "ilegal" } },
    "src/halaman/Analisa/mesin/engine.js": { formatSquare: (sq) => ({ col: sq.charCodeAt(0) - 97, row: Number(sq[1]) - 1 }) },
    "src/halaman/MainCatur/domain.js": { namaPemain: (p) => p.name },
  });
  const PapanMain = muat("src/halaman/MainCatur/PapanMain.jsx").default;
  const calls = [];
  const setup = { w: { type: "human", name: "Player" }, b: { type: "engine", name: "Stockfish" } };
  const game = { moves: [{ color: "w", captured: "p", from: "e2", to: "e4" }, { color: "b", captured: "n", from: "e7", to: "e5" }], ply: 2, turn: "w", slide: false, atLive: true };
  const editor = { draft: { petak: { e4: "P" } }, bidak: "N" };
  let view;
  TestRenderer.act(() => { view = TestRenderer.create(React.createElement(PapanMain, { aktif: true, papanRef: { current: null }, fen: "8/8/8/8/4P3/8/8/8 w - - 0 1", game, setup, match: null, phase: "setup", orientasi: "w", editor, editorLetak: (...v) => calls.push(["letak", ...v]), editorPindah: (...v) => calls.push(["pindah", ...v]), terkunci: false, onLangkah: (...v) => calls.push(["langkah", ...v]), waktu: () => undefined, berpikir: false, end: null, resetTanda: 0, engines: [], t, terjemah: t })); });
  const board = view.root.findByType(Board);
  assert.equal(board.props.dataPetak, true);
  assert.equal(board.props.suaraAktif, false);
  assert.equal(board.props.terkunci, false);
  assert.deepEqual(board.props.editor.petak, { e4: "P" });
  board.props.editor.onLetak("e5", "N"); board.props.editor.onPindah("e4", null); board.props.analyzeMove("fen", { from: "e2", to: "e4" }, false, [], false);
  assert.deepEqual(calls, [["letak", "e5", "N"], ["pindah", "e4", null], ["langkah", { from: "e2", to: "e4" }, false, "fen"]]);
  assert.equal(view.root.findAllByType(Name).length, 2);
  assert.equal(view.root.findAllByType(Clock).length, 2);
  assert.equal(view.root.findAllByType(Evaluation).length, 1);
  assert.deepEqual(view.root.findAllByType(Name).map((n) => n.props.captured), [["n"], ["p"]]);
  assert.deepEqual(view.root.findAllByType(Clock).map((n) => n.props.children), ["--:--", "--:--"]);
  assert.equal(board.props.animation, false, "editor tidak meluncurkan bidak");
  const panah = [{ col: 4, row: 1 }, { col: 4, row: 3 }];
  panah.gaya = { color: "red", opacity: 1 };
  TestRenderer.act(() => { board.props.pushArrow(panah); });
  assert.equal(view.root.findByType(Board).props.arrows.length, 1);
  TestRenderer.act(() => { board.props.pushArrow(panah); });
  assert.equal(view.root.findByType(Board).props.arrows.length, 0);
  const props = { aktif: true, papanRef: { current: null }, fen: "8/8/8/8/4P3/8/8/8 w - - 0 1", game: { ...game, slide: true }, setup, match: null, phase: "playing", orientasi: "w", editor: null, terkunci: false, onLangkah: (...v) => calls.push(["langkah", ...v]), onAnimasiSelesai: (fen) => calls.push(["selesai", fen]), waktu: () => undefined, berpikir: false, end: null, resetTanda: 0, engines: [], t, terjemah: t };
  TestRenderer.act(() => { view.update(React.createElement(PapanMain, { ...props, animasiLangkah: false })); });
  assert.equal(view.root.findByType(Board).props.animation, false, "seret tidak diputar ulang walau game.slide masih aktif");
  TestRenderer.act(() => { view.update(React.createElement(PapanMain, { ...props, animasiLangkah: true })); });
  assert.equal(view.root.findByType(Board).props.animation, true, "klik dan langkah lawan tetap meluncur");
  view.root.findByType(Board).props.onAnimasiSelesai("fen-selesai");
  assert.deepEqual(calls.at(-1), ["selesai", "fen-selesai"]);
  assert.deepEqual(view.root.findByType(Evaluation).props.advantage, ["cp", "0"]);
  assert.equal(view.root.findByType(Evaluation).props.whiteMoving, true);
  const bantuan = [{ from: "e2", to: "e4", color: "#9fcf3f" }];
  const kartu = { b: { avatar: "/bot.svg" } };
  TestRenderer.act(() => { view.update(React.createElement(PapanMain, { ...props, fen: "8/8/8/8/4P3/8/8/8 b - - 0 1", panah: bantuan, lencana: { square: "e4", quality: "best" }, kartuPemain: kartu, evaluasi: { cp: 120 } })); });
  assert.deepEqual(view.root.findByType(Evaluation).props.advantage, ["cp", "-120"]);
  assert.equal(view.root.findByType(Evaluation).props.whiteMoving, false);
  assert.equal(view.root.findByType(Board).props.arrows[0].gaya.color, "#9fcf3f");
  assert.deepEqual(view.root.findByType(Board).props.arrows[0].map((titik) => [titik.col, titik.row]), [[4, 6], [4, 4]]);
  assert.equal(view.root.findAllByType(Name)[0].props.avatar, "/bot.svg");
  assert.equal(view.root.findByType(Rating).props.rating, "best");
  assert.deepEqual(view.root.findByType(Rating).props.style, { left: "61%", top: "51.5%", transform: "translate(-50%, -50%)" });
  TestRenderer.act(() => { view.update(React.createElement(PapanMain, { ...props, evaluasi: { mate: 0, cp: -1 } })); });
  assert.deepEqual(view.root.findByType(Evaluation).props.advantage, ["mate", "0"]);
  view.unmount();
});

test("Main Catur borrows the compact Analysis rail without applying it to Play Bots", () => {
  const css = readFileSync(new URL("../src/halaman/MainCatur/main-catur.css", import.meta.url), "utf8");
  const aturan = (selector) => {
    const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return css.match(new RegExp(`${escaped} \\{([^}]+)\\}`))?.[1] ?? "";
  };
  const tema = aturan(".main-catur.main-catur--main");
  assert.match(tema, /--main-line:\s*#5d5d5d/i);
  assert.match(tema, /--main-text:\s*#dedede/i);
  assert.match(aturan(".main-catur--main .main-catur__panel"), /padding:\s*12px/);
  assert.match(aturan(".main-catur--main .main-catur__panel"), /border-radius:\s*4px/);
  assert.match(aturan(".main-catur--main .main-catur__notasi-header"), /height:\s*36px/);
  assert.match(aturan(".main-catur--main .main-catur__nav"), /height:\s*32px/);
  assert.match(aturan(".main-catur--main .main-catur__notasi"), /height:\s*190px/);
  const main = readFileSync(new URL("../src/halaman/MainCatur/MainCatur.jsx", import.meta.url), "utf8");
  const bots = readFileSync(new URL("../src/halaman/PlayBots/PlayBots.jsx", import.meta.url), "utf8");
  assert.match(main, /className="main-catur main-catur--main"/);
  assert.doesNotMatch(bots, /main-catur--main/);
});
