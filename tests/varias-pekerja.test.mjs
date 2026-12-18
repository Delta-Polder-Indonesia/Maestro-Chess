// Menjalankan SKRIP PEKERJA produksi (public/engine/ffish-pekerja.js) di
// dalam vm dengan mesin ffish NYATA: memuat konfigurasi, menyongsong siap,
// membuat partai, mendorong langkah, membaca fakta snap, dan menolak
// perintah buruk — persis seperti yang dilakukan peramban, tanpa peramban.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { createContext, runInContext } from "node:vm";

const jalurPekerja = resolve("public/engine/ffish-pekerja.js");

function buatPekerjaUji() {
  const keluar = [];
  const kodePekerja = readFileSync(jalurPekerja, "utf8");

  class XMLHttpRequestUji {
    open(_metode, url) {
      this.url = url;
    }
    send() {
      const isi = readFileSync(fileURLToPath(this.url));
      this.status = 200;
      this.response = isi.buffer.slice(isi.byteOffset, isi.byteOffset + isi.byteLength);
    }
    get responseText() {
      return readFileSync(fileURLToPath(this.url), "utf8");
    }
  }

  const self = {
    location: { href: pathToFileURL(jalurPekerja).href },
    onmessage: null,
    postMessage(pesan) {
      keluar.push(pesan);
    },
  };

  const eksternal = {
    console: { log() {}, warn() {}, error() {} },
    URL,
    TextDecoder,
    WebAssembly,
    performance,
    setTimeout,
    clearTimeout,
    self,
    XMLHttpRequest: XMLHttpRequestUji,
    // Variabel global yang dipakai skrip pekerja sebelum impor mesin.
    siap: undefined,
    antre: undefined,
    papanAktif: undefined,
    berikutnyaPapan: undefined,
    Module: undefined,
    muatKonfigurasi: undefined,
    kunciPosisi: undefined,
    hitungUlang: undefined,
    bangunSnap: undefined,
    proses: undefined,
    fetch(url) {
      const jalur = fileURLToPath(url);
      return Promise.resolve({
        ok: true,
        status: 200,
        text: () => Promise.resolve(readFileSync(jalur, "utf8")),
      });
    },
    importScripts(sumber) {
      const jalur = fileURLToPath(new URL(sumber, self.location.href));
      runInContext(readFileSync(jalur, "utf8"), konteks, { filename: jalur });
    },
  };
  const konteks = createContext(eksternal);
  runInContext(kodePekerja, konteks, { filename: jalurPekerja });

  return {
    keluar,
    kirim(data) {
      assert.equal(typeof self.onmessage, "function", "pekerja memasang onmessage");
      self.onmessage({ data });
    },
    balasanTerakhir() {
      return keluar[keluar.length - 1];
    },
    async tungguSiap() {
      const t0 = Date.now();
      while (Date.now() - t0 < 15000) {
        const siap = keluar.find((p) => p?.jenis === "siap");
        if (siap) return siap;
        const gagal = keluar.find((p) => p?.jenis === "gagal");
        if (gagal) throw new Error(`pekerja gagal: ${gagal.galat}`);
        await new Promise((r) => setTimeout(r, 25));
      }
      throw new Error("pekerja tidak siap dalam 15 detik");
    },
  };
}

