import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";
import { orientasiEfektif } from "../src/modul/papan/geometri.js";

const { act } = TestRenderer;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const noop = () => {};

function nilaiConfig(overrides = {}) {
  return {
    boardTheme: [0],
    pieceSet: ["cburnett"],
    autoPromote: [false, noop],
    boardOrientation: ["auto", noop],
    coordinates: ["edge", noop],
    showLegalMoves: [true, noop],
    moveHighlight: [true, noop],
    ...overrides,
  };
}

function lingkunganLearn(value) {
  const ConfigContext = React.createContext(value);
  const load = buatPemuatJsx({
    "src/components/svg/index.js": {
      PieceSVG: ({ piece, color }) => React.createElement("span", { "data-piece": piece, "data-color": color }),
    },
    "src/modul/sesi/preferensi.js": {
      ConfigContext,
      boardThemes: [{ white: "#fff", black: "#000", highlight: "#ff0" }],
    },
    "src/halaman/Learn/usePelajaran.js": {
      useBahasaPelajaran: () => ({ t: (key) => key }),
    },
  });
  return { ConfigContext, PapanPelajaran: load("src/halaman/Learn/PapanPelajaran.jsx").default };
}

async function papanLearn(value, props = {}) {
  const env = lingkunganLearn(value);
  let view;
  const tree = (nextValue, nextProps = {}) => React.createElement(
    env.ConfigContext.Provider,
    { value: nextValue },
    React.createElement(env.PapanPelajaran, {
      fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
      t: (key) => key,
      ...nextProps,
    }),
  );
  await act(async () => { view = TestRenderer.create(tree(value, props)); });
  return {
    view,
    update: async (nextValue, nextProps = {}) => {
      await act(async () => { view.update(tree(nextValue, nextProps)); });
    },
  };
}

function petak(view) {
  return view.root.findAll((node) => node.props["data-petak"] && node.props.role === "gridcell");
}

test("preferensi orientasi memakai auto sebagai fallback dan hanya menerima w/b", () => {
  assert.equal(orientasiEfektif("auto", "b"), "b");
  assert.equal(orientasiEfektif("w", "b"), "w");
  assert.equal(orientasiEfektif("b", "w"), "b");
  assert.equal(orientasiEfektif("tidak-valid", "b"), "b");
  assert.equal(orientasiEfektif(undefined, "w"), "w");
});

test("papan Learn mempertahankan orientasi langkah pada auto dan mengikuti override global", async () => {
  const initial = nilaiConfig();
  const board = await papanLearn(initial, { orientasi: "b" });
  try {
    assert.equal(petak(board.view)[0].props["data-petak"], "h1");
    await board.update(nilaiConfig({ boardOrientation: ["w", noop] }), { orientasi: "b" });
    assert.equal(petak(board.view)[0].props["data-petak"], "a8");
    await board.update(nilaiConfig({ boardOrientation: ["b", noop] }), { orientasi: "w" });
    assert.equal(petak(board.view)[0].props["data-petak"], "h1");
    await board.update(nilaiConfig({ boardOrientation: ["tidak-valid", noop] }), { orientasi: "w" });
    assert.equal(petak(board.view)[0].props["data-petak"], "a8");
  } finally {
    await act(async () => board.view.unmount());
  }
});

test("preferensi koordinat, langkah legal, dan sorot langkah Learn memakai konteks yang sama", async () => {
  const initial = nilaiConfig({ coordinates: ["no", noop], showLegalMoves: [false, noop], moveHighlight: [false, noop] });
  const board = await papanLearn(initial, { orientasi: "w", langkahAkhir: { from: "e2", to: "e4" } });
  try {
    assert.equal(board.view.root.findAll((node) => node.props["data-koordinat"]).length, 0);
    assert.equal(board.view.root.findAll((node) => node.props["data-langkah-akhir"] === "true").length, 0);
    await board.update(nilaiConfig({ coordinates: ["all", noop], showLegalMoves: [true, noop], moveHighlight: [true, noop] }), { orientasi: "w", langkahAkhir: { from: "e2", to: "e4" } });
    assert.equal(board.view.root.findAll((node) => node.props["data-koordinat"] === "file").length, 64);
    assert.equal(board.view.root.findAll((node) => node.props["data-koordinat"] === "rank").length, 64);
    assert.equal(board.view.root.findAll((node) => node.props["data-langkah-akhir"] === "true").length, 2);
    await act(async () => petak(board.view).find((node) => node.props["data-petak"] === "e2").props.onClick());
    assert.ok(board.view.root.findAll((node) => node.props["data-legal"] === "true").length > 0);
    await board.update(nilaiConfig({ coordinates: ["edge", noop], showLegalMoves: [false, noop], moveHighlight: [true, noop] }), { orientasi: "w", langkahAkhir: { from: "e2", to: "e4" } });
    assert.equal(board.view.root.findAll((node) => node.props["data-koordinat"] === "file").length, 8);
    assert.equal(board.view.root.findAll((node) => node.props["data-koordinat"] === "rank").length, 8);
    assert.equal(board.view.root.findAll((node) => node.props["data-legal"] === "true").length, 0);
  } finally {
    await act(async () => board.view.unmount());
  }
});

