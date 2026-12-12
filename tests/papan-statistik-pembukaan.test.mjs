import assert from "node:assert/strict";
import test from "node:test";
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
    namaPembukaan: "King's Pawn Game (B00)", gaya: {}, pembukaan: { status: "siap", ...cocokkanPembukaan(lines, ["e2e4"]) } };
  const view = TestRenderer.create(React.createElement(Panel, props));
  const text = (node) => typeof node === "string" ? node : (node.children ?? []).map(text).join("");
  const kartu = view.root.findByProps({ "data-uji": "pembukaan-posisi" });
  assert.match(text(kartu), /King's Pawn Game \(B00\)/);
  assert.match(text(kartu), /pembukaanStatistikTidakTersedia/);
  assert.doesNotMatch(text(kartu), /No sample|0\.0%|Ø/);
  const rows = view.root.findAllByType("tbody")[0].findAllByType("tr");
  const cells = (name) => rows.find((r) => text(r).includes(name)).findAllByType("td").slice(1).map(text);
  assert.deepEqual(cells("No sample"), ["—", "—", "—", "—"]);
  assert.deepEqual(cells("Missing"), ["—", "—", "—", "—"]);
  assert.deepEqual(cells("With sample"), ["60.0%", "0.0%", "40.0%", "100"]);
  view.update(React.createElement(Panel, { ...props, namaPembukaan: "Scotch Game (C44)" }));
  assert.match(text(view.root.findByProps({ "data-uji": "pembukaan-posisi" })), /Scotch Game/);
  view.unmount();
});
