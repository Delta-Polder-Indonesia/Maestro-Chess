import test from "node:test";
import assert from "node:assert/strict";
import * as tanggal from "../src/halaman/Analisa/akun/rentangTanggal.js";

test("preset menggunakan batas UTC inklusif dan melewati tahun kabisat", () => {
  assert.deepEqual(tanggal.rentangPreset("30hari", "2024-03-01"), { dari: "2024-02-01", sampai: "2024-03-01" });
  assert.deepEqual(tanggal.rentangPreset("bulanLalu", "2024-03-01"), { dari: "2024-02-01", sampai: "2024-02-29" });
  assert.deepEqual(tanggal.rentangPreset("tahunLalu", "2024-01-01"), { dari: "2023-01-01", sampai: "2023-12-31" });
  assert.deepEqual(tanggal.rentangPreset("semua", "2024-01-01"), { dari: "", sampai: "" });
  assert.equal(tanggal.rentangPreset("kustom"), null);
});

test("grid kalender memiliki 42 hari berurutan sesuai awal minggu", () => {
  const senin = tanggal.susunGridBulan(2024, 1, 1);
  const minggu = tanggal.susunGridBulan(2024, 1, 0);
  assert.equal(senin.length, 42);
  assert.deepEqual(senin[0], { kunci: "2024-01-29", hari: 29, luar: true });
  assert.equal(minggu[0].kunci, "2024-01-28");
  assert.deepEqual(senin.find((hari) => hari.kunci === "2024-02-29"), { kunci: "2024-02-29", hari: 29, luar: false });
  assert.deepEqual(tanggal.geserBulan(2024, 0, -1), { tahun: 2023, bulan: 11 });
});

test("adaptor lama meneruskan identitas seluruh ekspor", async () => {
  const baru = await import("../src/halaman/Akun/logika/rentangTanggal.js");
  assert.deepEqual(Object.keys(tanggal), Object.keys(baru));
  for (const nama of Object.keys(baru)) assert.equal(tanggal[nama], baru[nama]);
});