test("kontrol orientasi menyimpan pilihan dan provider memulihkannya setelah reload", async () => {
  const storage = new Map();
  const previous = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: { getItem: (key) => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, String(value)) },
  });
  try {
    const base = buatPemuatJsx();
    const { ConfigContext } = base("src/modul/sesi/configKonteks.js");
    const { boardThemes } = base("src/modul/sesi/boardThemes.js");
    const { bacaTeks, tulis } = base("src/modul/sesi/penyimpanan.js");
    const Provider = base("src/modul/sesi/ConfigContextProvider.jsx").default;
    function PilihRingkas(props) {
      return React.createElement("div", { "data-picker": props.ariaLabel, "data-value": props.nilai });
    }
    const load = buatPemuatJsx({
      "src/modul/sesi/preferensi.js": { ConfigContext, boardThemes, bacaTeks, tulis },
      "src/lib/i18n.jsx": { useI18n: () => ({ t: (key) => key }) },
      "src/halaman/Pengaturan/komponen/index.js": { BarisPengaturan: ({ children }) => React.createElement("div", null, children) },
      "src/components/ui/index.js": { PilihRingkas },
      "src/components/chess/index.js": {
        DAFTAR_SET_BIDAK: [{ id: "cburnett", nama: "Cburnett" }], BIDAK_PRATINJAU: [], SET_BAWAAN: "cburnett",
        idSetBidak: (value) => value, urlBidak: () => "",
      },
    });
    const Themes = load("src/halaman/Pengaturan/komponen/themes.jsx").default;
    const tree = () => React.createElement(Provider, null, React.createElement(Themes));
    const picker = (view) => view.root.findAllByType(PilihRingkas).find((node) => node.props.ariaLabel === "analisa.pengaturan.orientasiPapan");
    let view;
    await act(async () => { view = TestRenderer.create(tree()); });
    try {
      assert.equal(picker(view).props.nilai, "auto");
      await act(async () => { picker(view).props.onChange("b"); });
      assert.equal(storage.get("maestro-analisa-boardOrientation"), "b");
      assert.equal(picker(view).props.nilai, "b");
    } finally {
      await act(async () => view.unmount());
    }
    await act(async () => { view = TestRenderer.create(tree()); });
    try {
      assert.equal(picker(view).props.nilai, "b", "nilai tersimpan harus dibaca saat provider dibuat ulang");
    } finally {
      await act(async () => view.unmount());
    }
  } finally {
    if (previous) Object.defineProperty(globalThis, "localStorage", previous);
    else delete globalThis.localStorage;
  }
});

test("Variants membaca boardOrientation pada render awal", async () => {
  const load = buatPemuatJsx({
    "src/components/chess/PieceIcon.tsx": { PieceSprite: () => null },
    "src/components/chess/PromotionPicker.tsx": { PromotionPicker: () => null },
    "src/components/chess/OutcomeMarks.tsx": { OutcomeMarks: () => null },
    "src/components/chess/QualityIcon.tsx": { QualityBadge: () => null },
  }, {
    "react-i18next": { useTranslation: () => ({ t: (key) => key }) },
    "@lichess-org/chessground/state": { defaults: () => ({ drawable: { brushes: {} } }) },
  });
  const { ConfigContext } = load("src/modul/sesi/configKonteks.js");
  const { VariantBoard } = load("src/halaman/Variants/VariantBoard.tsx");
  const { parsePosition } = load("src/halaman/Variants/fen.ts");
  const position = parsePosition("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");
  for (const [preferensi, fallback, pertama] of [["auto", "w", "a8"], ["w", "b", "a8"], ["b", "w", "h1"]]) {
    let view;
    const config = { boardOrientation: [preferensi, () => {}], coordinates: ["edge"], showLegalMoves: [true], moveHighlight: [true], animationSpeed: ["normal"], autoPromote: [false], animateMoves: [true] };
    await act(async () => {
      view = TestRenderer.create(React.createElement(
        ConfigContext.Provider,
        { value: config },
        React.createElement(VariantBoard, { position, orientation: fallback }),
      ));
    });
    const petak = view.root.findAll((node) => typeof node.props["data-sq"] === "string");
    assert.equal(petak.length, 64);
    assert.equal(petak[0].props["data-sq"], pertama);
    await act(async () => view.unmount());
  }
});

test("provider dan kontrol Pengaturan memakai kunci boardOrientation yang sama", async () => {
  const storage = new Map();
  const previous = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: { getItem: (key) => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, String(value)) },
  });
  try {
    const load = buatPemuatJsx({
      "src/modul/pekerjaan/index.js": { KUNCI_FITUR: {}, ID_DRAF_IMPOR: "draf:uji", pekerjaan: {}, buatIdDrafImpor: () => "draf:uji" },
    });
    const Provider = load("src/modul/sesi/ConfigContextProvider.jsx").default;
    const { ConfigContext } = load("src/modul/sesi/configKonteks.js");
    let current;
    function Probe() { current = React.useContext(ConfigContext); return null; }
    let view;
    await act(async () => { view = TestRenderer.create(React.createElement(Provider, null, React.createElement(Probe))); });
    assert.equal(current.boardOrientation[0], "auto");
    await act(async () => { current.boardOrientation[1]("b"); });
    assert.equal(current.boardOrientation[0], "b");
    assert.equal(storage.has("maestro-analisa-boardOrientation"), false, "setter provider tetap tidak menulis otomatis");
    await act(async () => view.unmount());

    storage.set("maestro-analisa-boardOrientation", "w");
    await act(async () => { view = TestRenderer.create(React.createElement(Provider, null, React.createElement(Probe))); });
    assert.equal(current.boardOrientation[0], "w");
    await act(async () => view.unmount());
  } finally {
    if (previous) Object.defineProperty(globalThis, "localStorage", previous);
    else delete globalThis.localStorage;
  }
});
