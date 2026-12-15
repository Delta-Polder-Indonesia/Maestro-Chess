import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import TestRenderer from "react-test-renderer";
import { renderToStaticMarkup } from "react-dom/server";
import * as icons from "lucide-react";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";
import { riwayatDariPgn } from "../src/halaman/PapanAnalisis/posisi.js";

const tooltip = ({ children, label }) => React.createElement("span", { "data-tooltip-uji": label }, children);
const muat = buatPemuatJsx({ "src/components/ui/tooltip.jsx": { TooltipLabel: tooltip } }, {
  "lucide-react": icons, "react-dom": { createPortal: (node) => node },
});
const Panel = muat("src/halaman/PapanAnalisis/komponen/notasi/PanelNotasi.jsx").default;
const Rating = muat("src/components/svg/catur/rating.jsx").default;

for (const mode of [{}, { duaKolom: true }, { pohon: true }]) {
  test(`notasi memakai ikon Report dan menjaga komentar/NAG serta navigasi: ${JSON.stringify(mode)}`, () => {
    const riwayat = riwayatDariPgn("1. e4 e5 2. Nf3 *");
    riwayat[1] = { ...riwayat[1], komentar: "Catatan asli", nag: "!", penilaianReport: { moveRating: "book" } };
    riwayat[2] = { ...riwayat[2], penilaianReport: { moveRating: "critical", isForced: true } };
    let tujuan;
    const view = TestRenderer.create(React.createElement(Panel, {
      riwayat, indeks: 0, navigasi: (i) => { tujuan = i; }, label: (k) => k,
      labelPenilaian: (k) => `Penilaian ${k}`, gaya: {}, analisa: { baris: [] }, ...mode,
    }));
    const e4 = view.root.findAllByType("button").find((n) => n.findAllByType("span").some((s) => s.children.includes("e4")));
    assert.equal(e4.findByProps({ "data-rating-icon": "book" }).type, "span");
    assert.equal(e4.findByType("svg").props.width, 14);
    assert.equal(e4.findByType("svg").props.height, 14);
    assert.equal(e4.findByProps({ role: "img" }).props["aria-label"], "Penilaian book");
    assert.ok(view.root.findAllByProps({ "data-tooltip-uji": "Penilaian book · Catatan asli" }).length);
    assert.ok(e4.findAllByType("span").some((n) => n.children.includes("!")));
    assert.equal(e4.findAllByType("span").filter((n) => n.children.includes("(Penilaian book)")).length, 0);
    assert.equal(view.root.findAllByProps({ "data-rating-icon": "forced" }).length, 1);
    assert.equal(view.root.findAllByProps({ "data-rating-icon": "excellent" }).length, 0, "langkah belum dinilai tidak diberi tebakan");
    TestRenderer.act(() => e4.props.onClick());
    assert.equal(tujuan, 1);
    view.unmount();
  });
}
test("RatingSVG span valid dalam tombol sementara pembungkus default tetap div", () => {
  const span = renderToStaticMarkup(React.createElement("button", null, React.createElement(Rating, { as: "span", rating: "book", size: 14 })));
  assert.doesNotMatch(span, /<div/);
  const baku = renderToStaticMarkup(React.createElement(Rating, { rating: "book", size: 14 }));
  assert.match(baku, /<div data-rating-icon="book"/);
});
