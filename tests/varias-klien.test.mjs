// Klien pekerja aturan dengan pekerja palsu: penantian siap, urutan
// perintah, penolakan galat, dan penutupan — tanpa browser maupun WASM.
import test from "node:test";
import assert from "node:assert/strict";
import { buatKlienAturan } from "../src/modul/variasi/klien.js";

function buatPekerjaPalsu() {
  const keluar = [];
  const pekerja = {
    onmessage: null,
    onerror: null,
    dipanggil: 0,
    pesan() {
      return keluar.slice();
    },
    postMessage(pesan) {
      pekerja.dipanggil += 1;
      keluar.push(pesan);
    },
    terminate() {
      pekerja.terminated = true;
    },
    balas(data) {
      pekerja.onmessage?.({ data });
    },
    gagal(pesan) {
      pekerja.onerror?.({ message: pesan });
    },
  };
  return pekerja;
}

function siapkan() {
  const pekerja = buatPekerjaPalsu();
  const klien = buatKlienAturan({ buatPekerja: () => pekerja });
  return { pekerja, klien };
}

test("perintah menunggu pesan siap sebelum menyentuh pekerja", async () => {
  const { pekerja, klien } = siapkan();
  let terjawab = false;
  const janji = klien.buat("chess").then((hasil) => {
    terjawab = true;
    return hasil;
  });
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(pekerja.dipanggil, 0, "belum ada postMessage sebelum siap");
  assert.equal(terjawab, false);
  pekerja.balas({ jenis: "siap" });
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(pekerja.dipanggil, 1);
  assert.deepEqual(pekerja.pesan()[0], { id: 1, jenis: "buat", mesin: "chess", fen: undefined });
  pekerja.balas({ id: 1, hasil: { gid: 7, snap: { fen: "awal" } } });
  assert.deepEqual(await janji, { gid: 7, snap: { fen: "awal" } });
});

test("jawaban perintah cocok lewat id dan galat menolak janji", async () => {
  const { pekerja, klien } = siapkan();
  pekerja.balas({ jenis: "siap" });
  const langkah = klien.langkah(3, "e2e4");
  const mundur = klien.mundur(3, 1);
  // Perintah menyentuh pekerja setelah janji siap terselesaikan (mikrotugas).
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(pekerja.dipanggil, 2);
  // Balasan datang terbalik pun tetap cocok.
  pekerja.balas({ id: 2, hasil: { snap: { ply: 1 } } });
  pekerja.balas({ id: 1, hasil: { snap: { ply: 0 }, pindah: { san: "e4" } } });
  assert.equal((await mundur).snap.ply, 1);
  assert.equal((await langkah).pindah.san, "e4");

  const gagal = klien.langkah(3, "z9z9");
  await new Promise((r) => setTimeout(r, 0));
  pekerja.balas({ id: 3, galat: "langkah tidak sah: z9z9" });
  await assert.rejects(gagal, /langkah tidak sah/);

  // Balasan dengan id asing diabaikan tanpa merusak antrean.
  pekerja.balas({ id: 999, hasil: "buang" });
  const hapus = klien.hapus(3);
  await new Promise((r) => setTimeout(r, 0));
  pekerja.balas({ id: 4, hasil: true });
  assert.equal(await hapus, true);
});

test("kegagalan pekerja menolak siap dan seluruh perintah tertunda", async () => {
  const { pekerja, klien } = siapkan();
  const tertunda = klien.buat("atomic");
  pekerja.gagal("pekerja aturan gagal");
  await assert.rejects(klien.siap, /pekerja aturan gagal/);
  await assert.rejects(tertunda, /pekerja aturan gagal/);
});

test("pesan gagal muat diteruskan sebagai penolakan", async () => {
  const { pekerja, klien } = siapkan();
  const tertunda = klien.buat("chess");
  pekerja.balas({ jenis: "gagal", galat: "variants.ini tidak dapat dimuat (404)" });
  await assert.rejects(tertunda, /variants\.ini tidak dapat dimuat/);
});

test("tutup menghentikan pekerja dan menolak antrean", async () => {
  const { pekerja, klien } = siapkan();
  pekerja.balas({ jenis: "siap" });
  const tertunda = klien.langkah(1, "e2e4");
  await new Promise((r) => setTimeout(r, 0));
  klien.tutup();
  assert.equal(pekerja.terminated, true);
  await assert.rejects(tertunda, /ditutup/);
  await assert.rejects(klien.buat("chess"), /ditutup/);
});
