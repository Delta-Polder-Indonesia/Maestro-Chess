import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import React from "react";
import TestRenderer from "react-test-renderer";
import { cocokkanPembukaan } from "../src/halaman/PapanAnalisis/database/pembukaan.js";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const lines = [
  { eco: "C20", opening: "No sample", moves: "e2e4 e7e5", games: 0, white_win_rate: 0, draw_rate: 0, black_win_rate: 0 },
  { eco: "B20", opening: "With sample", moves: "e2e4 c7c5", games: 100, white_win_rate: 0.6, draw_rate: 0, black_win_rate: 0.4 },
  { eco: "B00", opening: "Missing", moves: "e2e4", white_win_rate: null, draw_rate: "", black_win_rate: 5 },
];
test("data statistik kosong/invalid tetap null dan nol yang sah dipertahankan", () => {
  const { lanjutan } = cocokkanPembukaan(lines, ["e2e4"]);
  const kosong = lanjutan.find((l) => l.nama === "Missing");
  assert.equal(kosong.games, null);
  assert.equal(kosong.putih, null);
  assert.equal(kosong.seri, null);
  assert.equal(kosong.hitam, null);
  assert.equal(kosong.rating, null);
  assert.equal(lanjutan.find((l) => l.nama === "With sample").seri, 0);
});

test("kartu memakai nama posisi, bukan calon terpanjang; statistik tanpa sampel bukan persen nol", () => {
  const muat = buatPemuatJsx({
    "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children },
    "src/components/ui/index.js": { PilihRingkas: () => null },
  }, { "lucide-react": { ExternalLink: () => null } });
  const Panel = muat("src/halaman/PapanAnalisis/komponen/database/PanelDatabase.jsx").default;
  const props = { label: (k) => k, sumber: "lokal", pembukaanMode: true, adaLangkah: true,
    namaPembukaan: "Must not override book entry", gaya: {}, pembukaan: { status: "siap", ...cocokkanPembukaan(lines, ["e2e4"]) } };
  const view = TestRenderer.create(React.createElement(Panel, props));
  const text = (node) => typeof node === "string" ? node : (node.children ?? []).map(text).join("");
  const kartu = view.root.findByProps({ "data-uji": "pembukaan-posisi" });
  assert.match(text(kartu), /B00Missing/);
  assert.match(text(kartu), /—putih|— putih/);
  assert.doesNotMatch(text(kartu), /No sample|0\.0%|Must not override/);
  const rows = view.root.findAllByType("tbody")[0].findAllByType("tr");
  const cells = (name) => rows.find((r) => text(r).includes(name)).findAllByType("td").slice(1).map(text);
  assert.deepEqual(cells("No sample"), ["—", "—", "—", "—"]);
  assert.deepEqual(cells("Missing"), ["—", "—", "—", "—"]);
  assert.deepEqual(cells("With sample"), ["60.0%", "0.0%", "40.0%", "100"]);
  view.update(React.createElement(Panel, { ...props, pembukaan: { status: "siap", ...cocokkanPembukaan(lines, ["e2e4", "c7c5"]) } }));
  const tercapai = text(view.root.findByProps({ "data-uji": "pembukaan-posisi" }));
  assert.match(tercapai, /B20With sample/);
  assert.match(tercapai, /60.0% putih · 0.0% seri · 40.0% hitam · 100 pertandingan/);
  view.unmount();
});

test("buku produksi: e4 dan Scotch memilih entri tercapai, bukan Marshall/Yurdansky", () => {
  const buku = JSON.parse(readFileSync(new URL("../public/data/buku-pembukaan.json", import.meta.url), "utf8"));
  for (const [moves, nama, eco] of [["e2e4", "King's Pawn Game", "B00"], ["e2e4 e7e5 g1f3 b8c6 d2d4", "Scotch Game", "C44"]]) {
    const hasil = cocokkanPembukaan(buku, moves.split(" "));
    assert.equal(hasil.terbaik.nama, nama);
    assert.equal(hasil.terbaik.eco, eco);
    assert.equal(hasil.terbaik.moves, moves);
    assert.equal(hasil.terbaik.games, null, "entri teori produksi memang tidak memiliki sampel");
    assert.equal(hasil.terbaik.putih, null);
    assert.ok(hasil.lanjutan.length > 0);
  }
});

test("baris buku dengan ECO dan langkah sama tetap mendapat key React unik", () => {
  const moves = "e2e4 c7c5";
  const sicilianB = { eco: "B20", opening: "Sicilian B", moves, games: 50, white_win_rate: 0.4, draw_rate: 0.3, black_win_rate: 0.3 };
  const hasil = cocokkanPembukaan([
    { eco: "B20", opening: "Sicilian A", moves, games: 100, white_win_rate: 0.5, draw_rate: 0.2, black_win_rate: 0.3 },
    sicilianB,
    { ...sicilianB },
  ], moves.split(" "));
  assert.equal(hasil.terbaik.nama, "Sicilian A", "entri dengan sampel terbanyak mewakili posisi tercapai");
  assert.deepEqual(hasil.lanjutan.map((line) => line.nama), ["Sicilian A", "Sicilian B", "Sicilian B"]);
  const muat = buatPemuatJsx({
    "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children },
    "src/components/ui/index.js": { PilihRingkas: () => null },
  }, { "lucide-react": { ExternalLink: () => null } });
  const Panel = muat("src/halaman/PapanAnalisis/komponen/database/PanelDatabase.jsx").default;
  const galat = [];
  const consoleAsli = console.error;
  let view;
  console.error = (...args) => { galat.push(args.join(" ")); };
  try {
    view = TestRenderer.create(React.createElement(Panel, {
      label: (k) => k, sumber: "lokal", pembukaanMode: true, adaLangkah: true, gaya: {},
      pembukaan: { status: "siap", ...hasil },
    }));
    const tombol = view.root.findAllByType("button");
    assert.equal(tombol.filter((node) => node.findAllByType("span").some((span) => span.children.includes("Sicilian A"))).length, 1);
    assert.equal(tombol.filter((node) => node.findAllByType("span").some((span) => span.children.includes("Sicilian B"))).length, 2);
  } finally {
    view?.unmount();
    console.error = consoleAsli;
  }
  assert.equal(galat.some((pesan) => /same key/i.test(pesan)), false);
});
