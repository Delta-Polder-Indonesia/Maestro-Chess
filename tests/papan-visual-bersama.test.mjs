import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import TestRenderer from "react-test-renderer";
import { PapanVisual } from "./bantuPapanVisual.mjs";
import { daftarGridPapan, petakTerang } from "../src/modul/papan/index.js";

test("kerangka visual merender 64 petak, meneruskan atribut dan menjaga urutan slot pada flip", () => {
  const make = (sisi) => React.createElement(PapanVisual, {
    role: "group", style: { width: 320 },
    sebelum: React.createElement("span", { "data-slot": "sebelum" }),
    petak: daftarGridPapan(sisi).map(({ petak, kolom, baris }) => React.createElement("div", {
      key: petak, "data-petak": petak, style: { backgroundColor: petakTerang(kolom, baris) ? "white" : "black" },
    }, React.createElement("span", { "data-slot": "bidak" }), React.createElement("span", { "data-slot": "sorot" }))),
    sesudah: React.createElement("svg", { "data-slot": "panah" }),
  });
  const view = TestRenderer.create(make("w"));
  for (const sisi of ["w", "b"]) {
    if (sisi === "b") view.update(make(sisi));
    const root = view.toJSON();
    assert.equal(root.props.role, "group");
    assert.equal(root.props.style.width, 320);
    assert.equal(root.children.length, 66);
    assert.equal(root.children[0].props["data-slot"], "sebelum");
    assert.equal(root.children[65].props["data-slot"], "panah");
    for (const [i, item] of root.children.slice(1, 65).entries()) {
      const { petak, kolom, baris } = daftarGridPapan(sisi)[i];
      assert.equal(item.props["data-petak"], petak);
      assert.equal(item.props.style.backgroundColor, petakTerang(kolom, baris) ? "white" : "black");
      assert.deepEqual(item.children.map((n) => n.props["data-slot"]), ["bidak", "sorot"]);
    }
  }
  view.unmount();
});

test("primitive visual mempertahankan node, urutan sorot, atribut bidak dan panah", () => {
  function SVG(props) { return React.createElement("i", { "data-piece": props.piece, "data-color": props.color, "data-size": props.size, "data-set": props.set, className: props.className }); }
  function ArrowStub(props) { return React.createElement("b", { "data-arrow": props.move, className: props.class }); }
  const node = PapanVisual.petak("button", { "data-petak": "e4" },
    PapanVisual.sorot("span", { "data-sorot": "akhir" }),
    PapanVisual.sorot("span", { "data-sorot": "pilih" }),
    PapanVisual.bidak({ piece: "N", size: "100%", set: "merida", className: "asli", adaptif: false, komponen: SVG }),
    PapanVisual.panah("polygon", { "data-panah": "teka", points: "0,0 1,1" }),
    PapanVisual.panah("arrow", { move: "e2e4", class: "report" }, ArrowStub));
  const view = TestRenderer.create(node); const result = view.toJSON();
  assert.equal(result.type, "button"); assert.equal(result.props["data-petak"], "e4");
  assert.deepEqual(result.children.map((c) => c.type), ["span", "span", "i", "polygon", "b"]);
  assert.deepEqual(result.children.slice(0, 2).map((c) => c.props["data-sorot"]), ["akhir", "pilih"]);
  assert.deepEqual(result.children[2].props, { "data-piece": "n", "data-color": "w", "data-size": "100%", "data-set": "merida", className: "asli" });
  assert.equal(result.children[3].props.points, "0,0 1,1"); assert.equal(result.children[4].props["data-arrow"], "e2e4");
  view.update(PapanVisual.bidak({ piece: "q", color: "b", size: 40, set: "cburnett", adaptif: false, komponen: SVG }));
  assert.equal(view.toJSON().props["data-color"], "b"); view.unmount();
});

test("prioritas sorotan eksplisit konsisten tanpa wrapper tambahan", () => {
  const lapisan = PapanVisual.sorotan([
    { jenis: "span", prioritas: 60, atribut: { "data-sorot": "tanda" } },
    null,
    { jenis: "span", prioritas: 10, atribut: { "data-sorot": "akhir" } },
    { jenis: "span", prioritas: 50, atribut: { "data-sorot": "pilih" } },
  ]);
  const view = TestRenderer.create(PapanVisual.petak("div", {}, lapisan));
  assert.deepEqual(view.toJSON().children.map((node) => node.props["data-sorot"]), ["akhir", "pilih", "tanda"]);
  view.unmount();
});
