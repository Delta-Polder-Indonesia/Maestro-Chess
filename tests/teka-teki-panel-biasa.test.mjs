/**
 * Panel mode biasa (termasuk Skakmat) memakai dua tombol bawah yang berganti
 * menurut tahap: Petunjuk/Lihat solusi saat soal berjalan, lalu
 * Ulangi soal/Soal berikutnya setelah soal tuntas. Tanpa pergantian ini pemain
 * yang mematikan "Langsung ke soal berikutnya" tertahan di soal selesai dengan
 * dua tombol yang sudah tidak berguna.
 */
import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";

import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const muat = buatPemuatJsx({
    "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children },
  "src/components/ui/index.js": { PilihRingkas: () => null },
  "src/halaman/TekaTeki/komponen/pengaturanTekaTeki.jsx": { default: () => null },
});
const { BagianBawahPanel } = muat("src/halaman/TekaTeki/komponen/komponenPanelUmum.jsx");

const t = (kunci) => kunci;

function buatSesi(tambahan = {}) {
  return {
    soal: { id: "skakmat-4013", pihak: "w" },
    status: "belum",
    pesan: null,
    belumSelesai: true,
    solusiBerjalan: false,
    riwayat: [{}],
    aktif: 0,
    ulangSoal: () => {},
    soalBaru: () => {},
    ambilPetunjuk: () => {},
    lihatSolusi: () => {},
    ...tambahan,
  };
}

function render(sesi) {
  return TestRenderer.create(React.createElement(BagianBawahPanel, {
    t,
    sesi,
    rating: { rating: { rating: 1200 }, deltaTerakhir: null },
    modeInfo: null,
    onAnalisa: () => {},
  }));
}

function tombol(renderer, kunci) {
  return renderer.root.findAll((node) => node.type === "button" && node.props.children === kunci);
}

test("soal berjalan: tombol bawah tetap Petunjuk dan Lihat solusi", () => {
  const renderer = render(buatSesi());

  assert.equal(tombol(renderer, "tekaTeki.panel.petunjuk").length, 1);
  assert.equal(tombol(renderer, "tekaTeki.panel.lihatSolusi").length, 1);
  assert.equal(tombol(renderer, "tekaTeki.panel.ulangSoal").length, 0);
  assert.equal(tombol(renderer, "tekaTeki.panel.soalBerikutnya").length, 0);
});

test("soal tuntas: Petunjuk berganti Ulangi soal dan Lihat solusi berganti Soal berikutnya", () => {
  const renderer = render(buatSesi({
    status: "benar",
    pesan: "selesai",
    belumSelesai: false,
  }));

  assert.equal(tombol(renderer, "tekaTeki.panel.petunjuk").length, 0);
  assert.equal(tombol(renderer, "tekaTeki.panel.lihatSolusi").length, 0);
  assert.equal(tombol(renderer, "tekaTeki.panel.ulangSoal").length, 1);
  assert.equal(tombol(renderer, "tekaTeki.panel.soalBerikutnya").length, 1);
  assert.ok(renderer.root.findAllByProps({ children: "tekaTeki.pesan.selesai" }).length, "pesan selesai tetap tampil");
});

test("tombol pengganti memanggil ulang soal dan soal berikutnya", () => {
  let diulang = 0;
  let berikut = 0;
  const renderer = render(buatSesi({
    status: "benar",
    pesan: "selesai",
    belumSelesai: false,
    ulangSoal: () => { diulang += 1; },
    soalBaru: () => { berikut += 1; },
  }));

  TestRenderer.act(() => { tombol(renderer, "tekaTeki.panel.ulangSoal")[0].props.onClick(); });
  TestRenderer.act(() => { tombol(renderer, "tekaTeki.panel.soalBerikutnya")[0].props.onClick(); });

  assert.equal(diulang, 1);
  assert.equal(berikut, 1);
});

test("selama solusi diputar, Soal berikutnya menunggu agar replay tidak terpotong", () => {
  const renderer = render(buatSesi({
    status: "salah",
    pesan: "solusi",
    belumSelesai: false,
    solusiBerjalan: true,
  }));

  assert.equal(tombol(renderer, "tekaTeki.panel.soalBerikutnya")[0].props.disabled, true);
  assert.equal(tombol(renderer, "tekaTeki.panel.ulangSoal")[0].props.disabled, false);
});

test("Soal berikutnya memakai latar hijau ajakan utama", () => {
  const renderer = render(buatSesi({
    status: "benar",
    pesan: "selesai",
    belumSelesai: false,
  }));
  const berikut = tombol(renderer, "tekaTeki.panel.soalBerikutnya")[0];

  assert.match(berikut.props.className, /bg-\[#81b64c\]/);
  assert.match(berikut.props.className, /hover:bg-\[#8ec456\]/);
  assert.match(berikut.props.className, /text-\[#121212\]/);
  assert.doesNotMatch(berikut.props.className, /bg-backgroundDropdown/);
});
