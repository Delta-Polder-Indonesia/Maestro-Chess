import test from "node:test";
import assert from "node:assert/strict";
import { pesanPenyimpananPartai as pesan } from "../src/halaman/Analisa/database/statusSimpan.js";

const t = (key, angka) => ({ key, angka });
test("status simpan membedakan memori, gagal, sebagian dan permanen", () => {
  assert.deepEqual(pesan(t, 3, { media: "memori", sementara: 3 }), { key: "analisa.basisData.simpanSementara", angka: { n: 3, tersimpan: 0, sementara: 3 } });
  assert.equal(pesan(t, 3, null).key, "analisa.basisData.simpanGagal");
  assert.equal(pesan(t, 3, { media: "gagal", tersimpan: 1 }).key, "analisa.basisData.simpanGagal");
  assert.equal(pesan(t, 3, { media: "indexedDB", tersimpan: 1 }).key, "analisa.basisData.simpanSebagian");
  assert.equal(pesan(t, 3, { media: "indexedDB", tersimpan: 3 }), "");
  assert.equal(pesan(t, 0, { media: "indexedDB", tersimpan: 0 }), "");
});

test("fasad dan adaptor meneruskan implementasi yang sama", async () => {
  const fasad = await import("../src/modul/koleksi/index.js");
  const impl = await import("../src/modul/koleksi/statusSimpan.js");
  assert.equal(pesan, fasad.pesanPenyimpananPartai);
  assert.equal(pesan, impl.pesanPenyimpananPartai);
});
