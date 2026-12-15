import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import TestRenderer from "react-test-renderer";
import { Chess } from "chess.js";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";
import { posisiAwal, tambahLangkah } from "../src/halaman/PapanAnalisis/posisi.js";

const { act } = TestRenderer;
const KonteksMesin = React.createContext(null);
const muat = buatPemuatJsx({
  "src/modul/sesi/mesin.js": { KonteksMesin },
  "src/modul/analisis/buku.js": { cariNamaPembukaan: async () => () => "Buku uji" },
});
const { useAnalisaPapan } = muat("src/halaman/PapanAnalisis/logika/analisaPapan.js");
const tunggu = () => new Promise((resolve) => setTimeout(resolve, 190));
function hasil(fen) {
  const game = new Chess(fen);
  const daftarPv = game.moves({ verbose: true }).slice(0, 2).map((m, i) => ({
    peringkat: i + 1, cp: 20 - i * 10, pv: [m.from + m.to + (m.promotion ?? "")],
  }));
  return { uci: daftarPv[0]?.pv[0], info: { cp: 20, kedalaman: 8, pv: daftarPv[0]?.pv }, daftarPv };
}
function buatHarness(t, engine, riwayat, indeks) {
  const asli = globalThis.window;
  globalThis.window = {};
  t.after(() => { if (asli === undefined) delete globalThis.window; else globalThis.window = asli; });
  let nilai;
  let view;
  function Harness({ riwayat, indeks, kunci = "awal", aktif = true }) {
    const konteksPenilaian = React.useMemo(() => ({ riwayat, indeks }), [riwayat, indeks]);
    nilai = useAnalisaPapan({ fen: riwayat[indeks].fen, aktif, multiPv: 1, kedalaman: 8, kunciPengaturan: kunci, konteksPenilaian });
    return null;
  }
  const mesin = { status: "siap", idEngine: "uji", ambilMesin: () => ({ engine }) };
  const gambar = (props) => React.createElement(KonteksMesin.Provider, { value: mesin }, React.createElement(Harness, { riwayat, indeks, ...props }));
  act(() => { view = TestRenderer.create(gambar()); });
  t.after(() => act(() => view.unmount()));
  return { nilai: () => nilai, update: (props) => act(() => view.update(gambar(props))) };
}
const jalur = tambahLangkah(posisiAwal(), 0, { from: "e2", to: "e4" }).riwayat;

test("buka langsung ply 1: engine yang sama mencari posisi sekarang dan sebelumnya, buku sama", async (t) => {
  const permintaan = [];
  const engine = { setop() {}, cari: async (opsi) => { permintaan.push(opsi); return hasil(opsi.fen); } };
  const h = buatHarness(t, engine, jalur, 1);
  await act(tunggu);
  assert.deepEqual(permintaan.map((x) => x.fen), [jalur[1].fen, jalur[0].fen]);
  assert.ok(permintaan.every((x) => x.multiPv === 2));
  assert.equal(h.nilai().baris.length, 1, "jumlah baris UI tetap pilihan pengguna");
  assert.equal(h.nilai().ratingLangkah, "book");
  h.update({ kunci: "opsi-baru" });
  assert.equal(h.nilai().ratingLangkah, undefined);
  await act(tunggu);
  assert.equal(permintaan.length, 4, "cache lama tidak dipakai setelah opsi berubah");
});

test("berjalan cepat sebelum akar selesai: hasil lama tidak menempel, akar dicari kembali", async (t) => {
  const permintaan = [];
  let selesaiAkar;
  let pertama = true;
  const engine = { setop() {}, cari: async ({ fen }) => {
    permintaan.push(fen);
    if (pertama) { pertama = false; return new Promise((resolve) => { selesaiAkar = resolve; }); }
    return hasil(fen);
  } };
  const h = buatHarness(t, engine, posisiAwal(), 0);
  await act(tunggu);
  h.update({ riwayat: jalur, indeks: 1 });
  await act(async () => { selesaiAkar(hasil(jalur[0].fen)); });
  assert.equal(h.nilai().ratingLangkah, undefined);
  await act(tunggu);
  assert.deepEqual(permintaan, [jalur[0].fen, jalur[1].fen, jalur[0].fen]);
  assert.equal(h.nilai().ratingLangkah, "book");
});

test("navigasi saat pelengkapan evaluasi berlangsung membatalkan dan menolak hasil terlambat", async (t) => {
  let selesaiSebelum;
  let stop = 0;
  const engine = { setop() { stop++; }, cari: async ({ fen }) => {
    if (fen === jalur[0].fen) return new Promise((resolve) => { selesaiSebelum = resolve; });
    return hasil(fen);
  } };
  const h = buatHarness(t, engine, jalur, 1);
  await act(tunggu);
  assert.equal(typeof selesaiSebelum, "function");
  h.update({ aktif: false });
  await act(async () => { selesaiSebelum(hasil(jalur[0].fen)); });
  assert.equal(stop, 1);
  assert.equal(h.nilai().ratingLangkah, undefined);
});
