import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const muat = buatPemuatJsx({
  "src/halaman/Analisa/komponen/game/komponen/Coronation.jsx": { default: () => null },
  "src/components/chess/ChessPiece.jsx": { ChessPiece: () => null },
});

test("CapturedPieces implementasi, barrel named dan adaptor default identik", () => {
  const implementasi = muat("src/halaman/Analisa/komponen/game/komponen/CapturedPieces.jsx");
  const barrel = muat("src/halaman/Analisa/komponen/game/komponen/index.js");
  const adaptor = muat("src/halaman/Analisa/komponen/game/capturedPieces.jsx");
  assert.deepEqual(Object.keys(implementasi), ["default"]);
  assert.deepEqual(Object.keys(adaptor), ["default"]);
  assert.strictEqual(barrel.CapturedPieces, implementasi.default);
  assert.strictEqual(adaptor.default, implementasi.default);
});

test("bidak tertangkap menyerahkan ukuran ke wrapper untuk PNG, SVG eksternal, dan CBurnett", () => {
  const ConfigContext = React.createContext({});
  const nyata = buatPemuatJsx({
    "src/modul/sesi/preferensi.js": { ConfigContext },
    "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children },
  });
  const CapturedPieces = nyata("src/halaman/Analisa/komponen/game/komponen/CapturedPieces.jsx").default;
  const { ChessPiece } = nyata("src/components/chess/ChessPiece.jsx");
  for (const set of ["classic", "merida", "cburnett"]) {
    let view;
    TestRenderer.act(() => { view = TestRenderer.create(React.createElement(ConfigContext.Provider, { value: { pieceSet: [set], materialDisplay: ["all"] } }, React.createElement(CapturedPieces, { white: true, pieces: ["p", "p", "q"], advantage: 1 }))); });
    const pieces = view.root.findAllByType(ChessPiece);
    assert.equal(pieces.length, 3);
    for (const piece of pieces) {
      assert.equal(piece.props.size, null, "tidak ada inline 45px yang menimpa tinggi responsif");
      assert.match(piece.props.className, /w-\[10px\]/);
      assert.match(piece.props.className, /group-data-\[panel-sejajar=true\]\/papan:w-\[17px\]/);
    }
    const gambar = view.root.findAllByType(set === "cburnett" ? "svg" : "img");
    assert.equal(gambar.length, 3);
    for (const node of gambar) {
      assert.equal(node.props.width, null);
      assert.equal(node.props.height, null);
      if (set !== "cburnett") {
        assert.equal(node.props.style.width, null);
        assert.equal(node.props.style.height, null);
        assert.match(node.props.src, set === "classic" ? /^\/bidak\/classic\// : /^\/bidak\/merida\//);
      }
    }
    const wrapper = view.root.findAll((node) => node.type === "div" && node.props.className?.includes("[&>img]:h-full"));
    assert.equal(wrapper.length, 3, "CSS adaptif tetap mengisi wrapper 10/17px");
    TestRenderer.act(() => view.unmount());
  }
  let mandiri;
  TestRenderer.act(() => { mandiri = TestRenderer.create(React.createElement(ChessPiece, { piece: "P", set: "classic" })); });
  assert.deepEqual(mandiri.root.findByType("img").props.style, { width: 45, height: 45 }, "consumer lain mempertahankan ukuran bawaan");
  TestRenderer.act(() => mandiri.unmount());
});
