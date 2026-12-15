import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const muat = buatPemuatJsx({
  "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children },
  "src/components/ui/index.js": { PilihRingkas: () => null },
}, { "lucide-react": { ExternalLink: () => null } });
const PanelDatabase = muat("src/halaman/PapanAnalisis/komponen/database/PanelDatabase.jsx").default;
const garis = { eco: "B20", nama: "Sicilian", moves: "e2e4 c7c5", san: "1. e4 c5", games: 200, putih: 0.4, seri: 0.3, hitam: 0.3, rating: 2200 };
const dasar = {
  label: (k) => k, sumber: "lokal", setSumber() {}, databaseDipilih: "pembukaan", setDatabaseDipilih() {},
  pilihanKecepatan: [], pilihanRating: [], pembukaanMode: true,
  pembukaan: { status: "siap", terbaik: garis, lanjutan: [garis], totalGaris: 18713 },
  adaLangkah: false, onBukaGaris() {}, database: { status: "siap", data: { ids: [1], langkah: [] }, daftar: [] },
  databaseLichess: { status: "siap", data: { total: 20, langkah: [], daftar: [] } },
  dbSub: "statistik", gaya: { tombol: "" }, strip: React.createElement("aside", { "data-uji": "strip" }),
};
const teks = (view) => JSON.stringify(view.toJSON());

test("kontrol di luar area scroll daftar dan teks pembukaan redundan dihapus", () => {
  const view = TestRenderer.create(React.createElement(PanelDatabase, dasar));
  const kontrol = view.root.findByProps({ "data-uji": "database-kontrol" });
  const daftar = view.root.findByProps({ "data-uji": "database-daftar-scroll" });
  assert.equal(kontrol.parent, daftar.parent);
  assert.match(kontrol.props.className, /shrink-0/);
  assert.match(daftar.props.className, /min-h-0.*flex-1.*overflow-y-auto/);
  assert.doesNotMatch(kontrol.parent.props.className, /overflow-y-auto/);
  assert.equal(daftar.findAllByProps({ "data-uji": "database-kontrol" }).length, 0);
  assert.doesNotMatch(teks(view), /pembukaanAwal|pembukaanGaris|18713/);
  assert.equal(view.root.findAllByProps({ "data-uji": "strip" }).length, 0);
  const buka = daftar.findAllByType("button")[0];
  let dipilih;
  view.update(React.createElement(PanelDatabase, { ...dasar, onBukaGaris: (g) => { dipilih = g; } }));
  buka.props.onClick();
  assert.equal(dipilih, garis);
  view.unmount();
});

test("info posisi, hasil kosong, dan status buku tetap tersedia", () => {
  const view = TestRenderer.create(React.createElement(PanelDatabase, { ...dasar, adaLangkah: true }));
  assert.equal(view.root.findAllByProps({ "data-uji": "pembukaan-posisi" }).length, 1);
  view.update(React.createElement(PanelDatabase, { ...dasar, adaLangkah: true, pembukaan: { ...dasar.pembukaan, terbaik: null, lanjutan: [] } }));
  assert.match(teks(view), /pembukaanKosong/);
  assert.match(teks(view), /databaseKosong/);
  for (const [status, role] of [["memuat", "status"], ["galat", "alert"]]) {
    view.update(React.createElement(PanelDatabase, { ...dasar, pembukaan: { status, galat: "test" } }));
    assert.equal(view.root.findAllByProps({ role }).length, 1);
  }
  view.unmount();
});

for (const sumber of ["lokal", "lichessAll", "lichessMasters"]) {
  test(`jumlah pertandingan dan strip dipertahankan untuk ${sumber}`, () => {
    const view = TestRenderer.create(React.createElement(PanelDatabase, { ...dasar, sumber, pembukaanMode: false }));
    assert.match(teks(view), sumber === "lokal" ? /1 pertandingan/ : /20 pertandingan/);
    assert.equal(view.root.findAllByProps({ "data-uji": "strip" }).length, 1);
    assert.equal(view.root.findAllByProps({ "data-uji": "database-statistik" }).length, 1);
    view.unmount();
  });
}
