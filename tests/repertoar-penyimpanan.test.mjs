// Kontrak penyimpanan repertoar di atas IndexedDB (fake-indexeddb):
// skema baru `maestro_repertoar_v2` (pohon + deck + log per rekaman), CRUD,
// validasi rekaman, kode galat { kode }, dan tutup-buka-ulang. Data lama
// `maestro-repertoar-v1` sengaja tidak disentuh. Pola mengikuti
// Berkas/logika/penyimpananBerkas.js.
import "fake-indexeddb/auto";
import test, { after } from "node:test";
import assert from "node:assert/strict";
import {
  ambilRepertoar,
  hapusRepertoar,
  repertoarSah,
  semuaRepertoar,
  simpanRepertoar,
  tutupRepertoarDb,
} from "../src/halaman/LatihanRepertoar/logika/penyimpananRepertoar.js";
import { buatPohon } from "../src/halaman/LatihanRepertoar/logika/pohonRepertoar.js";

after(async () => {
  await tutupRepertoarDb();
});

const galatKode = async (janji) => {
  try {
    await janji;
    assert.fail("seharusnya melempar galat");
  } catch (e) {
    return e.kode;
  }
};

function rekaman(id, tambahan = {}) {
  return {
    id,
    nama: `Repertoar ${id}`,
    warna: "w",
    awal: null,
    pohon: buatPohon(),
    posisi: [],
    log: [],
    dibuat: 1,
    diubah: 2,
    ...tambahan,
  };
}

test("simpan, ambil, ubah (put), daftar, dan hapus", async () => {
  const a = rekaman("uji-a");
  await simpanRepertoar(a);
  await simpanRepertoar(rekaman("uji-b", { warna: "b" }));
  const semua = await semuaRepertoar();
  assert.ok(semua.some((r) => r.id === "uji-a"));
  assert.ok(semua.some((r) => r.id === "uji-b"));
  assert.equal((await ambilRepertoar("uji-a")).nama, a.nama);

  await simpanRepertoar(rekaman("uji-a", { nama: "Diganti", diubah: 99 }));
  const ganti = await ambilRepertoar("uji-a");
  assert.equal(ganti.nama, "Diganti");
  assert.equal(ganti.diubah, 99);
  assert.equal((await semuaRepertoar()).filter((r) => r.id === "uji-a").length, 1);

  await hapusRepertoar("uji-a");
  assert.equal(await ambilRepertoar("uji-a"), null);
  assert.ok((await semuaRepertoar()).some((r) => r.id === "uji-b"));
});

test("repertoarSah menolak rekaman minimum yang rusak", () => {
  assert.equal(repertoarSah(rekaman("x")), true);
  assert.equal(repertoarSah(null), false);
  assert.equal(repertoarSah({}), false);
  assert.equal(repertoarSah(rekaman("x", { nama: "  " })), false);
  assert.equal(repertoarSah(rekaman("x", { warna: "putih" })), false);
  assert.equal(repertoarSah(rekaman("x", { pohon: null })), false);
  assert.equal(repertoarSah(rekaman("x", { posisi: null })), false);
  assert.equal(repertoarSah(rekaman("x", { log: {} })), false);
});

test("simpanRepertoar melempar kode rekaman-tidak-sah", async () => {
  assert.equal(await galatKode(simpanRepertoar({ id: "rusak" })), "rekaman-tidak-sah");
  assert.equal(await galatKode(simpanRepertoar(rekaman("uji-x", { nama: "" }))), "rekaman-tidak-sah");
});

test("tutup lalu buka ulang: janji koneksi dibuang, data tetap terbaca", async () => {
  await simpanRepertoar(rekaman("uji-c"));
  await tutupRepertoarDb();
  const semua = await semuaRepertoar();
  assert.ok(semua.some((r) => r.id === "uji-c"));
  assert.equal((await ambilRepertoar("uji-c")).id, "uji-c");
});
