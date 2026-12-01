/**
 * Panel Kesalahan: kemajuan n / N dan rekor terbaik tampil, dan tombol berganti
 * menurut tahap (bermain → soal berikutnya → latihan berakhir).
 */
import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";

import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const muat = buatPemuatJsx({});
const PanelKesalahan = muat("src/halaman/TekaTeki/kesalahan/PanelKesalahan.jsx").default;

const t = (kunci, ganti = {}) => Object.entries(ganti)
  .reduce((teks, [nama, nilai]) => teks.replaceAll(`{${nama}}`, String(nilai)), kunci);

const DAFTAR = [{ id: "a" }, { id: "b" }, { id: "c" }];

function renderPanel(tambahan = {}) {
  const sesi = {
    soal: { pihak: "w" },
    status: "belum",
    belumSelesai: true,
    solusiBerjalan: false,
    kesalahan: { daftar: DAFTAR, indeks: 1, skor: 1, terbaik: 5, selesai: false },
    ambilPetunjuk: () => {},
    lihatSolusi: () => {},
    soalBaru: () => {},
    ulangSoal: () => {},
    mulaiUlangKesalahan: () => {},
    ...tambahan,
  };
  return TestRenderer.create(React.createElement(PanelKesalahan, { t, sesi, onAnalisa: () => {} }));
}

// Teks satu elemen, termasuk potongan JSX di dalamnya (mis. angka di <span>).
const teksNode = (node) => node.children
  .map((anak) => (typeof anak === "string" ? anak : teksNode(anak)))
  .join("");

function cariTeks(renderer, pola) {
  return renderer.root.findAll((node) => typeof node.type === "string" && pola.test(teksNode(node)));
}

test("kepala panel menampilkan kemajuan n / N", () => {
  const renderer = renderPanel();
  const kemajuan = cariTeks(renderer, /^\s*2 \/ 3\s*$/);
  assert.equal(kemajuan.length, 1, "kemajuan 2 / 3 tampil sekali");
});

test("rekor terbaik tampil dan mengikuti state", () => {
  const baris = renderPanel().root.findAll(
    (node) => node.type === "p" && teksNode(node) === "tekaTeki.panel.terbaik: 5",
  );
  assert.equal(baris.length, 1, "baris Terbaik menampilkan angka 5");
});

test("saat bermain hanya ada Petunjuk dan Lihat solusi", () => {
  const renderer = renderPanel();
  assert.ok(renderer.root.findByProps({ children: "tekaTeki.panel.petunjuk" }));
  assert.ok(renderer.root.findByProps({ children: "tekaTeki.panel.lihatSolusi" }));
});

test("dikoreksi dengan entri berikutnya: Soal berikutnya + Ulangi soal", () => {
  const renderer = renderPanel({ status: "benar", belumSelesai: false });
  assert.ok(renderer.root.findByProps({ children: "tekaTeki.panel.soalBerikutnya" }));
  assert.ok(renderer.root.findByProps({ children: "tekaTeki.panel.ulangSoal" }));
});

test("latihan berakhir: Main lagi memulai ulang + Analisa posisi", () => {
  let ulang = 0;
  const renderer = renderPanel({
    status: "salah",
    belumSelesai: false,
    kesalahan: { daftar: DAFTAR, indeks: 2, skor: 1, terbaik: 5, selesai: true },
    mulaiUlangKesalahan: () => { ulang += 1; },
  });
  renderer.root.findByProps({ children: "tekaTeki.panel.mainLagi" }).props.onClick();
  assert.equal(ulang, 1);
  assert.ok(renderer.root.findByProps({ children: "tekaTeki.panel.analisaPosisi" }));
});
