/**
 * Panel Bertahan menampilkan jejak hasil per langkah sebagai centang hijau
 * (benar) atau silang merah (salah), mengikuti urutan jawaban pemain.
 * Kartunya selalu tampil di bawah dan digulung sendiri saat isinya panjang.
 */
import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";

import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const muat = buatPemuatJsx({
    "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children },
  "src/halaman/TekaTeki/komponen/komponenPanelUmum.jsx": {
    Kartu: ({ label, nilai }) => React.createElement("div", { "data-uji": "kartu" }, label, nilai),
  },
  "src/halaman/TekaTeki/bertahan/modeBertahan.js": {
    JUMLAH_NYAWA: 3,
    daftarHasilBertahan: (s) => (Array.isArray(s?.hasil) ? s.hasil : []),
  },
});
const PanelBertahan = muat("src/halaman/TekaTeki/bertahan/PanelBertahan.jsx").default;

const t = (kunci, opsi) => (opsi ? `${kunci}:${opsi.n}` : kunci);

function renderPanel(hasil) {
  const sesi = {
    soal: { rating: 700 },
    status: "belum",
    targetRating: 880,
    mulaiUlangBertahan: () => {},
    bertahan: { skor: 3, nyawa: 1, terbaik: 5, selesai: false, hasil },
  };
  return TestRenderer.create(React.createElement(PanelBertahan, { t, sesi, prefs: {} }));
}

function kartuHasil(renderer) {
  return renderer.root.findAll((node) => node.props["data-uji"] === "bertahan-kartu-hasil")[0];
}

test("tiga jawaban benar lalu satu salah: empat ikon berurutan dengan warna benar", () => {
  const renderer = renderPanel([true, true, true, false]);
  const ikon = renderer.root.findAll((node) => String(node.props["data-uji"] ?? "").startsWith("bertahan-hasil-"));
  const kartu = kartuHasil(renderer);

  assert.ok(kartu, "kartu hasil tetap tampil");
  assert.equal(kartu.parent.children.at(-1), kartu, "kartu hasil berada paling bawah");
  assert.equal(ikon.length, 4);
  assert.deepEqual(ikon.map((node) => node.props["data-uji"]), [
    "bertahan-hasil-1", "bertahan-hasil-2", "bertahan-hasil-3", "bertahan-hasil-4",
  ]);
  assert.deepEqual(ikon.map((node) => node.findByType("svg").props.fill), [
    "var(--winGreen)", "var(--winGreen)", "var(--winGreen)", "var(--lossRed)",
  ]);
  assert.deepEqual(ikon.map((node) => node.props["aria-label"]), [
    "tekaTeki.panel.langkahBenar:1",
    "tekaTeki.panel.langkahBenar:2",
    "tekaTeki.panel.langkahBenar:3",
    "tekaTeki.panel.langkahSalah:4",
  ]);
});

test("banyak jawaban tetap muat: daftar ikon digulung di dalam kartu", () => {
  const hasil = Array.from({ length: 50 }, (_, i) => i !== 3 && i !== 17);
  const renderer = renderPanel(hasil);
  const daftar = kartuHasil(renderer).findByProps({ role: "list" });
  const kelas = String(daftar.props.className);

  assert.equal(daftar.findAll((node) => String(node.props["data-uji"] ?? "").startsWith("bertahan-hasil-")).length, 50);
  assert.match(kelas, /max-h-24/);
  assert.match(kelas, /overflow-y-auto/);
});

test("belum ada jawaban: kartu tetap tampil dengan pesan kosong", () => {
  const renderer = renderPanel([]);
  const kartu = kartuHasil(renderer);

  assert.ok(kartu, "kartu hasil tetap tampil walau kosong");
  assert.equal(kartu.parent.children.at(-1), kartu, "kartu hasil berada paling bawah");
  assert.equal(renderer.root.findAll((node) => String(node.props["data-uji"] ?? "").startsWith("bertahan-hasil-")).length, 0);
  assert.ok(kartu.findByProps({ children: "tekaTeki.panel.hasilLangkahKosong" }));
});
