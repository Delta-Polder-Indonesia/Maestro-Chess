import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import TestRenderer from "react-test-renderer";
import { Chess } from "chess.js";
import { BERKAS_DATABASE_LOKAL, useDatabaseLokal } from "../src/halaman/PapanAnalisis/database/useDatabaseLokal.js";
import { hapusTautan } from "../src/halaman/PapanAnalisis/logika/anotasi.js";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";
const { act } = TestRenderer;
const fen = new Chess().fen();
const jeda = () => new Promise((r) => setTimeout(r, 190));
function deferred() { let resolve; const promise = new Promise((r) => { resolve = r; }); return { promise, resolve }; }

test("audit: local database ignores stale errors, pagination and game responses", (t) => {
  const oldWorker = globalThis.Worker;
  const oldLocation = globalThis.location;
  let worker;
  const workers = [];
  globalThis.Worker = class {
    constructor() { workers.push(this); this.messages = []; this.terminated = false; }
    postMessage(m) { this.messages.push(m); }
    terminate() { this.terminated = true; }
    emit(m) { if (this.onmessage) act(() => this.onmessage({ data: m })); }
  };
  globalThis.location = { href: "https://example.test/" };
  let state; let props = { aktif: true, fen, onBuka: () => { opened++; } }; let view; let opened = 0;
  function Probe(p) { state = useDatabaseLokal(p); return null; }
  const update = (p) => { props = { ...props, ...p }; act(() => view.update(React.createElement(Probe, props))); };
  t.after(() => { act(() => view.unmount()); if (oldWorker === undefined) delete globalThis.Worker; else globalThis.Worker = oldWorker; if (oldLocation === undefined) delete globalThis.location; else globalThis.location = oldLocation; });
  act(() => { view = TestRenderer.create(React.createElement(Probe, props)); });
  worker = workers[0];
  assert.deepEqual(BERKAS_DATABASE_LOKAL, ["pgn/Grandmaster/A00.pgn", "pgn/Grandmaster/A01.pgn"]);
  assert.deepEqual(state.berkas, BERKAS_DATABASE_LOKAL);
  assert.deepEqual(
    worker.messages[0].urls.map((url) => new URL(url).pathname),
    ["/pgn/Grandmaster/A00.pgn", "/pgn/Grandmaster/A01.pgn"],
  );
  worker.emit({ jenis: "siap" });
  const first = worker.messages.find((m) => m.jenis === "cari");
  worker.emit({ jenis: "hasil", nomor: first.nomor, ids: Array.from({ length: 60 }, (_, i) => i), langkah: [] });
  act(() => { state.ubahHalaman(2); state.ubahHalaman(3); });
  const pages = worker.messages.filter((m) => m.jenis === "halaman");
  worker.emit({ ...pages.at(-1), daftar: [{ id: 40 }] });
  worker.emit({ ...pages.at(-2), daftar: [{ id: 20 }] });
  assert.equal(state.halaman, 3);
  assert.equal(state.daftar[0].id, 40);
  act(() => state.buka(40));
  const partai = worker.messages.at(-1);
  const game = new Chess(); game.move("d4");
  update({ fen: game.fen() });
  assert.equal(state.data, null);
  worker.emit({ jenis: "galat", nomor: first.nomor, pesan: "stale" });
  assert.notEqual(state.status, "galat");
  worker.emit({ ...partai, pgn: "1. e4 *" });
  assert.equal(opened, 0);
  const current = worker.messages.filter((m) => m.jenis === "cari").at(-1);
  worker.emit({ jenis: "hasil", nomor: current.nomor, ids: [0], langkah: [] });
  act(() => state.buka(0));
  worker.emit({ ...worker.messages.at(-1), pgn: "1. d4 *" });
  assert.equal(opened, 1);
  update({ aktif: false });
  assert.equal(worker.terminated, true, "worker dihentikan segera ketika panel dinonaktifkan");
  const workerTersembunyi = workers[0];
  assert.equal(workerTersembunyi.onmessage, null, "listener pesan dilepas dari worker yang telah dihentikan");
  workerTersembunyi.emit({ jenis: "hasil", nomor: current.nomor, ids: [0], langkah: [] });
  assert.equal(state.data, null);
  update({ aktif: true });
  assert.equal(workers.length, 2, "worker dibuat ulang hanya setelah panel aktif kembali");
  assert.notEqual(workers[1], worker);
  assert.equal(workerTersembunyi.terminated, true);
  workers[1].emit({ jenis: "galat", pesan: "HTTP 503" });
  assert.equal(state.status, "galat");
  assert.equal(workers[1].terminated, true, "worker rusak dihentikan sebelum percobaan ulang");
  act(() => state.cobaUlang());
  assert.equal(workers.length, 3, "aksi coba ulang membuat worker dan memulai impor baru");
  assert.equal(workers[2].messages[0].jenis, "impor");
  assert.equal(state.status, "impor");
});

