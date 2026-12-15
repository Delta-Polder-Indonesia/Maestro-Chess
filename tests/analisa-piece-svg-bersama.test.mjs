import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

function TooltipTiruan({ children }) { return children; }
const muat = buatPemuatJsx({ "src/components/ui/tooltip.jsx": { TooltipLabel: TooltipTiruan } });
const implementasi = muat("src/components/svg/catur/piece.jsx");
const barrel = muat("src/components/svg/index.js");
const adaptor = muat("src/halaman/Analisa/komponen/svg/piece.jsx");

test("implementasi, barrel dan adaptor PieceSVG beridentitas sama", () => {
  assert.deepEqual(Object.keys(implementasi), ["default"]);
  assert.deepEqual(Object.keys(adaptor), ["default"]);
  assert.strictEqual(barrel.PieceSVG, implementasi.default);
  assert.strictEqual(adaptor.default, implementasi.default);
});

test("semua bentuk bidak inline tetap untuk kedua warna", () => {
  const bentuk = {
  "pw": "71fa7acf43e64ee720440250f391193f057bf5bf9064a4416436e35a1881bc54",
  "pb": "3df4a3a4f9ba390efc7a277ca37a5df931af6746e9b6cd92ea37a4206bab04a9",
  "nw": "41f2d25101001c881eb0ec58dce4bf125f6c6264e6753c9a0db68144a0866c57",
  "nb": "f7787df54fbf6ec636a80175d6ef60dd0ccdeb0b140b420f23bd9c7c7f40ccf0",
  "bw": "776dfc0e21654963db6bf6581a7998ad77804767c633ee09016516988131cf88",
  "bb": "b0f9f1b4220fc5573133e1f550c53cacb7c12a12f074ca3fea7a2bbede07f2cb",
  "rw": "a24ddecbdbe4735b54703c3265aa037049db7b9492cc3f2e1524993cad72b3c7",
  "rb": "8649d73c4eeb537ae0f514357322d629d471c209a30f067e56975d32e21a8ee7",
  "qw": "842d5a0750cac465404618453ad7d5d6764a5d9b44f9313cbabea5d9a4d839d8",
  "qb": "63d98903964a7d278be0188dbb60a349b03813f5f770c3f20ad7a8b0a0873053",
  "kw": "ab13a2a5cbfe3ded214960b08824fa03e65e76543ee95cac84fcaed8c2b37a74",
  "kb": "23c5e966f930963cdbb67148517905bd629f0d048397d8b88faba72cc417cafe"
};
  for (const [kode, hash] of Object.entries(bentuk)) {
    const view = TestRenderer.create(React.createElement(barrel.PieceSVG, { piece: kode[0], color: kode[1], size: 32 }));
    const svg = view.root.findByType("svg");
    assert.equal(svg.props.width, 32);
    assert.equal(svg.props.height, 32);
    assert.equal(createHash("sha256").update(JSON.stringify(view.toJSON())).digest("hex"), hash);
    view.unmount();
  }
});

test("set aset, fallback, dataset, drag dan label tooltip dipertahankan", () => {
  const style = { opacity: 0.5 };
  const view = TestRenderer.create(React.createElement(barrel.PieceSVG, {
    piece: "q", color: "w", size: 32, set: "3d_wood", title: "Menteri", draggable: true,
    dataset: { sq: "e4", "dontcleandrag": true }, className: "kelas-uji", style,
  }));
  assert.equal(view.root.findByType(TooltipTiruan).props.label, "Menteri");
  const div = view.root.findByType("div");
  assert.equal(div.props["data-sq"], "e4");
  assert.equal(div.props["data-dontcleandrag"], true);
  assert.equal(div.props.draggable, true);
  assert.equal(div.props.className, "kelas-uji");
  assert.strictEqual(div.props.style, style);
  const img = div.findByType("img");
  assert.equal(img.props.src, "/bidak/3d_wood/wq.png");
  assert.equal(img.props.draggable, false);
  assert.equal(img.props.alt, "");
  view.update(React.createElement(barrel.PieceSVG, { piece: "q", color: "b", size: 32, set: "tidak-ada" }));
  assert.equal(view.root.findAllByType("img").length, 0);
  assert.equal(view.root.findAllByType("svg").length, 1);
  view.unmount();
});
