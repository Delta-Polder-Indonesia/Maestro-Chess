import test from "node:test";
import assert from "node:assert/strict";
import * as lama from "../src/halaman/Analisa/database/index.js";
import * as baru from "../src/modul/koleksi/repository/index.js";
import * as migrasiLama from "../src/halaman/Analisa/database/migrasi.js";
import * as migrasi from "../src/modul/koleksi/repository/migrasi.js";
import * as busLama from "../src/halaman/Analisa/database/revisiBasis.js";
import * as bus from "../src/modul/koleksi/repository/revisiBasis.js";

test("repository lama dan baru berbagi ekspor, state fallback dan bus revisi", () => {
  assert.deepEqual(Object.keys(lama), Object.keys(baru));
  for (const key of Object.keys(baru)) assert.equal(lama[key], baru[key], key);
  assert.equal(migrasiLama.memoriPartai, migrasi.memoriPartai);
  assert.equal(migrasiLama.memoriKoleksi, migrasi.memoriKoleksi);
  assert.equal(busLama.naikkanRevisi, bus.naikkanRevisi);
  const sebelum = busLama.revisiBasis;
  bus.naikkanRevisi();
  assert.equal(busLama.revisiBasis, sebelum + 1);
});

test("fasad publik baru mempertahankan persis 18 ekspor lama", async () => {
  const lamaPublik = await import("../src/halaman/Analisa/basisData.js");
  const fasad = await import("../src/modul/koleksi/database.js");
  assert.equal(Object.keys(fasad).length, 18);
  assert.deepEqual(Object.keys(lamaPublik), Object.keys(fasad));
  for (const nama of Object.keys(fasad)) assert.equal(lamaPublik[nama], fasad[nama]);
});
