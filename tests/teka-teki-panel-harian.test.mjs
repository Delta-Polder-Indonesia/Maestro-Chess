/**
 * Panel Harian menampilkan tanggal soal di kepala panel, menandai soal
 * cadangan, dan hanya memuat tombol yang dipakai tiap tahap latihan.
 */
import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";

import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const muat = buatPemuatJsx({ "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children } });
const PanelHarian = muat("src/halaman/TekaTeki/harian/PanelHarian.jsx").default;

const t = (kunci, ganti = {}) => Object.entries(ganti)
  .reduce((teks, [nama, nilai]) => teks.replaceAll(`{${nama}}`, String(nilai)), kunci);

function renderPanel(tambahan = {}) {
  const sesi = {
    soal: { pihak: "w" },
    status: "belum",
    belumSelesai: true,
    solusiBerjalan: false,
    harian: { tanggal: "2026-12-01", terbaik: 4, selesai: false },
    harianCadangan: false,
    ambilPetunjuk: () => {},
    lihatSolusi: () => {},
    mulaiUlangHarian: () => {},
    ...tambahan,
  };
  return TestRenderer.create(React.createElement(PanelHarian, { t, sesi, locale: "id", onAnalisa: () => {} }));
}

const isi = (renderer) => JSON.stringify(renderer.toJSON());
const harapanTanggal = new Intl.DateTimeFormat("id", { day: "numeric", month: "short", year: "numeric" })
  .format(new Date("2026-12-01T00:00:00"));

test("kepala panel menampilkan tanggal soal dan rekor terbaik", () => {
  const teks = isi(renderPanel());
  assert.ok(teks.includes(harapanTanggal), `tanggal ${harapanTanggal} tampil`);
  assert.ok(teks.includes("tekaTeki.panel.terbaik"));
  assert.equal(teks.includes("tekaTeki.panel.soalCadangan"), false, "tanggal yang cocok bukan soal cadangan");
});

test("soal cadangan ditandai supaya tidak dikira soal hari ini", () => {
  assert.ok(isi(renderPanel({ harianCadangan: true })).includes("tekaTeki.panel.soalCadangan"));
});

test("saat bermain hanya ada Petunjuk dan Lihat solusi", () => {
  const renderer = renderPanel();
  assert.ok(renderer.root.findByProps({ children: "tekaTeki.panel.petunjuk" }));
  assert.ok(renderer.root.findByProps({ children: "tekaTeki.panel.lihatSolusi" }));
  assert.equal(renderer.root.findAllByProps({ children: "tekaTeki.panel.mainLagi" }).length, 0);
});

test("setelah dijawab: Main lagi memuat ulang tanggal yang sama + Analisa posisi", () => {
  const dipanggil = [];
  const renderer = renderPanel({
    status: "benar",
    belumSelesai: false,
    harian: { tanggal: "2026-12-01", terbaik: 4, selesai: true },
    mulaiUlangHarian: (tanggal) => dipanggil.push(tanggal),
  });
  renderer.root.findByProps({ children: "tekaTeki.panel.mainLagi" }).props.onClick();
  assert.deepEqual(dipanggil, ["2026-12-01"]);
  assert.ok(renderer.root.findByProps({ children: "tekaTeki.panel.analisaPosisi" }));
});
