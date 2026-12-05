import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import * as chess from "chess.js";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";
import * as implementasi from "../src/components/svg/util/getPropsDataset.js";
import * as barrel from "../src/components/svg/util/index.js";
import * as adaptor from "../src/halaman/Analisa/komponen/svg/getPropsDataset.js";

test("barrel JavaScript dan adaptor meneruskan named helper yang identik", () => {
  for (const modul of [implementasi, barrel, adaptor]) assert.deepEqual(Object.keys(modul), ["getPropsDataset"]);
  assert.strictEqual(barrel.getPropsDataset, implementasi.getPropsDataset);
  assert.strictEqual(adaptor.getPropsDataset, implementasi.getPropsDataset);
});

test("helper mempertahankan pemetaan kunci dan nilai Object.entries", () => {
  const simbol = Symbol("diabaikan");
  const objek = { angka: 0, kosong: null, hilang: undefined, aktif: false, "data-siap": "x", "": "kosong", 42: "numerik", [simbol]: "simbol" };
  const nested = { nilai: 7 };
  objek.objek = nested;
  const hasil = barrel.getPropsDataset(objek);
  assert.deepEqual(hasil, { "data-42": "numerik", "data-angka": 0, "data-kosong": null, "data-hilang": undefined, "data-aktif": false, "data-data-siap": "x", "data-": "kosong", "data-objek": nested });
  assert.strictEqual(hasil["data-objek"], nested);
  assert.deepEqual(Object.getOwnPropertySymbols(hasil), []);
  assert.deepEqual(barrel.getPropsDataset({}), {});
  assert.deepEqual(barrel.getPropsDataset(["a", "b"]), { "data-0": "a", "data-1": "b" });
  assert.deepEqual(barrel.getPropsDataset("ab"), { "data-0": "a", "data-1": "b" });
  assert.deepEqual(barrel.getPropsDataset(7), {});
  assert.throws(() => barrel.getPropsDataset(null), TypeError);
  assert.throws(() => barrel.getPropsDataset(undefined), TypeError);
});

test("tiga SVG menerapkan dataset dan menormalkan null atau undefined", () => {
  const muat = buatPemuatJsx({
    "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children },
  }, { "chess.js": chess });
  for (const [nama, props] of [["piece", { piece: "q", color: "w" }], ["rating", { rating: "best" }], ["result", { result: "draw" }]]) {
    const Komponen = muat(`src/halaman/Analisa/komponen/svg/${nama}.jsx`).default;
    for (const dataset of [undefined, null, { uji: "nilai", nomor: 7 }]) {
      const view = TestRenderer.create(React.createElement(Komponen, { ...props, dataset, size: 20 }));
      const div = view.root.findByType("div");
      assert.equal(div.props["data-uji"], dataset?.uji);
      assert.equal(div.props["data-nomor"], dataset?.nomor);
      view.unmount();
    }
  }
});
