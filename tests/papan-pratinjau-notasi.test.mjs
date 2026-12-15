import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import * as icons from "lucide-react";
import { riwayatDariPgn } from "../src/halaman/PapanAnalisis/posisi.js";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const { act } = TestRenderer;
const kosong = () => null;
const Piece = () => null;
const tema = { white: "#fff", black: "#000", highlight: "#ff0" };
const muatIkon = buatPemuatJsx({ "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children } });
const IkonMagnifierChecker = muatIkon("src/components/svg/ikon/IkonMagnifierChecker.jsx").default;
const IkonBalikPapan = muatIkon("src/components/svg/ikon/IkonBalikPapan.jsx").default;
const IkonHandPawn = muatIkon("src/components/svg/ikon/IkonHandPawn.jsx").default;
const IkonDocumentBookPawn = muatIkon("src/components/svg/ikon/IkonDocumentBookPawn.jsx").default;
const muat = buatPemuatJsx({
  "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children },
  "src/components/svg/index.js": { ...muatIkon("src/components/svg/index.js"), PieceSVG: Piece, IkonAwalPartai: kosong, IkonLangkahMundur: kosong, IkonLangkahMaju: kosong, IkonAkhirPartai: kosong, IkonResetPapan: IkonMagnifierChecker, IkonMagnifierChecker, IkonBalikPapan, IkonHandPawn, IkonDocumentBookPawn },
}, { "lucide-react": icons, "react-dom": { createPortal: (node) => node } });
const Panel = muat("src/halaman/PapanAnalisis/komponen/notasi/PanelNotasi.jsx").default;
const Preview = muat("src/halaman/PapanAnalisis/komponen/notasi/PratinjauNotasi.jsx").default;
const rect = { left: 280, right: 310, top: 370, bottom: 390, width: 30 };
const event = { currentTarget: { getBoundingClientRect: () => rect } };

function browser(t) {
  const w = globalThis.window, d = globalThis.document;
  const handlers = new Map();
  globalThis.window = { innerWidth: 320, innerHeight: 480,
    addEventListener: (name, fn) => handlers.set(name, fn),
    removeEventListener: (name) => handlers.delete(name),
  };
  globalThis.document = { body: {} };
  t.after(() => { if (w === undefined) delete globalThis.window; else globalThis.window = w; if (d === undefined) delete globalThis.document; else globalThis.document = d; });
  return handlers;
}

for (const mode of [{}, { duaKolom: true }, { pohon: true }]) {
  test(`hover notasi ${JSON.stringify(mode)} menampilkan posisi sesudah langkah tanpa navigasi`, (t) => {
    const handlers = browser(t);
    const riwayat = riwayatDariPgn("1. e4 e5 2. Nf3 *");
    const snapshot = JSON.stringify(riwayat);
    let target;
    const props = { aktif: true, pratinjauAktif: true, tema, setBidak: "alpha", orientasi: "b", riwayat, indeks: 0, navigasi: (i) => { target = i; }, label: (k) => k, labelPenilaian: (k) => k, analisa: { baris: [] }, gaya: {}, ...mode };
    let view;
    act(() => { view = TestRenderer.create(React.createElement(Panel, props)); });
    t.after(() => act(() => view.unmount()));
    const buttons = () => view.root.findAllByType("button").filter((b) => !!b.props.onMouseEnter);
    const popup = () => view.root.findAllByProps({ "data-uji": "pratinjau-notasi" });
    act(() => buttons()[0].props.onMouseEnter(event));
    assert.equal(target, undefined);
    assert.equal(popup()[0].props["data-fen"], riwayat[1].fen);
    assert.ok(popup()[0].props.className.includes("z-[950]"), "portal berada di atas area kerja z-900 dan di bawah pesan galat z-999");
    assert.equal(view.root.findAllByProps({ "data-petak-preview": "e4" }).length, 1);
    assert.equal(view.root.findAllByType(Piece).length, 32);
    assert.equal(view.root.findAllByType(Piece)[0].props.set, "alpha");
    assert.equal(popup()[0].findAll((n) => n.props["data-petak-preview"] !== undefined)[0].props["data-petak-preview"], "h1");
    assert.equal(popup()[0].findAll((n) => n.props["data-preview-akhir"] !== undefined).length, 2);
    assert.ok(popup()[0].props.style.left + 250 <= 312);
    assert.ok(popup()[0].props.style.top < rect.top, "popup pindah ke atas ketika ruang bawah kurang");
    act(() => handlers.get("keydown")({ key: "Escape" }));
    assert.equal(popup().length, 0);
    act(() => buttons()[1].props.onFocus(event));
    assert.equal(popup()[0].props["data-fen"], riwayat[2].fen);
    act(() => handlers.get("scroll")());
    assert.equal(popup().length, 0);
    act(() => buttons()[0].props.onMouseEnter(event));
    act(() => buttons()[0].props.onMouseLeave());
    assert.equal(popup().length, 0);
    act(() => buttons()[0].props.onMouseEnter(event));
    act(() => buttons()[0].props.onClick());
    assert.equal(target, 1);
    assert.equal(popup().length, 0);
    act(() => buttons()[0].props.onFocus(event));
    act(() => view.update(React.createElement(Panel, { ...props, aktif: false })));
    assert.equal(popup().length, 0);
    act(() => view.update(React.createElement(Panel, props)));
    assert.equal(popup().length, 0, "tab aktif kembali tidak membuka hover lama");
    act(() => buttons()[0].props.onFocus(event));
    act(() => view.update(React.createElement(Panel, { ...props, riwayat: riwayat.slice(0, 1) })));
    assert.equal(popup().length, 0);
    assert.equal(JSON.stringify(riwayat), snapshot);
  });
}

test("sakelar Pengaturan menonaktifkan pratinjau notasi dan menutup popup yang sedang terbuka", (t) => {
  browser(t);
  const riwayat = riwayatDariPgn("1. e4 e5 *");
  const props = { aktif: true, pratinjauAktif: false, tema, setBidak: "alpha", riwayat, indeks: 0, navigasi() {}, label: (k) => k, labelPenilaian: (k) => k, analisa: { baris: [] }, gaya: {} };
  let view;
  act(() => { view = TestRenderer.create(React.createElement(Panel, props)); });
  t.after(() => act(() => view.unmount()));
  const tombol = () => view.root.findAllByType("button").find((b) => !!b.props.onMouseEnter);
  const popup = () => view.root.findAllByProps({ "data-uji": "pratinjau-notasi" });
  act(() => tombol().props.onMouseEnter(event));
  assert.equal(popup().length, 0, "tidak ada popup saat preferensi dimatikan");
  act(() => view.update(React.createElement(Panel, { ...props, pratinjauAktif: true })));
  act(() => tombol().props.onMouseEnter(event));
  assert.equal(popup().length, 1, "popup muncul setelah preferensi dinyalakan");
  act(() => view.update(React.createElement(Panel, props)));
  assert.equal(popup().length, 0, "popup aktif langsung ditutup ketika preferensi dimatikan");
  act(() => tombol().props.onMouseEnter(event));
  assert.equal(popup().length, 0, "hover berikutnya tetap tidak menampilkan popup");
});

test("toolbar notasi memakai ikon Editor posisi dan Reset papan yang diminta pada ukuran 16 px", (t) => {
  const aksi = [];
  const props = {
    aktif: false,
    pratinjauAktif: false,
    tema,
    setBidak: "alpha",
    orientasi: "w",
    riwayat: riwayatDariPgn("1. e4 *"),
    indeks: 0,
    navigasi() {},
    onMulaiEditor: () => aksi.push("editor"),
    onResetPapan: () => aksi.push("reset"),
    balik() {},
    label: (kunci) => kunci,
    labelPenilaian: (kunci) => kunci,
    gaya: { ikon: "toolbar-icon", navTombol: "nav-icon" },
  };
  let view;
  act(() => { view = TestRenderer.create(React.createElement(Panel, props)); });
  t.after(() => act(() => view.unmount()));
  const editor = view.root.findByProps({ "aria-label": "editPosisi" }).findByType("svg");
  assert.equal(editor.props["data-glyph"], "hand-pawn");
  assert.equal(editor.props.width, 16);
  assert.equal(editor.props.height, 16);
  assert.equal(editor.props.fill, "currentColor");
  const reset = view.root.findByProps({ "aria-label": "resetPapan" }).findByType("svg");
  assert.equal(reset.props["data-glyph"], "tool-magnifier-checker-1");
  assert.equal(reset.props.width, 16);
  assert.equal(reset.props.height, 16);
  assert.equal(reset.props.fill, "#e3e3e3");
  act(() => view.root.findByProps({ "aria-label": "editPosisi" }).props.onClick());
  act(() => view.root.findByProps({ "aria-label": "resetPapan" }).props.onClick());
  assert.deepEqual(aksi, ["editor", "reset"]);
});

test("nama opening book yang dikenali menampilkan ikon document-book-pawn 20 px", (t) => {
  const nama = "King's Pawn Game (B00)";
  const props = {
    aktif: false,
    pratinjauAktif: false,
    tema,
    setBidak: "alpha",
    orientasi: "w",
    riwayat: riwayatDariPgn("1. e4 *"),
    indeks: 1,
    navigasi() {},
    balik() {},
    label: (kunci) => kunci,
    labelPenilaian: (kunci) => kunci,
    judulNotasi: nama,
    pembukaanDikenali: true,
    gaya: { ikon: "toolbar-icon", navTombol: "nav-icon" },
  };
  let view;
  act(() => { view = TestRenderer.create(React.createElement(Panel, props)); });
  t.after(() => act(() => view.unmount()));
  assert.equal(view.root.findByProps({ "data-uji": "judul-notasi" }).children[0], nama);
  const ikon = view.root.findByProps({ "data-glyph": "document-book-pawn" });
  assert.equal(ikon.props.width, 20);
  assert.equal(ikon.props.height, 20);
  act(() => view.update(React.createElement(Panel, { ...props, pembukaanDikenali: false })));
  assert.equal(view.root.findAllByProps({ "data-glyph": "document-book-pawn" }).length, 0);
  act(() => view.update(React.createElement(Panel, { ...props, pesan: "PGN tersalin" })));
  assert.equal(view.root.findAllByProps({ "data-glyph": "document-book-pawn" }).length, 1);
  assert.equal(view.root.findByProps({ "data-uji": "judul-notasi" }).children[0], nama, "pesan salin tidak lagi menggantikan judul pembukaan");
});

test("preview menyorot raja skak dan menolak FEN rusak", (t) => {
  browser(t);
  const props = { rect, tema, orientasi: "w", gerak: { fen: "7k/6Q1/5K2/8/8/8/8/8 b - - 0 1", from: "g6", to: "g7" } };
  let view;
  act(() => { view = TestRenderer.create(React.createElement(Preview, props)); });
  assert.equal(view.root.findByProps({ "data-preview-skak": "h8" }).type, "span");
  act(() => view.update(React.createElement(Preview, { ...props, gerak: { fen: "invalid" } })));
  assert.equal(view.toJSON(), null);
  act(() => view.unmount());
});
