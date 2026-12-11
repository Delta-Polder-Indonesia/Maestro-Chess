import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { namaPembukaanPadaPosisi as nama } from "../src/halaman/Analisa/komponen/menu/analysis/moves/movesData.js";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";
import { analisa as id } from "../src/lib/terjemahan/id/analisa.js";
import { analisa as en } from "../src/lib/terjemahan/en/analisa.js";

const moves = [{}, { moveRating: "book", comment: "King's Pawn (B00)" }, { moveRating: "book", comment: "Sicilian Defense (B20)" }, { moveRating: "best", comment: "Great move" }, undefined, { moveRating: "mistake", comment: "Mistake" }];

test("nama opening mengikuti posisi lalu bertahan sampai akhir tanpa mengambil opening masa depan", () => {
  assert.equal(nama(moves, 0), "");
  assert.equal(nama(moves, 1), "King's Pawn (B00)");
  assert.equal(nama(moves, 2), "Sicilian Defense (B20)");
  assert.equal(nama(moves, 5), "Sicilian Defense (B20)");
  assert.equal(nama(moves, 1), "King's Pawn (B00)");
  assert.equal(nama([{}, { moveRating: "best", comment: "Not opening" }], 1), "");
  assert.equal(nama([], 0), "");
});

test("variasi hanya memakai prefix partai dan variasi yang sudah dilalui", () => {
  const customLine = { moveNumber: 0, moves: [{ moveRating: "good" }, { moveRating: "book", comment: "Other opening (C00)" }, { moveRating: "best" }] };
  assert.equal(nama(moves, 1, customLine), "King's Pawn (B00)");
  customLine.moveNumber = 1;
  assert.equal(nama(moves, 1, customLine), "Other opening (C00)");
  customLine.moveNumber = 2;
  assert.equal(nama(moves, 1, customLine), "Other opening (C00)");
  customLine.moveNumber = -1;
  assert.equal(nama(moves, 2, customLine), "Sicilian Defense (B20)");
});

test("baris nama tetap tampil saat komentar berubah dan dibersihkan pada partai baru, ID/EN", () => {
  for (const kamus of [id, en]) {
    const muat = buatPemuatJsx({ "src/lib/i18n.jsx": { useI18n: () => ({ t: (key) => key.split('.').reduce((obj, k) => obj[k], { analisa: kamus }) }) } });
    const Komponen = muat("src/halaman/Analisa/komponen/menu/analysis/moves/namaPembukaan.jsx").default;
    const view = TestRenderer.create(React.createElement(Komponen, { moves, moveNumber: 5 }));
    assert.ok(JSON.stringify(view.toJSON()).includes("Sicilian Defense (B20)"));
    assert.ok(JSON.stringify(view.toJSON()).includes(kamus.langkah.namaPembukaan));
    view.update(React.createElement(Komponen, { moves: [{}], moveNumber: 0 }));
    assert.ok(!JSON.stringify(view.toJSON()).includes("Sicilian"));
    assert.ok(JSON.stringify(view.toJSON()).includes(kamus.langkah.pembukaanBelumDikenali));
    view.unmount();
  }
});
