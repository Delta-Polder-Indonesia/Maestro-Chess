import test from "node:test";
import assert from "node:assert/strict";
import { Chess } from "chess.js";
import { daftarGridPapan, titikKePetak } from "../src/modul/papan/index.js";
import { bacaDraft, fenDraft, fenValid, ubahPetak, FEN_KOSONG } from "../src/halaman/PapanAnalisis/logika/editorPosisi.js";

test("editor mempertahankan draft FEN dan koordinat core pada kedua orientasi", () => {
  const root = new Chess().fen();
  const draft = bacaDraft(root);
  const rect = { left: 10, top: 50, width: 400, height: 400 };
  for (const orientasi of ["w", "b"]) {
    for (const { petak, kolom, baris } of daftarGridPapan(orientasi)) {
      assert.equal(titikKePetak(rect.left + (kolom + 0.5) * 50, rect.top + (baris + 0.5) * 50, rect, orientasi), petak);
      assert.equal(bacaDraft(fenDraft(draft)).petak[petak], draft.petak[petak]);
    }
    assert.equal(titikKePetak(410, 100, rect, orientasi), null);
    assert.equal(fenDraft(draft), root, "flip tidak mengubah draft/FEN");
  }
});

test("operasi editor bebas legalitas mempertahankan giliran dan metadata sesuai kebijakan draft", () => {
  let d = bacaDraft(new Chess().fen());
  d = ubahPetak(d, "h1", "h4");
  assert.equal(d.petak.h4, "R"); assert.equal(d.petak.h1, undefined);
  assert.equal(d.rokade, "Qkq"); assert.equal(d.giliran, "w");
  d = ubahPetak(d, null, "e4", "q");
  assert.equal(d.petak.e4, "q");
  d = ubahPetak(d, "e4", null);
  assert.equal(d.petak.e4, undefined);
  assert.equal(fenValid(FEN_KOSONG), false);
  const ep = "4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1";
  assert.equal(fenDraft(bacaDraft(ep)), ep);
  assert.equal(fenValid(ep), true);
  assert.equal(ubahPetak(bacaDraft(ep), "e5", "e6").ep, "-");
  assert.equal(fenValid("4k3/8/8/8/8/8/8/4K3 w K - 0 1"), false);
});
