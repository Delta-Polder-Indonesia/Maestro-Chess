import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { Chess } from "chess.js";
import { DAFTAR_KOLEKSI_SUARA } from "../src/modul/sesi/configKonteks.js";
import { alamatSuara, aturKoleksiPengguna, aturSuaraAktif, aturVolumePengguna, mainkanSuara, suaraLangkah, SUARA } from "../src/lib/suara.js";
import { bunyikanLangkahOtomatis } from "../src/halaman/TekaTeki/logika/suaraOtomatis.js";

const tick = () => new Promise((resolve) => setImmediate(resolve));

test("koleksi lama tidak masuk cache baru, mute membatalkan audio tertunda dan volume terbaru digunakan", async (t) => {
  const oldWindow = globalThis.window;
  const oldFetch = globalThis.fetch;
  const requests = [];
  const dimainkan = [];
  let selesaikanDecode;
  class AudioContext {
    state = "running";
    destination = {};
    decodeAudioData(data) { return data === "decode-lama" ? new Promise((resolve) => { selesaikanDecode = resolve; }) : Promise.resolve(data); }
    createGain() { return { gain: { value: 0 }, connect: () => {} }; }
    createBufferSource() {
      const sumber = { buffer: null, connect(gain) { this.gain = gain; return gain; }, start() { dimainkan.push([this.buffer, this.gain.gain.value]); } };
      return sumber;
    }
  }
  globalThis.window = { AudioContext };
  globalThis.fetch = (url) => new Promise((resolve) => requests.push({ url, resolve }));
  t.after(() => {
    globalThis.window = oldWindow; globalThis.fetch = oldFetch;
    aturSuaraAktif(true); aturVolumePengguna(1); aturKoleksiPengguna("standard");
  });
  aturSuaraAktif(true); aturVolumePengguna(1); aturKoleksiPengguna("standard");
  mainkanSuara(SUARA.langkahSendiri);
  aturKoleksiPengguna("piano");
  mainkanSuara(SUARA.langkahSendiri);
  assert.deepEqual(requests.map((r) => r.url), ["/sounds/standard/move-self.mp3", "/sounds/piano/Move.mp3"]);
  requests[1].resolve({ ok: true, arrayBuffer: async () => "piano" });
  await tick();
  requests[0].resolve({ ok: true, arrayBuffer: async () => "lama" });
  await tick();
  mainkanSuara(SUARA.langkahSendiri);
  assert.deepEqual(dimainkan.map((entry) => entry[0]), ["piano", "piano"]);

  aturKoleksiPengguna("robot");
  mainkanSuara(SUARA.makan);
  aturSuaraAktif(false);
  aturSuaraAktif(true); // mute lalu hidup lagi tidak menghidupkan permintaan lama
  requests[2].resolve({ ok: true, arrayBuffer: async () => "mute" });
  await tick();
  assert.equal(dimainkan.length, 2);

  aturKoleksiPengguna("nes");
  mainkanSuara(SUARA.makan);
  aturVolumePengguna(0.25);
  requests[3].resolve({ ok: true, arrayBuffer: async () => "volume" });
  await tick();
  assert.deepEqual(dimainkan.at(-1), ["volume", 0.7 * 0.25]);

  aturKoleksiPengguna("standard");
  mainkanSuara(SUARA.rokade);
  requests[4].resolve({ ok: true, arrayBuffer: async () => "decode-lama" });
  await tick();
  aturKoleksiPengguna("lisp");
  mainkanSuara(SUARA.rokade);
  requests[5].resolve({ ok: true, arrayBuffer: async () => "decode-baru" });
  await tick();
  selesaikanDecode("decode-lama");
  await tick();
  mainkanSuara(SUARA.rokade);
  assert.deepEqual(dimainkan.slice(-2).map((entry) => entry[0]), ["decode-baru", "decode-baru"]);

  aturSuaraAktif(false);
  const jumlah = requests.length;
  bunyikanLangkahOtomatis(new Chess().fen(), { from: "e2", to: "e4" });
  assert.equal(requests.length, jumlah, "langkah otomatis menghormati mute");
});

test("semua koleksi dan semua peristiwa yang terdaftar memiliki aset nyata", () => {
  try {
    for (const koleksi of DAFTAR_KOLEKSI_SUARA) {
      aturKoleksiPengguna(koleksi);
      for (const nama of Object.values(SUARA)) {
        const alamat = alamatSuara(nama);
        assert.ok(existsSync(`public${alamat}`), `${koleksi}: ${nama} -> ${alamat}`);
      }
    }
  } finally { aturKoleksiPengguna("standard"); }
});

test("prioritas suara langkah: akhir, skak, promosi, rokade, tangkapan, biasa", () => {
  const posisi = (check = false, over = false, mate = false) => ({ isCheck: () => check, isGameOver: () => over, isCheckmate: () => mate });
  const lengkap = { flags: "pkc", captured: "r" };
  assert.equal(suaraLangkah(lengkap, posisi(true, true, true)), SUARA.selesai);
  assert.equal(suaraLangkah(lengkap, posisi(true), { akhir: true }), SUARA.selesai);
  assert.equal(suaraLangkah(lengkap, posisi(true)), SUARA.skak);
  assert.equal(suaraLangkah(lengkap, posisi()), SUARA.promosi);
  assert.equal(suaraLangkah({ flags: "kc", captured: "p" }, posisi()), SUARA.rokade);
  assert.equal(suaraLangkah({ flags: "e" }, posisi()), SUARA.makan);
  assert.equal(suaraLangkah({ san: "a8=N" }, posisi()), SUARA.promosi);
  assert.equal(suaraLangkah({ flags: "n" }, posisi(), { lawan: true }), SUARA.langkahLawan);
  assert.equal(suaraLangkah({ flags: "n" }, posisi(false, true)), SUARA.remis);
  const game = new Chess();
  assert.equal(suaraLangkah(game.move("e4"), game), SUARA.langkahSendiri);
});

test("langkah otomatis menggunakan posisi sebelum langkah dan tidak melempar pada input rusak", () => {
  assert.doesNotThrow(() => bunyikanLangkahOtomatis("invalid", { from: "a1", to: "a2" }));
  assert.doesNotThrow(() => bunyikanLangkahOtomatis(new Chess().fen(), { from: "e2", to: "e4" }));
});