test("audit: old live engine rows hidden during navigation; late result and sync throws handled", async (t) => {
  const muat = buatPemuatJsx();
  const { KonteksMesin } = muat("src/modul/sesi/mesin.js");
  const { useAnalisaPapan } = muat("src/halaman/PapanAnalisis/logika/analisaPapan.js");
  const jobs = [];
  let fail = false;
  const engine = { setop() {}, cari() { if (fail) throw new Error("sync failure"); const d = deferred(); jobs.push(d); return d.promise; } };
  const mesin = { status: "siap", idEngine: "test", ambilMesin: () => ({ engine }) };
  let state; let view;
  function Probe({ fen }) { state = useAnalisaPapan({ fen, aktif: true, kedalaman: 8 }); return null; }
  const render = (f) => React.createElement(KonteksMesin.Provider, { value: mesin }, React.createElement(Probe, { fen: f }));
  act(() => { view = TestRenderer.create(render(fen)); });
  t.after(() => act(() => view.unmount()));
  await act(jeda);
  await act(async () => jobs[0].resolve({ info: { cp: 25, pv: ["e2e4"] } }));
  assert.equal(state.baris[0].langkah, "e4");
  const game = new Chess(); game.move("d4");
  act(() => view.update(render(game.fen())));
  assert.deepEqual(state.baris, []);
  await act(jeda);
  act(() => view.update(render(fen)));
  await act(async () => jobs[1].resolve({ info: { cp: 99, pv: ["d7d5"] } }));
  assert.deepEqual(state.baris, []);
  fail = true;
  await act(jeda);
  assert.match(state.galat, /sync failure/);
});

test("audit: live evaluation keeps the last valid score while clearing position-specific data", async (t) => {
  const muat = buatPemuatJsx();
  const { KonteksMesin } = muat("src/modul/sesi/mesin.js");
  const { useAnalisaPapan } = muat("src/halaman/PapanAnalisis/logika/analisaPapan.js");
  const jobs = [];
  const engine = { setop() {}, cari(opsi) { return new Promise((resolve) => jobs.push({ ...opsi, resolve })); } };
  const mesin = { status: "siap", idEngine: "test", ambilMesin: () => ({ engine }) };
  let state; let view;
  function Probe({ fen }) { state = useAnalisaPapan({ fen, aktif: true, kedalaman: 8 }); return null; }
  const render = (f) => React.createElement(KonteksMesin.Provider, { value: mesin }, React.createElement(Probe, { fen: f }));
  act(() => { view = TestRenderer.create(render(fen)); });
  t.after(() => act(() => view.unmount()));
  await act(jeda);
  act(() => jobs[0].padaInfo({ cp: 200, pv: ["e2e4"] }));
  assert.deepEqual(state.evaluasi, { advantage: ["cp", "200"], whiteMoving: true, fen });
  const game = new Chess(); game.move("e4"); const berikut = game.fen();
  act(() => view.update(render(berikut)));
  assert.equal(state.evaluasi, null);
  assert.deepEqual(state.evaluasiTerakhir, { advantage: ["cp", "200"], whiteMoving: true, fen });
  assert.deepEqual(state.baris, []);
  await act(jeda);
  act(() => jobs[0].padaInfo({ cp: -900, pv: ["e2e4"] }));
  await act(async () => jobs[0].resolve({ info: { cp: -900, pv: ["e2e4"] } }));
  assert.equal(state.evaluasi, null);
  assert.deepEqual(state.evaluasiTerakhir, { advantage: ["cp", "200"], whiteMoving: true, fen });
  act(() => jobs[1].padaInfo({ cp: null, mate: null, pv: ["e7e5"] }));
  assert.equal(state.evaluasi, null);
  act(() => jobs[1].padaInfo({ cp: 75, pv: ["e7e5"], adaBatas: true }));
  assert.equal(state.evaluasi, null);
  act(() => jobs[1].padaInfo({ cp: 75, pv: ["e7e5"] }));
  assert.deepEqual(state.evaluasi, { advantage: ["cp", "75"], whiteMoving: false, fen: berikut });
  await act(async () => jobs[1].resolve({ info: { cp: null, mate: null, pv: ["e7e5"] } }));
  assert.deepEqual(state.evaluasi, { advantage: ["cp", "75"], whiteMoving: false, fen: berikut });
  assert.deepEqual(state.evaluasiTerakhir, state.evaluasi);
});

