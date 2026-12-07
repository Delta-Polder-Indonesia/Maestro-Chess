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
