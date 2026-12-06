import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import * as chess from "chess.js";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const kosong = () => null;
const muat = buatPemuatJsx({
  "src/halaman/Analisa/mesin/engine.js": { deformatSquare: kosong, formatSquare: kosong },
  "src/modul/sesi/preferensi.js": { ConfigContext: React.createContext(null), boardThemes: [] },
  "src/components/svg/index.js": { PieceSVG: kosong, RatingSVG: kosong, ResultSVG: kosong },
  "src/components/ui/index.js": { Gambar: kosong },
  "src/halaman/TekaTeki/papan/animasiBidak.js": { GESER_ISEPIC: { durasi: 300 } },
  "src/lib/suara.js": { aturVolumePengguna: kosong, aturKoleksiPengguna: kosong, aturSuaraAktif: kosong, mainkanSuara: kosong, suaraLangkah: kosong },
}, { "chess.js": chess });
const implementasi = muat("src/components/chess/Arrow.jsx");
const barrel = muat("src/components/chess/index.js");
const papan = muat("src/halaman/Analisa/komponen/game/board.jsx");

test("Arrow implementasi, barrel dan ekspor papan lama identik", () => {
  assert.deepEqual(Object.keys(implementasi), ["Arrow"]);
  assert.strictEqual(barrel.Arrow, implementasi.Arrow);
  assert.strictEqual(papan.Arrow, implementasi.Arrow);
  assert.equal(typeof papan.default, "object"); // komponen memo tetap menjadi default
});

test("bentuk petak tunggal, panah lurus dan panah kuda tetap pada kedua orientasi", () => {
  const kasus = [
    [[{ col: 0, row: 0 }], "div", "7656b2ac5b720f8325720d11a990bc0a90528e4bb58e296c6f1a9dda34ceb717", "b6d9047363abcbac1640a98c7ff4bdf5da6ea26194cb9c754cef0671253f3cef"],
    [[{ col: 1, row: 1 }, { col: 4, row: 1 }], "svg", "bb184b095d83246313fb52230fb269aba6067fb014937ff14644908a4b0d6832", "75dbe2ad56f133ce3ecf3931c7dfc0818c1c6f1091d52e6fbc7f3202415d0116"],
    [[{ col: 1, row: 1 }, { col: 2, row: 3 }], "svg", "f7934d23fa06360cf4805ef7e2d34331e596aa2e71dc19e57db9ed8781767386", "96a785609759649a045eaa9af76c83b155f359f8e8b490ee5576e0218ba01ad0"],
  ];
  for (const [move, tipe, putih, hitam] of kasus) for (const white of [true, false]) {
    const view = TestRenderer.create(React.createElement(barrel.Arrow, { move, white, squareSize: 40, class: "kelas-uji" }));
    const hasil = view.toJSON();
    assert.equal(hasil.type, tipe);
    assert.ok(hasil.props.className.includes("kelas-uji"));
    assert.equal(createHash("sha256").update(JSON.stringify(hasil)).digest("hex"), white ? putih : hitam);
    view.unmount();
  }
});
