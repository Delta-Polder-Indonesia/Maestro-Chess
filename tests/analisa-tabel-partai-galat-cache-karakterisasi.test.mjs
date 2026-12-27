import { NotifikasiUji } from "./bantuInteraksi.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { runInThisContext } from "node:vm";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import ts from "typescript";
import { indexedDB, IDBIndex, IDBKeyRange } from "fake-indexeddb";
import { storageMemori } from "./bantuStorage.mjs";

// IndexedDB dan data sintetis; layar asli dengan sebagian dependensi tiruan.
globalThis.localStorage = storageMemori();
globalThis.window = { indexedDB, setTimeout, clearTimeout };
globalThis.document = { querySelector: () => null };
globalThis.IDBKeyRange = IDBKeyRange;
const basis = await import("../src/halaman/Analisa/basisData.js");
const kelompok = await import("../src/modul/berkas/kelompok.js");
const { act } = TestRenderer;
const require = createRequire(import.meta.url);
const flush = async () => { for (let i = 0; i < 8; i++) await new Promise((resolve) => setImmediate(resolve)); };
const kosong = () => null;

function kompilasiDatabase(dependencies, path = "../src/halaman/Database/Database.jsx") {
  const file = new URL(path, import.meta.url);
  const compiled = ts.transpileModule(readFileSync(file, "utf8"), { fileName: file.pathname, compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const modul = { exports: {} };
  runInThisContext(`(function(require, module, exports) {\n${compiled}\n})`)((id) => {
    if (["react", "react/jsx-runtime", "lucide-react"].includes(id)) return require(id);
    if (id === "../../components/koleksi/index.js") return { StatusPemulihan: () => null };
    if (id === "../../lib/clipboard.js") return { salinTeks: async () => false };
    if (id === "../../modul/berkas/kelompok.js") return kelompok;
    if (id in dependencies) return dependencies[id];
    throw new Error(`Unexpected dependency: ${id}`);
  }, modul, modul.exports);
  return modul.exports.default;
}

function siapkanLayar(bacaPartai = basis.ambilDaftarPartai) {
  let revisi = 0;
  let pembaca = 0;
  let listener;
  const Database = kompilasiDatabase({
    "../../components/ui/index.js": { PanelLayar: ({ children, headerKanan }) => React.createElement("div", null, headerKanan, children) },
    "../svg/database.jsx": { default: kosong },
    "../../components/svg/index.js": { Back: kosong, IkonJelajahi: kosong },
    "../../components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children },
    "../../components/ui/Notifikasi.jsx": { default: NotifikasiUji },
    "../../lib/i18n.jsx": { useI18n: () => ({ t: (k) => k, bahasa: "id" }) },
    "../../modul/koleksi/database.js": {
      bacaRevisiBasis: () => revisi,
      langgananRevisi: (cb) => { listener = cb; return () => { listener = null; }; },
      ambilSemuaKoleksi: async () => [], hitungStatistikBasisData: async () => ({ totalPartai: 1 }),
      ambilDaftarPartai: (query) => { pembaca++; return bacaPartai(query); },
    },
    "../../modul/koleksi/index.js": { cobaBacaDaftarAkun: () => ({ berhasil: true, daftar: [] }) },
    "./komponen/formatDatabase.js": { BARIS_PER_HALAMAN: 20 },
    "./komponen/ToolbarJelajahi.jsx": { default: kosong },
    "./komponen/toolbarTabel.jsx": { default: kosong },
    "./komponen/kolomKoleksi.jsx": { default: (props) => React.createElement("div", { "data-uji": "kolom", ...props }) },
    "./komponen/panelRingkasanDatabase.jsx": { default: kosong },
    "./komponen/panelTabelData.jsx": { default: (props) => React.createElement("div", { "data-uji": "tabel", ...props }) },
    "./komponen/dialogDatabase.jsx": { default: kosong },
  });
  return { Database, pembaca: () => pembaca, revisi: () => revisi, ubahRevisi: () => { revisi++; listener?.(); } };
}

const props = { aktif: true, onTutup() {}, onAnalisa() {}, onBukaAkun() {} };

test("a genuinely empty table result is also cached across reopening", async (t) => {
  const layar = siapkanLayar();
  let renderer;
  t.after(() => { if (renderer) act(() => renderer.unmount()); });
  await act(async () => { renderer = TestRenderer.create(React.createElement(layar.Database, props)); await flush(); });
  await act(async () => { renderer.root.findByProps({ "data-uji": "kolom" }).props.setMode("tabel"); await flush(); });
  assert.deepEqual(renderer.root.findByProps({ "data-uji": "tabel" }).props.daftarPartai, []);
  assert.equal(renderer.root.findAllByProps({ "data-uji": "notif" }).length, 0);
  const selesai = layar.pembaca();
  assert.equal(selesai, 1);
  act(() => renderer.unmount());
  renderer = null;
  await act(async () => { renderer = TestRenderer.create(React.createElement(layar.Database, props)); await flush(); });
  assert.equal(layar.pembaca(), selesai);
  assert.deepEqual(renderer.root.findByProps({ "data-uji": "tabel" }).props.daftarPartai, []);
  assert.equal(renderer.root.findAllByProps({ "data-uji": "notif" }).length, 0);
});

test("failed read is not cached, retry recovers without a revision, and reopening reads again", async (t) => {
  const id = "tabel-cache-sintetis";
  const pgn = '[Event "Synthetic"]\n[White "Alice"]\n[Black "Bob"]\n\n1. e4 e5 *';
  assert.equal((await basis.simpanBanyakPartai([{ id, pgn, whiteName: "Alice", blackName: "Bob", timestamp: 1 }], { platform: "chessCom", username: "CacheSintetis" })).tersimpan, 1);
  const layar = siapkanLayar();
  let renderer;
  t.after(() => { if (renderer) act(() => renderer.unmount()); });
  await act(async () => { renderer = TestRenderer.create(React.createElement(layar.Database, props)); await flush(); });
  await act(async () => { renderer.root.findByProps({ "data-uji": "kolom" }).props.setMode("tabel"); await flush(); });
  const tabel = () => renderer.root.findByProps({ "data-uji": "tabel" }).props;
  assert.equal(tabel().daftarPartai[0].id, id);
  assert.equal(tabel().totalPartai, 1);

  const countAsli = IDBIndex.prototype.count;
  let injeksi = 0;
  IDBIndex.prototype.count = function (...args) {
    if (this.name === "timestamp") { injeksi++; throw new DOMException("synthetic count failure", "UnknownError"); }
    return countAsli.apply(this, args);
  };
  t.after(() => { IDBIndex.prototype.count = countAsli; });
  const sebelum = layar.pembaca();
  await act(async () => { layar.ubahRevisi(); await flush(); });
  assert.equal(layar.pembaca(), sebelum + 1);
  assert.equal(injeksi, 1);
  assert.deepEqual(tabel().daftarPartai, []);
  assert.equal(tabel().totalPartai, 1);
  assert.equal(tabel().galatPartai, true);
  IDBIndex.prototype.count = countAsli;
  assert.equal((await basis.ambilDaftarPartai({ limit: 20 })).total, 1);
  const setelahGagal = layar.pembaca();
  const revisiSetelahGagal = layar.revisi();
  await act(async () => { tabel().cobaMuatPartai(); await flush(); });
  assert.equal(layar.revisi(), revisiSetelahGagal);
  assert.equal(layar.pembaca(), setelahGagal + 1);
  assert.equal(tabel().galatPartai, false);
  assert.equal(tabel().daftarPartai[0].id, id);
  assert.equal(tabel().totalPartai, 1);

  // Gagal lagi pada revisi baru, lalu buka kembali sebelum ada retry.
  IDBIndex.prototype.count = function (...args) {
    if (this.name === "timestamp") throw new DOMException("synthetic count failure", "UnknownError");
    return countAsli.apply(this, args);
  };
  await act(async () => { layar.ubahRevisi(); await flush(); });
  assert.equal(tabel().galatPartai, true);
  const sebelumBuka = layar.pembaca();
  const revisiBuka = layar.revisi();
  IDBIndex.prototype.count = countAsli;
  act(() => renderer.unmount());
  renderer = null;
  await act(async () => { renderer = TestRenderer.create(React.createElement(layar.Database, props)); await flush(); });
  assert.equal(layar.revisi(), revisiBuka);
  assert.equal(layar.pembaca(), sebelumBuka + 1);
  assert.equal(tabel().galatPartai, false);
  assert.equal(tabel().daftarPartai[0].id, id);
  assert.equal(tabel().totalPartai, 1);
});

test("rejected read for a changed query shows failure, retry targets that query, and stale reads cannot overwrite it", async (t) => {
  let tangguh;
  const queries = [];
  let gagal = true;
  const layar = siapkanLayar((query) => {
    queries.push(query);
    if (query.koleksiId === "chessCom:terlambat") return new Promise((resolve) => { tangguh = resolve; });
    if (query.koleksiId === "chessCom:gagal" && gagal) return Promise.reject(new Error("synthetic rejection"));
    return Promise.resolve({ partai: [{ id: query.koleksiId || "awal" }], total: 1 });
  });
  let renderer;
  t.after(() => { if (renderer) act(() => renderer.unmount()); });
  await act(async () => { renderer = TestRenderer.create(React.createElement(layar.Database, props)); await flush(); });
  await act(async () => { renderer.root.findByProps({ "data-uji": "kolom" }).props.setMode("tabel"); await flush(); });
  const tabel = () => renderer.root.findByProps({ "data-uji": "tabel" }).props;
  assert.equal(tabel().daftarPartai[0].id, "awal");
  await act(async () => { renderer.root.findByProps({ "data-uji": "kolom" }).props.setKoleksiTerpilih("chessCom:terlambat"); await flush(); });
  assert.equal(typeof tangguh, "function");
  await act(async () => { renderer.root.findByProps({ "data-uji": "kolom" }).props.setKoleksiTerpilih("chessCom:gagal"); await flush(); });
  assert.equal(tabel().galatPartai, true);
  assert.deepEqual(tabel().daftarPartai, []);
  await act(async () => { tangguh({ partai: [{ id: "usang" }], total: 1 }); await flush(); });
  assert.equal(tabel().galatPartai, true);
  assert.deepEqual(tabel().daftarPartai, []);
  gagal = false;
  const revisi = layar.revisi();
  await act(async () => { tabel().cobaMuatPartai(); await flush(); });
  assert.equal(layar.revisi(), revisi);
  assert.equal(queries.at(-1).koleksiId, "chessCom:gagal");
  assert.equal(tabel().galatPartai, false);
  assert.equal(tabel().daftarPartai[0].id, "chessCom:gagal");
});

test("real table panel replaces the empty state with an accessible failure and retry action", () => {
  const Panel = kompilasiDatabase({
    "../../../components/ui/Notifikasi.jsx": { default: NotifikasiUji },
    "../../../lib/i18n.jsx": { useI18n: () => ({ t: (k) => k }) },
    "../../../components/ui/navigasi/index.js": { tekanPanahTab() {} },
    "../../../components/svg/index.js": { Database: kosong },
    "../../../components/ui/index.js": { DualRingSpinner: kosong },
    "./formatDatabase.js": { JUMLAH_BARIS_SKELETON: 1, daftarHalaman: () => [], BIRU: "blue", formatTanggal: () => "" },
    "./tabelPartai.jsx": { HeaderTabel: kosong, BarisSkeleton: kosong, BarisPartai: kosong },
    "./ikonDatabase.jsx": { IkonSearch: kosong },
  }, "../src/halaman/Database/komponen/panelTabelData.jsx");
  let dicoba = 0;
  let renderer;
  const p = { tampilan: "partai", cari: "", daftarPartai: [], memuat: false, galatPartai: true, cobaMuatPartai: () => dicoba++, totalHal: 1, daftarPemainTampil: [], daftarEventTampil: [] };
  act(() => { renderer = TestRenderer.create(React.createElement(Panel, p)); });
  const alert = renderer.root.findByProps({ "data-uji": "tabel-partai-gagal" });
  assert.equal(alert.props.role, "alert");
  assert.equal(alert.findByType("p").children[0], "analisa.basisData.muatGagal");
  assert.equal(renderer.root.findAllByType("table").length, 0);
  assert.equal(alert.findByType("button").children[0], "analisa.akun.cobaBacaLagi");
  act(() => alert.findByType("button").props.onClick());
  assert.equal(dicoba, 1);
  act(() => renderer.update(React.createElement(Panel, { ...p, galatPartai: false })));
  assert.equal(renderer.root.findAllByProps({ "data-uji": "tabel-partai-gagal" }).length, 0);
  assert.equal(renderer.root.findAllByType("table").length, 1);
  assert.equal(renderer.root.findAllByType("p").some((node) => node.children.includes("analisa.basisData.kosongJudul")), true);
  act(() => renderer.unmount());
});

test("retry after a failed second-page read keeps the same offset", async (t) => {
  let gagal = false;
  const queries = [];
  const layar = siapkanLayar(async (query) => {
    queries.push(query);
    if (gagal) return { partai: [], total: 0, galat: true };
    return { partai: [{ id: `offset-${query.offset}` }], total: 45 };
  });
  let renderer;
  t.after(() => { if (renderer) act(() => renderer.unmount()); });
  await act(async () => { renderer = TestRenderer.create(React.createElement(layar.Database, props)); await flush(); });
  await act(async () => { renderer.root.findByProps({ "data-uji": "kolom" }).props.setMode("tabel"); await flush(); });
  const tabel = () => renderer.root.findByProps({ "data-uji": "tabel" }).props;
  await act(async () => { tabel().setHal(2); await flush(); });
  assert.equal(tabel().daftarPartai[0].id, "offset-20");
  gagal = true;
  await act(async () => { layar.ubahRevisi(); await flush(); });
  assert.equal(tabel().galatPartai, true);
  assert.equal(queries.at(-1).offset, 20);
  gagal = false;
  await act(async () => { tabel().cobaMuatPartai(); await flush(); });
  assert.equal(queries.at(-1).offset, 20);
  assert.equal(tabel().galatPartai, false);
  assert.equal(tabel().daftarPartai[0].id, "offset-20");
});
