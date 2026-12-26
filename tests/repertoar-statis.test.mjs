import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const { act } = TestRenderer;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

function lingkungan(orientasi = "auto") {
  const ConfigContext = React.createContext({ boardOrientation: [orientasi] });
  const load = buatPemuatJsx({
    "src/modul/sesi/preferensi.js": {
      ConfigContext,
      boardThemes: [{ white: "#ebecd0", black: "#779556", highlight: "#ffff00" }],
    },
    "src/components/chess/ChessPiece.jsx": {
      ChessPiece: ({ piece }) => React.createElement("span", { "data-piece": piece }),
    },
  });
  return load("src/halaman/LatihanRepertoar/PapanStatis.jsx").default;
}

async function renderStatis(props, orientasi) {
  const PapanStatis = lingkungan(orientasi);
  let tree;
  await act(async () => {
    tree = TestRenderer.create(React.createElement(PapanStatis, props));
  });
  return tree;
}

test("pratinjau Repertoar tetap renderer statis dengan papan dan petak non-interaktif", async () => {
  const tree = await renderStatis({
    fen: "4k3/8/8/8/8/8/4P3/4K3 w - - 0 1",
    ariaLabel: "Pratinjau posisi",
    terakhir: { from: "e2", to: "e4" },
  });
  const root = tree.root.findByProps({ role: "img", "aria-label": "Pratinjau posisi" });
  assert.equal(root.type, "div");
  const squares = tree.root.findAll((node) => node.props["data-petak"]);
  assert.equal(squares.length, 64);
  assert.ok(squares.every((node) => node.type === "div"));
  assert.ok(squares.every((node) => !node.props.onClick && !node.props.onPointerDown && !node.props.disabled));
  assert.equal(squares.find((node) => node.props["data-petak"] === "e2").props["data-bidak"], "P");
  assert.equal(squares.find((node) => node.props["data-petak"] === "e8").props["data-bidak"], "k");
  const highlighted = ["e4", "e2"].map((square) => {
    const node = squares.find((item) => item.props["data-petak"] === square);
    return node.findAll((child) => child.props.style?.backgroundColor === "rgba(255, 213, 79, 0.55)").length;
  });
  assert.deepEqual(highlighted, [1, 1]);
  assert.equal(tree.root.findAll((node) => node.props["data-bantu-pilih"]).length, 0);
  assert.equal(tree.root.findAll((node) => node.props["data-tanda-petak"]).length, 0);
  await act(async () => tree.unmount());
});

test("pratinjau statis mempertahankan preferensi orientasi tanpa mengubah koordinat FEN", async () => {
  const tree = await renderStatis({
    fen: "4k3/8/8/8/8/8/4P3/4K3 w - - 0 1",
    orientasi: "w",
    ariaLabel: "Pratinjau hitam",
  }, "b");
  const squares = tree.root.findAll((node) => node.props["data-petak"]);
  assert.equal(squares[0].props["data-petak"], "h1");
  assert.equal(squares.at(-1).props["data-petak"], "a8");
  assert.equal(squares.find((node) => node.props["data-petak"] === "e2").props["data-bidak"], "P");
  await act(async () => tree.unmount());
});