test("aset mesin varian bebas eval agar lolos CSP tanpa unsafe-eval", () => {
  // CSP repositori melarang 'unsafe-eval'; glue emscripten lama memakai
  // new Function sehingga pekerja gagal boot di bawah CSP ketat (Vercel).
  for (const nama of ["ffish.js", "ffish-pekerja.js"]) {
    const kode = readFileSync(resolve(`public/engine/${nama}`), "utf8");
    assert.ok(!kode.includes("new Function"), `${nama}: new Function diblokir CSP`);
    assert.ok(!/(?<![\w.$])eval\s*\(/.test(kode), `${nama}: eval diblokir CSP`);
  }
});

test("pekerja produksi menyongsong siap lalu melayani protocol penuh", async () => {
  const pekerja = buatPekerjaUji();
  const siap = await pekerja.tungguSiap();
  // Objek dari dalam vm lintas-realm: bandingkan properti, bukan prototipe.
  assert.equal(siap.jenis, "siap");

  // — Partai baru & fakta posisi awal —
  pekerja.kirim({ id: 1, jenis: "buat", mesin: "chess" });
  let balas = pekerja.balasanTerakhir();
  assert.equal(balas.id, 1);
  assert.equal(balas.galat, undefined);
  const { gid, snap } = balas.hasil;
  assert.equal(typeof gid, "number");
  assert.equal(snap.fen, "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");
  assert.equal(snap.giliran, "w");
  assert.equal(snap.ply, 0);
  assert.equal(snap.langkah.length, 20);
  // Objek vm lintas-realm: bandingkan lewat JSON, bukan deepEqual.
  assert.equal(JSON.stringify(snap.sans), "[]");
  assert.equal(snap.selesai, false);

  // — Dorong langkah: SAN, fakta, dan riwayat ikut berubah —
  pekerja.kirim({ id: 2, jenis: "langkah", gid, uci: "e2e4" });
  balas = pekerja.balasanTerakhir();
  assert.equal(balas.id, 2);
  assert.equal(balas.hasil.pindah.san, "e4");
  assert.equal(balas.hasil.pindah.tangkap, null);
  assert.equal(balas.hasil.snap.fen.split(" ")[0], "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR");
  assert.equal(balas.hasil.snap.giliran, "b");
  assert.equal(JSON.stringify(balas.hasil.snap.sans), '["e4"]');
  assert.equal(balas.hasil.snap.terakhir.dari, "e2");
  assert.equal(balas.hasil.snap.terakhir.ke, "e4");
  assert.equal(balas.hasil.snap.langkah.length, 20);

  // — Mundur kembali ke posisi awal —
  pekerja.kirim({ id: 3, jenis: "mundur", gid, n: 1 });
  balas = pekerja.balasanTerakhir();
  assert.equal(balas.id, 3);
  assert.equal(balas.hasil.snap.ply, 0);
  assert.equal(JSON.stringify(balas.hasil.snap.sans), "[]");
  assert.equal(balas.hasil.snap.giliran, "w");

  // — Langkah tidak sah ditolak dengan galat —
  pekerja.kirim({ id: 4, jenis: "langkah", gid, uci: "e2e5" });
  balas = pekerja.balasanTerakhir();
  assert.equal(balas.id, 4);
  assert.match(balas.galat, /tidak sah/);

  // — Varian tujuan berakhir lewat jalur protokol yang sama —
  pekerja.kirim({ id: 5, jenis: "buat", mesin: "kingofthehill" });
  const gidKoth = pekerja.balasanTerakhir().hasil.gid;
  let id = 6;
  for (const uci of ["f2f3", "g7g5", "e1f2", "d7d6", "f2e3", "c7c6", "e3e4"]) {
    pekerja.kirim({ id: id++, jenis: "langkah", gid: gidKoth, uci });
    assert.equal(pekerja.balasanTerakhir().galat, undefined, uci);
  }
  const akhir = pekerja.balasanTerakhir().hasil.snap;
  assert.equal(akhir.selesai, true);
  assert.equal(akhir.hasil, "1-0");
  assert.equal(akhir.sans.length, 7);

  // — Nama mesin tak dikenal & perintah asing ditolak —
  pekerja.kirim({ id: id++, jenis: "buat", mesin: "bukan-varian" });
  assert.ok(pekerja.balasanTerakhir().galat, "mesin tak dikenal menghasilkan galat");
  pekerja.kirim({ id: id++, jenis: "menerbangkan", gid });
  assert.match(pekerja.balasanTerakhir().galat, /tidak dikenal/);

  // — Hapus membebaskan papan —
  pekerja.kirim({ id: id++, jenis: "hapus", gid });
  assert.equal(pekerja.balasanTerakhir().hasil, true);
  pekerja.kirim({ id: id++, jenis: "langkah", gid, uci: "e2e4" });
  assert.match(pekerja.balasanTerakhir().galat, /tidak ditemukan/);
});

test("varian tambahan dari variants.ini hidup di dalam pekerja", async () => {
  const pekerja = buatPekerjaUji();
  await pekerja.tungguSiap();
  pekerja.kirim({ id: 1, jenis: "buat", mesin: "brigade" });
  const { snap } = pekerja.balasanTerakhir().hasil;
  assert.equal(snap.fen, "nnnnknnn/pppppppp/8/8/8/8/PPPPPPPP/1Q1QK1Q1 w - - 0 1");
  assert.ok(snap.langkah.length > 0);
  // Pion putih a2 maju dua petak — aturan catur diterapkan di brigade.
  pekerja.kirim({ id: 2, jenis: "langkah", gid: pekerja.balasanTerakhir().hasil.gid, uci: "a2a4" });
  assert.equal(pekerja.balasanTerakhir().galat, undefined);
  assert.equal(JSON.stringify(pekerja.balasanTerakhir().hasil.snap.sans), '["a4"]');
});
