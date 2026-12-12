import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { Chess } from "chess.js";
import { bidakDariNotasi } from "../src/halaman/PapanAnalisis/logika/bidakNotasi.js";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const awal = new Chess().fen();
test("ikon pion dan perwira mengikuti FEN dan warna, balasan memakai posisi setelah langkah", () => {
  assert.deepEqual(bidakDariNotasi(awal, "e4"), { piece: "p", color: "w" });
  assert.deepEqual(bidakDariNotasi(awal, "e5", "e4"), { piece: "p", color: "b" });
  assert.deepEqual(bidakDariNotasi(awal, "Nf3"), { piece: "n", color: "w" });
  assert.deepEqual(bidakDariNotasi(awal, "Nc6", "Nf3"), { piece: "n", color: "b" });
  const g = new Chess(); g.move("e4"); g.move("d5");
  assert.deepEqual(bidakDariNotasi(g.fen(), "exd5"), { piece: "p", color: "w" });
  assert.deepEqual(bidakDariNotasi(g.fen(), "Qxd5", "exd5"), { piece: "q", color: "b" });
  assert.deepEqual(bidakDariNotasi(g.fen(), "Bb5+"), { piece: "b", color: "w" });
  assert.equal(g.history().length, 2, "posisi pemilik tidak dimutasi");
});

test("rokade, en passant, promosi dan SAN tidak valid tidak menebak jenis bidak", () => {
  assert.deepEqual(bidakDariNotasi("r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1", "O-O"), { piece: "k", color: "w" });
  assert.deepEqual(bidakDariNotasi("r3k2r/8/8/8/8/8/8/R3K2R b KQkq - 0 1", "O-O-O"), { piece: "k", color: "b" });
  assert.deepEqual(bidakDariNotasi("7k/P7/8/8/8/8/8/7K w - - 0 1", "a8=Q+"), { piece: "p", color: "w" });
  const g = new Chess(); for (const m of ["e4", "a6", "e5", "d5"]) g.move(m);
  assert.deepEqual(bidakDariNotasi(g.fen(), "exd6"), { piece: "p", color: "w" });
  assert.equal(bidakDariNotasi(awal, "e5"), null);
  assert.equal(bidakDariNotasi(awal, "e5", "invalid"), null);
  assert.equal(bidakDariNotasi("invalid", "e4"), null);
  assert.equal(bidakDariNotasi(awal, ""), null);
});

test("komponen mempertahankan SAN dan memakai set bidak pilihan, fallback tanpa ikon", () => {
  const Piece = () => null;
  const muat = buatPemuatJsx({ "src/components/svg/index.js": { PieceSVG: Piece } });
  const Notasi = muat("src/halaman/PapanAnalisis/komponen/analisis/NotasiBidak.jsx").default;
  const view = TestRenderer.create(React.createElement(Notasi, { fen: awal, san: "e4", setBidak: "alpha" }));
  assert.equal(view.root.findByType(Piece).props.piece, "p");
  assert.equal(view.root.findByType(Piece).props.color, "w");
  assert.equal(view.root.findByType(Piece).props.set, "alpha");
  assert.match(view.root.findByProps({ "aria-hidden": "true" }).props.className, /bg-backgroundBlackClock/);
  const barisNotasi = view.root.findAllByType("span")[0];
  assert.ok(barisNotasi.props.className.includes("w-[5.5rem]") && barisNotasi.props.className.includes("text-center"));
  assert.match(barisNotasi.props.className, /whitespace-nowrap/);
  assert.doesNotMatch(barisNotasi.props.className, /bg-/);
  const teksPendek = view.root.findAllByType("span").find((s) => s.children.includes("e4"));
  assert.ok(teksPendek.props.className.includes("w-[3.75rem]") && teksPendek.props.className.includes("text-center"));
  view.update(React.createElement(Notasi, { fen: awal, san: "e5", langkahSebelum: "e4" }));
  assert.equal(view.root.findByType(Piece).props.color, "b");
  assert.match(view.root.findByProps({ "aria-hidden": "true" }).props.className, /bg-backgroundWhiteClock/);
  view.update(React.createElement(Notasi, { fen: "invalid", san: "Raxb8=Q+" }));
  assert.equal(view.root.findAllByType(Piece).length, 0);
  assert.match(view.root.findByProps({ "aria-hidden": "true" }).props.className, /size-6.*shrink-0/);
  assert.ok(view.root.findAllByType("span").some((s) => s.children.includes("Raxb8=Q+")), "SAN panjang tetap utuh dan tidak dipaksa sama lebar dengan SAN pendek");
  view.unmount();
});
