import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { Chess } from "chess.js";
import { batasRating, cerminFen, cerminLangkah, dekodeKebijakan, indeksLangkah, langkahDariIndeks, praProses, susunBatch, uraiBatch } from "../src/modul/maia/maia3.js";
import { MesinMaia, JALUR_ORT, URL_MODEL_MAIA, URL_PEKERJA_MAIA } from "../src/modul/maia/index.js";

test("bobot Maia adalah salinan utuh ChessClub", () => {
  const data = readFileSync(new URL("../public/engine/maia3/maia3_simplified.onnx", import.meta.url));
  assert.equal(data.length, 45683686);
  assert.equal(createHash("sha1").update(`blob ${data.length}\0`).update(data).digest("hex"), "f8a21282b2a8e8a44257fba20d4b40f9b9678c38");
  assert.equal(createHash("sha256").update(data).digest("hex"), "405bf76c15727dad8728b352c06a8f3c1b80fb2760e8d666b32485c63d75b856");
});

test("encoding, pencerminan, promosi, dan pembatasan langkah legal", () => {
  assert.equal(indeksLangkah("e2", "e4"), 796);
  assert.equal(indeksLangkah("a7", "a8", "q"), 4096);
  assert.equal(langkahDariIndeks(4351), "h7h8n");
  assert.equal(cerminLangkah(cerminLangkah("e7e8q")), "e7e8q");
  const game = new Chess(); game.move("e4");
  const fen = game.fen();
  assert.equal(cerminFen(cerminFen(fen)), fen);
  const { token, topeng, hitam, uciSah } = praProses(fen);
  assert.equal(token.length, 768);
  assert.equal(hitam, true);
  const logits = new Float32Array(4352);
  const policy = dekodeKebijakan(logits, topeng, { hitam });
  assert.deepEqual(Object.keys(policy).sort(), [...uciSah].sort());
  assert.ok(Math.abs(Object.values(policy).reduce((a, b) => a + b, 0) - 1) < 1e-9);
  assert.equal(batasRating(100), 250);
  assert.equal(batasRating(3000), 2600);
  for (const rating of [250, 400, 550, 700, 1500, 2500, 2600]) assert.equal(batasRating(rating), rating);
  const batch = susunBatch([fen, fen, fen], [250, 400, 550], [250, 400, 550]);
  assert.deepEqual([...batch.self], [250, 400, 550]);
  assert.deepEqual([...batch.oppo], [250, 400, 550]);
  assert.equal(batch.token.length, 2304);
  assert.equal(uraiBatch(logits, new Float32Array([0, 0, 0]), batch.posisi.slice(0, 1)).length, 1);
});

test("klien menyiapkan worker, mengirim tensor, melepas worker dan memakai path lokal", async (t) => {
  const lama = globalThis.Worker;
  const pesan = [], inferensi = [];
  globalThis.Worker = class {
    constructor(url) { this.url = url; }
    postMessage(data) {
      pesan.push(data.jenis);
      if (data.jenis === "inferensi") inferensi.push(data);
      if (data.jenis === "init") queueMicrotask(() => this.onmessage({ data: { jenis: "keadaan", status: "perluUnduh" } }));
      if (data.jenis === "unduh") queueMicrotask(() => this.onmessage({ data: { jenis: "keadaan", status: "siap" } }));
      if (data.jenis === "inferensi") queueMicrotask(() => this.onmessage({ data: { jenis: "inferensi", id: data.id, logitsLangkah: new Float32Array(4352), logitsNilai: new Float32Array(3) } }));
    }
    terminate() { this.terminated = true; }
  };
  t.after(() => { if (lama === undefined) delete globalThis.Worker; else globalThis.Worker = lama; });
  const mesin = new MesinMaia();
  const result = await mesin.cariLangkah(new Chess().fen(), { ambilTeratas: true });
  assert.match(result.uci, /^[a-h][1-8][a-h][1-8][qrbn]?$/);
  assert.deepEqual(pesan, ["init", "unduh", "inferensi"]);
  const rated = await mesin.cariLangkah(new Chess().fen(), { rating: 550, ratingLawan: 700, ambilTeratas: true });
  assert.equal(rated.rating, 550);
  assert.equal(new Float32Array(inferensi[1].eloSelf)[0], 550);
  assert.equal(new Float32Array(inferensi[1].eloOppo)[0], 700);
  const instance = mesin.pekerja;
  assert.equal(instance.url, URL_PEKERJA_MAIA);
  assert.equal(URL_MODEL_MAIA, "/engine/maia3/maia3_simplified.onnx");
  assert.equal(JALUR_ORT, "/engine/maia3/ort/");
  mesin.tamat();
  assert.equal(instance.terminated, true);
});

