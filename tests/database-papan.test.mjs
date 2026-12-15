import test from "node:test";
import assert from "node:assert/strict";
import { Worker } from "node:worker_threads";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { Chess } from "chess.js";
import { indeksPartai, cariDalamPartai, siapkanPencarian, pecahSumber } from "../src/halaman/PapanAnalisis/database/indeks.js";
import { riwayatDariPgn } from "../src/halaman/PapanAnalisis/posisi.js";

const satu = '[Event "Test"]\n[White "A"]\n[Black "B"]\n[Result "1-0"]\n\n1. Nf3 d5 2. d4 Nf6 1-0';

test("indeks mengenali transposisi dan mempertahankan giliran serta hak rokade", () => {
  const p = indeksPartai(satu);
  const g = new Chess();
  for (const san of ["d4", "Nf6", "Nf3", "d5"]) g.move(san);
  const q = siapkanPencarian(g.fen());
  assert.equal(cariDalamPartai(p, q.target, ...q.sidik), "*");
  const start = siapkanPencarian(new Chess().fen());
  assert.equal(cariDalamPartai(p, start.target, ...start.sidik), "g1f3-");
  const beda = siapkanPencarian(new Chess().fen().replace("KQkq", "-").replace(" 0 1", " 33 24"));
  assert.equal(cariDalamPartai(p, beda.target, ...beda.sidik), null);
  assert.equal(pecahSumber(`${satu}\n\n${satu}`).length, 2);
  assert.equal(riwayatDariPgn(satu).length, 5);
});

test("worker mengindeks sekali per berkas identik, progres, statistik, halaman dan cache", async (t) => {
  const sampel = Array.from({ length: 25 }, (_, i) => `[Event "${i}"]\n[White "A${i}"]\n[Black "B${i}"]\n[Result "${i % 2 ? "0-1" : "1-0"}"]\n\n1. e4 e5 ${i % 2 ? "0-1" : "1-0"}`).join("\n\n");
  const workerUrl = pathToFileURL(resolve("src/halaman/PapanAnalisis/database/worker.js")).href;
  const code = `import { parentPort, workerData } from "node:worker_threads"; globalThis.self = globalThis; globalThis.postMessage = (msg) => parentPort.postMessage(msg); globalThis.fetch = async () => ({ ok: true, arrayBuffer: async () => new TextEncoder().encode(workerData.sample).buffer }); await import(workerData.url); parentPort.on("message", (data) => self.onmessage({data}));`;
  const w = new Worker(new URL(`data:text/javascript,${encodeURIComponent(code)}`), { workerData: { sample: sampel, url: workerUrl } });
  t.after(() => w.terminate());
  const pesan = [];
  let tunggu;
  w.on("message", (x) => { pesan.push(x); tunggu?.(); });
  w.on("error", (e) => { pesan.push({ jenis: "error", error: e }); tunggu?.(); });
  async function ambil(pred) {
    const deadline = Date.now() + 15000;
    while (Date.now() < deadline) {
      const index = pesan.findIndex((x) => pred(x) || x.jenis === "error");
      if (index >= 0) { const [x] = pesan.splice(index, 1); if (x.jenis === "error") throw x.error; return x; }
      await new Promise((resolve) => { const timer = setTimeout(resolve, 100); tunggu = () => { clearTimeout(timer); resolve(); }; });
    }
    throw new Error("worker timeout");
  }
  w.postMessage({ jenis: "impor", urls: ["a", "identik"] });
  assert.ok((await ambil((x) => x.jenis === "impor")).total === 25);
  assert.equal((await ambil((x) => x.jenis === "siap")).total, 25);
  const fen = new Chess().fen();
  w.postMessage({ jenis: "cari", fen, nomor: 1 });
  assert.ok((await ambil((x) => x.jenis === "cari")).total === 25);
  const hasil = await ambil((x) => x.jenis === "hasil");
  assert.equal(hasil.ids.length, 25);
  assert.deepEqual(hasil.langkah[0], { san: "e4", total: 25, putih: 13, hitam: 12, seri: 0 });
  w.postMessage({ jenis: "halaman", ids: hasil.ids, halaman: 1, nomor: 1 });
  assert.equal((await ambil((x) => x.jenis === "halaman")).daftar.length, 20);
  w.postMessage({ jenis: "halaman", ids: hasil.ids, halaman: 2, nomor: 1 });
  assert.equal((await ambil((x) => x.jenis === "halaman")).daftar.length, 5);
  w.postMessage({ jenis: "cari", fen, nomor: 2 });
  assert.equal((await ambil((x) => x.jenis === "hasil" && x.nomor === 2)).cache, true);
  w.postMessage({ jenis: "partai", id: hasil.ids[0] });
  assert.match((await ambil((x) => x.jenis === "partai")).pgn, /1\. e4 e5/);
});
