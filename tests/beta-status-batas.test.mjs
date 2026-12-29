// Batas Beta/tanggal (tugas 3): label status yang menyertai fitur yang belum
// final atau belum tersedia harus ada dan wajar di kedua kamus (id/en) —
// lencana "Versi Beta", status tambah engine, placeholder nama pemain, dan
// status repertoar bernama kosong.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { analisa as analisaId } from "../src/lib/terjemahan/id/analisa.js";
import { analisa as analisaEn } from "../src/lib/terjemahan/en/analisa.js";

test("label status beta dan batas tanggal tersedia di kamus id dan en", () => {
  const pasangan = [
    ["lencana beta", analisaId.papan.versiBeta, analisaEn.papan.versiBeta],
    ["tambah engine", analisaId.engine.tambah, analisaEn.engine.tambah],
    ["alasan tambah engine belum tersedia", analisaId.engine.tambahTidakTersedia, analisaEn.engine.tambahTidakTersedia],
    ["placeholder nama pemain", analisaId.mainCatur.namePlaceholder, analisaEn.mainCatur.namePlaceholder],
  ];
  for (const [nama, id, en] of pasangan) {
    assert.equal(typeof id, "string", `${nama}: ada di kamus id`);
    assert.equal(typeof en, "string", `${nama}: ada di kamus en`);
    assert.ok(id.trim().length > 0, `${nama}: teks id tidak kosong`);
    assert.ok(en.trim().length > 0, `${nama}: teks en tidak kosong`);
    assert.notEqual(id, en, `${nama}: teks id/en berbeda`);
  }
  assert.match(analisaId.papan.versiBeta, /Beta/, "lencana id menyebut Beta");
  assert.match(analisaEn.papan.versiBeta, /Beta/, "lencana en menyebut Beta");
});

test("status repertoar bernama kosong konsisten id/en di kamus sumber", () => {
  // teksSumber.js mengimpor i18n.jsx (JSX), jadi dibaca sebagai teks: setiap
  // kunci status harus muncul dua kali (id lalu en) dengan isi berbeda.
  const sumber = readFileSync(new URL("../src/halaman/LatihanRepertoar/teksSumber.js", import.meta.url), "utf8");
  for (const kunci of ["papan.repertoarBaruTanpaJalur", "papan.repertoarTantanganKosong", "papan.repertoarBaruDeskripsi"]) {
    const nilai = [...sumber.matchAll(new RegExp(`"${kunci}":\\s*"([^"]+)"`, "g"))].map((m) => m[1]);
    assert.equal(nilai.length, 2, `${kunci}: satu entri id dan satu entri en`);
    assert.ok(nilai.every((v) => v.trim().length > 0), `${kunci}: kedua teks terisi`);
    assert.notEqual(nilai[0], nilai[1], `${kunci}: teks id/en berbeda`);
  }
});
