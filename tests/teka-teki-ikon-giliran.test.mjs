/**
 * Ikon giliran dipakai bersama oleh semua mode Teka-Teki: varian terang saat
 * Putih jalan, varian gelap saat Hitam jalan.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";

import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const muat = buatPemuatJsx({ "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children } });
const IkonGiliran = muat("src/halaman/TekaTeki/komponen/ikonGiliran.jsx").IkonGiliran;

const muatPanel = buatPemuatJsx({
    "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children },
  "src/components/ui/index.js": { PilihRingkas: () => null },
  "src/halaman/TekaTeki/komponen/pengaturanTekaTeki.jsx": { default: () => null },
});
const { BagianBawahPanel } = muatPanel("src/halaman/TekaTeki/komponen/komponenPanelUmum.jsx");
const IkonGiliranPanel = muatPanel("src/halaman/TekaTeki/komponen/ikonGiliran.jsx").IkonGiliran;

const t = (kunci) => kunci;

function render(pihak) {
  return TestRenderer.create(React.createElement(IkonGiliran, { pihak }));
}

test("Putih jalan memakai petak terang, Hitam jalan memakai petak gelap", () => {
  const putih = render("w").root.findAllByType("rect");
  assert.equal(putih[0].props.fill, "#E7E6E5");
  assert.equal(putih[1].props.stroke, "black");

  const hitam = render("b").root.findAllByType("rect");
  assert.equal(hitam[0].props.fill, "#312E2B");
  assert.equal(hitam[1].props.stroke, "white");
});

test("path bidak dan ukuran ikon sama untuk semua mode", () => {
  const pohon = render("w").toJSON();
  assert.equal(pohon.props.width, "32");
  assert.equal(pohon.props.height, "32");
  assert.equal(pohon.props.viewBox, "0 0 24 24");

  const path = render("b").root.findByType("path");
  assert.equal(path.props.fill, "#8B8987");
  assert.ok(path.props.d.startsWith("M7.6 17.47"));
});

test("setiap panel mode memakai komponen ikon giliran yang sama", () => {
  for (const berkas of [
    "src/halaman/TekaTeki/komponen/komponenPanelUmum.jsx",
    "src/halaman/TekaTeki/rating/PanelSoalRating.jsx",
    "src/halaman/TekaTeki/kilat/PanelKilat.jsx",
    "src/halaman/TekaTeki/bertahan/PanelBertahan.jsx",
    "src/halaman/TekaTeki/rentetan/PanelRentetan.jsx",
    "src/halaman/TekaTeki/harian/PanelHarian.jsx",
    "src/halaman/TekaTeki/kesalahan/PanelKesalahan.jsx",
  ]) {
    const isi = readFileSync(new URL(`../${berkas}`, import.meta.url), "utf8");
    assert.ok(isi.includes("ikonGiliran.jsx"), `${berkas} memakai modul ikon bersama`);
  }
});

test("status giliran dan rating pemain berbagi satu baris horizontal", () => {
  const sesi = {
    soal: { pihak: "w", id: "skakmat-4013" },
    status: "belum",
    pesan: null,
    belumSelesai: true,
    solusiBerjalan: false,
    riwayat: [{}],
    aktif: 0,
  };
  const renderer = TestRenderer.create(React.createElement(BagianBawahPanel, {
    t,
    sesi,
    rating: { rating: { rating: 1200 }, deltaTerakhir: null },
    modeInfo: null,
    onAnalisa: () => {},
  }));

  const baris = renderer.root.findAll((node) => (
    node.type === "div"
    && typeof node.props.className === "string"
    && node.props.className.includes("rounded-[5px]")
    && node.findAllByType(IkonGiliranPanel).length === 1
    && node.findAllByProps({ children: "tekaTeki.panel.ratingPemain" }).length === 1
  ));

  assert.equal(baris.length, 1, "ikon giliran dan rating berada dalam satu baris");
  assert.ok(baris[0].findAllByProps({ children: "tekaTeki.panel.giliranPutih" }).length === 1);
  assert.ok(baris[0].findAllByProps({ children: 1200 }).length === 1);
});

test("layar biasa tidak lagi memakai kotak status terpisah di bawah panel", () => {
  const layar = readFileSync(new URL("../src/halaman/TekaTeki/TekaTeki.jsx", import.meta.url), "utf8");
  assert.equal(layar.includes("h-[52px]"), false);
});