test("audit: child evaluator replaces worker after engine choice changes", async (t) => {
  const workers = [];
  class Engine {
    constructor(options) { if (options.url === "engine-c") throw new Error("constructor failed"); this.options = options; this.terminated = false; workers.push(this); }
    mulai() { return Promise.resolve(); }
    cari() { return new Promise(() => {}); }
    setop() {}
    tamat() { this.terminated = true; }
  }
  const muat = buatPemuatJsx({ "src/modul/analisis/mesin.js": { EngineCatur: Engine, cariEngine: (id) => ({ url: id }) } });
  const { usePenilaianAnak } = muat("src/halaman/PapanAnalisis/logika/penilaianAnak.js");
  let state; let view;
  function Probe({ id }) { state = usePenilaianAnak({ fen, aktif: true, idEngine: id }); return null; }
  act(() => { view = TestRenderer.create(React.createElement(Probe, { id: "engine-a" })); });
  t.after(() => act(() => view.unmount()));
  await act(jeda);
  assert.equal(workers[0].options.url, "engine-a");
  act(() => view.update(React.createElement(Probe, { id: "engine-b" })));
  assert.equal(workers[0].terminated, true);
  assert.ok(state.baris.every((b) => !b.selesai));
  await act(jeda);
  assert.equal(workers[1].options.url, "engine-b");
  act(() => view.update(React.createElement(Probe, { id: "engine-c" })));
  await act(jeda);
  assert.equal(state.status, "gagal");
});

test("audit: unlink preserves other formatting and removes the URL", () => {
  const text = '**bold** [label](https://example.test) ~~rest~~';
  assert.equal(hapusTautan(text, 0, text.length).teks, '**bold** label ~~rest~~');
  assert.equal(hapusTautan(text, 14, 14).teks, '**bold** label ~~rest~~');
  assert.equal(hapusTautan(text, 0, 3).teks, text);
});

test("audit: report constructor failure is a handled error, not a rejected click", async (t) => {
  const muat = buatPemuatJsx({ "src/modul/analisis/mesin.js": { EngineCatur: class {}, cariEngine: () => ({ url: "fake" }) } });
  const { useLaporanPapan } = muat("src/halaman/PapanAnalisis/logika/laporan.js");
  const game = new Chess(); const root = game.fen(); game.move("e4");
  const riwayat = [{ fen: root }, { fen: game.fen(), san: "e4", from: "e2", to: "e4" }];
  let state; let view;
  function Probe() { state = useLaporanPapan({ riwayat, mesin: { status: "siap", opsi: {} }, buatEngine: () => { throw new Error("worker unavailable"); } }); return null; }
  act(() => { view = TestRenderer.create(React.createElement(Probe)); });
  t.after(() => act(() => view.unmount()));
  await act(async () => { await state.jalankan(); });
  assert.equal(state.keadaan.status, "gagal");
  assert.match(state.keadaan.galat, /worker unavailable/);
});

test("audit: snapshot waits for encoding failure; text download reports dispatch failure", async (t) => {
  const muat = buatPemuatJsx({ "src/components/chess/index.js": {}, "src/modul/sesi/preferensi.js": {} });
  const { unduhKanvas, unduhTeks } = muat("src/halaman/PapanAnalisis/logika/tangkapanPapan.js");
  assert.equal(await unduhKanvas({ toBlob: (callback) => callback(null) }), false);
  assert.equal(await unduhKanvas({ toBlob: () => { throw new Error("tainted"); } }), false);
  const original = globalThis.document;
  globalThis.document = { createElement() { throw new Error("download blocked"); } };
  t.after(() => { if (original === undefined) delete globalThis.document; else globalThis.document = original; });
  assert.equal(unduhTeks("PGN", "test.pgn"), false);
});
