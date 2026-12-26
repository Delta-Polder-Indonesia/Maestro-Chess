import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const { act } = TestRenderer;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

async function render(element) {
  let tree;
  await act(async () => { tree = TestRenderer.create(element); });
  return tree;
}

test("adapter Repertoar meneruskan prop fitur dan konteks aktif tanpa subset", async () => {
  let diterima;
  function Adapter(props) {
    diterima = props;
    return React.createElement("adapter-repertoar");
  }
  const load = buatPemuatJsx({
    "src/halaman/LatihanRepertoar/PapanRepertoar.jsx": { default: Adapter },
    "src/halaman/LatihanRepertoar/PapanStatis.jsx": { default: () => null },
    "src/halaman/LatihanRepertoar/SimpulPohon.jsx": { SimpulPohon: () => null },
    "src/components/svg/index.js": { RepertoarBack: () => null },
  });
  const { PapanTekaTeki, KonteksRepertoarAktif } = load("src/halaman/LatihanRepertoar/sumberBersama.jsx");
  const tanda = { panah: [{ from: "e2", to: "e4", warna: "yellow" }], petak: { e2: "green" } };
  const onJatuh = () => {};
  const tree = await render(React.createElement(
    KonteksRepertoarAktif.Provider,
    { value: false },
    React.createElement(PapanTekaTeki, {
      fen: "4k3/8/8/8/8/8/4P3/4K3 w - - 0 1",
      orientasi: "b",
      terpilih: "e2",
      sasaran: ["e3", "e4"],
      tanda,
      setBidak: "merida",
      tema: 2,
      tampilKoordinat: "semua",
      onJatuh,
    }),
  ));
  assert.equal(diterima.fen, "4k3/8/8/8/8/8/4P3/4K3 w - - 0 1");
  assert.equal(diterima.warna, "b");
  assert.equal(diterima.aktif, false);
  assert.equal(diterima.terpilih, "e2");
  assert.deepEqual(diterima.sasaran, ["e3", "e4"]);
  assert.equal(diterima.tanda, tanda);
  assert.equal(diterima.setBidak, "merida");
  assert.equal(diterima.tema, 2);
  assert.equal(diterima.tampilKoordinat, "semua");
  assert.equal(diterima.onJatuh, onJatuh);
  await act(async () => tree.unmount());
});

test("PapanRepertoar mempertahankan intent dan underpromotion pada callback lama", async () => {
  let papan;
  function Board(props) {
    papan = props;
    return React.createElement("papan-teki");
  }
  const panggilan = [];
  const load = buatPemuatJsx({
    "src/components/chess/useUkuranPapan.js": { default: () => 420 },
    "src/halaman/TekaTeki/papan/papanTekaTeki.jsx": { default: Board },
  });
  const Adapter = load("src/halaman/LatihanRepertoar/PapanRepertoar.jsx").default;
  const tree = await render(React.createElement(Adapter, {
    fen: "1r5k/P7/8/8/8/8/8/7K w - - 0 1",
    warna: "b",
    aktif: true,
    terkunci: false,
    resetTanda: "kartu-promosi",
    atributPapan: { role: "grid" },
    onJatuh: (...args) => panggilan.push(args),
  }));
  assert.equal(papan.pihak, "b");
  assert.equal(papan.ukuran, 420);
  assert.equal(papan.terkunci, false);
  assert.equal(papan.resetTanda, "kartu-promosi");
  assert.deepEqual(papan.atributPapan, { role: "grid" });
  await act(async () => papan.onLangkah({ from: "a7", to: "b8", promotion: "n" }));
  assert.deepEqual(panggilan, [["a7", "b8", "n"]]);
  await act(async () => tree.unmount());
});
