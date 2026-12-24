import test from "node:test";
import assert from "node:assert/strict";
import { Chess } from "chess.js";
import { buatControllerAnimasi, buatTransisiLangkah, periksaIntentLangkah, geseranDenganAsalEksplisit, petaBidak } from "../src/modul/papan/index.js";

test("intent dinilai chess.js tanpa mengubah posisi, termasuk langkah khusus", () => {
  const fixtures = [
    [new Chess().fen(), "e2", "e4", undefined, "legal", "P"],
    ["4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1", "e4", "d5", undefined, "legal", "P"],
    ["4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1", "e5", "d6", undefined, "legal", "P"],
    ["4k3/8/8/8/8/8/8/4K2R w K - 0 1", "e1", "g1", undefined, "legal", "K"],
    ["7k/P7/8/8/8/8/8/7K w - - 0 1", "a7", "a8", undefined, "promosi", "Q"],
  ];
  for (const [fen, from, to, promotion, jenis, bidak] of fixtures) {
    const game = new Chess(fen), sebelumnya = game.fen();
    const penilaian = periksaIntentLangkah(game, { from, to, promotion });
    assert.equal(penilaian.jenis, jenis);
    assert.equal(game.fen(), sebelumnya, "pemeriksaan tidak mengubah FEN");
    const transisi = buatTransisiLangkah(sebelumnya, { from, to, promotion: promotion ?? (jenis === "promosi" ? "q" : undefined) });
    const gerak = game.move({ from, to, promotion: promotion ?? (jenis === "promosi" ? "q" : undefined) });
    assert.equal(transisi.fen, game.fen());
    assert.equal(petaBidak(game.fen())[to], bidak);
    const luncur = geseranDenganAsalEksplisit(sebelumnya, game.fen(), { from, to });
    assert.ok(luncur.some((g) => g.dari === from && g.ke === to));
    if (gerak.isKingsideCastle()) assert.ok(luncur.some((g) => g.dari === "h1" && g.ke === "f1"));
    if (gerak.isEnPassant()) assert.equal(petaBidak(game.fen()).d5, undefined);
  }
  const game = new Chess();
  assert.equal(periksaIntentLangkah(game, { from: "e2", to: "e5" }).jenis, "ilegal");
  assert.equal(game.fen(), new Chess().fen());
  assert.throws(() => buatTransisiLangkah(game.fen(), { from: "e2", to: "e5" }));
  const promo = new Chess(fixtures.at(-1)[0]);
  assert.equal(periksaIntentLangkah(promo, { from: "a7", to: "a8", promotion: "n" }).jenis, "legal");
  assert.equal(periksaIntentLangkah(promo, { from: "a7", to: "a8", promotion: "k" }).jenis, "ilegal");
});

test("controller membersihkan ghost, gaya dan callback lama saat animasi diganti atau dibatalkan", async () => {
  const daftar = [], dibersihkan = [], kosong = [], selesaiAlami = [];
  const el = { style: {}, animate() {
    let resolve, reject;
    const finished = new Promise((a, b) => { resolve = a; reject = b; });
    const gerak = { finished, resolve, cancel() { this.oncancel?.(); reject(Object.assign(new Error("cancel"), { name: "AbortError" })); } };
    daftar.push(gerak); return gerak;
  } };
  const c = buatControllerAnimasi({ saatKosong: () => kosong.push(true), saatSelesai: () => selesaiAlami.push(true) });
  assert.equal(c.mulai(el, [], {}, { zIndex: 20, bersihTambahan: () => dibersihkan.push("lama") }), true);
  c.mulai(el, [], {}, { zIndex: 60, bersihTambahan: () => dibersihkan.push("baru") });
  await Promise.resolve(); await Promise.resolve();
  assert.deepEqual(dibersihkan, ["lama"]);
  assert.equal(el.style.zIndex, "60", "callback usang tidak mereset animasi baru");
  assert.equal(c.jumlah, 1);
  c.batalSemua(); await Promise.resolve(); await Promise.resolve();
  assert.equal(c.jumlah, 0); assert.equal(el.style.zIndex, "");
  assert.deepEqual(dibersihkan, ["lama", "baru"]);
  assert.ok(kosong.length > 0);
  assert.deepEqual(selesaiAlami, [], "pembatalan tidak memberi sinyal selesai alami");
  assert.equal(c.mulai({}, [], {}, { bersihTambahan: () => dibersihkan.push("tanpa WAAPI") }), false);
  assert.equal(dibersihkan.at(-1), "tanpa WAAPI");
  c.mulai(el, [], {}, { zIndex: 60 });
  daftar.at(-1).resolve(); await Promise.resolve(); await Promise.resolve();
  assert.deepEqual(selesaiAlami, [true]);
  assert.equal(el.style.zIndex, "");
});