test("retry setelah gagal membuat percobaan baru dan mengabaikan worker lama", async (t) => {
  const lama = globalThis.Worker;
  const workers = [];
  globalThis.Worker = class {
    constructor(url) { this.url = url; this.pesan = []; workers.push(this); }
    postMessage(data) {
      this.pesan.push(data.jenis);
      if (data.jenis === "init") queueMicrotask(() => this.onmessage?.({ data: { jenis: "keadaan", status: "siap", progres: 100 } }));
    }
    terminate() { this.terminated = true; }
  };
  t.after(() => { if (lama === undefined) delete globalThis.Worker; else globalThis.Worker = lama; });
  const mesin = new MesinMaia();
  await mesin.siapkan();
  const pertama = workers[0];
  const pesanPertama = pertama.onmessage;
  assert.equal(mesin.status, "siap");

  mesin.gagalkan(new Error("worker boom"));
  assert.equal(pertama.terminated, true);
  assert.equal(mesin.pekerja, null);
  assert.equal(mesin.status, "gagal");

  await mesin.siapkan();
  assert.equal(mesin.status, "siap");
  assert.equal(mesin.keadaan().galat, null);
  assert.equal(workers.length, 2);
  assert.notEqual(workers[1], pertama);
  assert.deepEqual(workers[1].pesan, ["init"]);

  // Even a callback retained by the old worker cannot undo the new ready state.
  pesanPertama({ data: { jenis: "keadaan", status: "mengunduh", progres: 20 } });
  assert.equal(mesin.status, "siap");
  assert.equal(mesin.pekerja, workers[1]);
  mesin.tamat();
  assert.equal(workers[1].terminated, true);
});

test("membatalkan setup yang masih berjalan menolaknya tanpa mengganggu retry", async (t) => {
  const lama = globalThis.Worker;
  const workers = [];
  globalThis.Worker = class {
    constructor() { workers.push(this); }
    postMessage(data) {
      if (data.jenis === "init" && workers.length === 2) queueMicrotask(() => this.onmessage?.({ data: { jenis: "keadaan", status: "siap" } }));
    }
    terminate() { this.terminated = true; }
  };
  t.after(() => { if (lama === undefined) delete globalThis.Worker; else globalThis.Worker = lama; });
  const mesin = new MesinMaia();
  const pertama = mesin.siapkan();
  mesin.gagalkan(new Error("setup lama gagal"));
  await assert.rejects(pertama, /setup lama gagal/);
  await mesin.siapkan();
  assert.equal(mesin.status, "siap");
  assert.equal(workers.length, 2);
  assert.equal(workers[0].terminated, true);
  mesin.tamat();
});

test("tamat menutup retry yang dimulai subscriber dari notifikasi gagal", async (t) => {
  const lama = globalThis.Worker;
  const workers = [];
  globalThis.Worker = class {
    constructor() { workers.push(this); }
    postMessage(data) {
      if (data.jenis === "init") queueMicrotask(() => this.onmessage?.({ data: { jenis: "keadaan", status: "siap" } }));
    }
    terminate() { this.terminated = true; }
  };
  t.after(() => { if (lama === undefined) delete globalThis.Worker; else globalThis.Worker = lama; });
  const mesin = new MesinMaia();
  let retry;
  mesin.langganan((keadaan) => {
    if (keadaan.status === "gagal" && !retry) retry = mesin.siapkan().catch((galat) => galat);
  });
  await mesin.siapkan();
  mesin.tamat();
  assert.match((await retry).message, /dihentikan|dibatalkan/);
  assert.equal(mesin.status, "idle");
  assert.equal(mesin.pekerja, null);
  assert.equal(workers.length, 2);
  assert.ok(workers.every((pekerja) => pekerja.terminated));
});
