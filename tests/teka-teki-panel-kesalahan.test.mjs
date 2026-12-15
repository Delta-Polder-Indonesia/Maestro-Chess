/**
 * Panel Kesalahan: kemajuan n / N dan rekor terbaik tampil, dan tombol berganti
 * menurut tahap (bermain → soal berikutnya → latihan berakhir).
 */
import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";

import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const muat = buatPemuatJsx({ "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children } });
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

test("daftar dua kesalahan: soal pertama benar tetap 1 / 2 dan menawarkan Soal berikutnya, soal terakhir tamat di 2 / 2", () => {
  const dua = [{ id: "m1" }, { id: "m2" }];
  // Tepat sesudah soal pertama dijawab benar (`catatBenar` menaikkan indeks jadi 1):
  const sesudahPertama = renderPanel({
    soal: { pihak: "b" },
    status: "benar",
    belumSelesai: false,
    kesalahan: { daftar: dua, indeks: 1, skor: 1, terbaik: 1, selesai: false },
  });
  assert.equal(cariTeks(sesudahPertama, /^\s*1 \/ 2\s*$/).length, 1, "nomor tetap 1 / 2 sebelum pindah");
  assert.ok(sesudahPertama.root.findByProps({ children: "tekaTeki.panel.soalBerikutnya" }), "soal ke-2 tidak terpotong");

  // Sedang mengerjakan soal ke-2 (indeks 1, status belum, giliran Hitam):
  const sedangKedua = renderPanel({
    soal: { pihak: "b" },
    status: "belum",
    belumSelesai: true,
    kesalahan: { daftar: dua, indeks: 1, skor: 1, terbaik: 1, selesai: false },
  });
  assert.equal(cariTeks(sedangKedua, /^\s*2 \/ 2\s*$/).length, 1, "nomor maju jadi 2 / 2 saat soal ke-2 dibuka");
  assert.ok(sedangKedua.root.findByProps({ children: "tekaTeki.panel.giliranHitam" }), "indikator giliran Hitam tampil");

  // Sesudah soal terakhir (ke-2) dijawab benar (`indeks` jadi 2):
  const selesaiSemua = renderPanel({
    soal: { pihak: "b" },
    status: "benar",
    belumSelesai: false,
    kesalahan: { daftar: dua, indeks: 2, skor: 2, terbaik: 2, selesai: false },
  });
  assert.equal(cariTeks(selesaiSemua, /^\s*2 \/ 2\s*$/).length, 1, "nomor tetap 2 / 2 saat tuntas");
  assert.ok(selesaiSemua.root.findByProps({ children: "tekaTeki.panel.mainLagi" }), "berakhir di Main lagi setelah soal terakhir");
});
