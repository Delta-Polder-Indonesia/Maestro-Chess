import { NotifikasiUji } from "./bantuInteraksi.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { runInThisContext } from "node:vm";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import ts from "typescript";
import { indexedDB, IDBIndex, IDBKeyRange, IDBObjectStore } from "fake-indexeddb";
import { storageMemori } from "./bantuStorage.mjs";

// Hanya data sintetis dan injeksi galat; bukan observasi browser nyata.
globalThis.localStorage = storageMemori();
globalThis.window = { indexedDB, setTimeout, clearTimeout };
globalThis.document = { querySelector: () => null };
globalThis.IDBKeyRange = IDBKeyRange;
const basis = await import("../src/halaman/Analisa/basisData.js");
const kelompok = await import("../src/modul/berkas/kelompok.js");
const koleksiId = "chessCom:eksporsintetis";
const opsi = { koleksiId, platform: "chessCom", username: "eksporsintetis" };
const pgn = '[Event "Synthetic"]\n[White "Alice"]\n[Black "Bob"]\n\n1. e4 e5 *';
const flush = () => new Promise((resolve) => setImmediate(resolve));

function gagalCount(t) {
  const asli = IDBIndex.prototype.count;
  let panggilan = 0;
  IDBIndex.prototype.count = function (...args) {
    if (this.name === "koleksiWaktu") {
      panggilan++;
      throw new DOMException("synthetic read failure", "UnknownError");
    }
    return asli.apply(this, args);
  };
  const pulihkan = () => { IDBIndex.prototype.count = asli; };
  t.after(pulihkan);
  return { pulihkan, jumlah: () => panggilan };
}

test("export rejects a simulated count failure but preserves valid empty and successful results", async (t) => {
  const kosong = { koleksiId: "chessCom:kosongeksportest" };
  const bacaanKosong = await basis.ambilDaftarPartai({ ...kosong, limit: 0 });
  assert.equal(bacaanKosong.total, 0);
  assert.notEqual(bacaanKosong.galat, true);
  assert.equal(await basis.eksporPgnKoleksi(kosong), "");

  assert.equal((await basis.simpanBanyakPartai([{ id: "ekspor-sintetis", pgn, whiteName: "Alice", blackName: "Bob", timestamp: 1 }], { platform: "chessCom", username: "EksporSintetis" })).tersimpan, 1);
  assert.equal(await basis.eksporPgnKoleksi(opsi), pgn);
  assert.equal(await basis.eksporPgnKoleksi({ ...opsi, cari: "tidak-ada-sintetis" }), "");
  const revisi = basis.bacaRevisiBasis();
  const injeksi = gagalCount(t);
  assert.deepEqual(await basis.ambilDaftarPartai({ ...opsi, limit: 0 }), { partai: [], total: 0, galat: true });
  await assert.rejects(basis.eksporPgnKoleksi(opsi), /Gagal membaca partai untuk ekspor PGN/);
  assert.equal(injeksi.jumlah(), 2);
  injeksi.pulihkan();
  assert.equal(basis.bacaRevisiBasis(), revisi);
  assert.equal((await basis.ambilDaftarPartai({ ...opsi, limit: 0 })).total, 1);
  assert.equal(await basis.eksporPgnKoleksi(opsi), pgn);
});

test("export rejects an aborted count transaction and recovers", async (t) => {
  const asli = IDBIndex.prototype.count;
  let abort = 0;
  IDBIndex.prototype.count = function (...args) {
    const req = asli.apply(this, args);
    if (this.name === "koleksiWaktu") {
      abort++;
      queueMicrotask(() => this.objectStore.transaction.abort());
    }
    return req;
  };
  t.after(() => { IDBIndex.prototype.count = asli; });
  await assert.rejects(basis.eksporPgnKoleksi(opsi), /Gagal membaca partai untuk ekspor PGN/);
  assert.equal(abort, 1);
  IDBIndex.prototype.count = asli;
  assert.equal(await basis.eksporPgnKoleksi(opsi), pgn);
});

test("export rejects cursor setup errors on filtered reads and recovers", async (t) => {
  const asli = IDBIndex.prototype.openCursor;
  let panggilan = 0;
  IDBIndex.prototype.openCursor = function (...args) {
    if (this.name === "koleksiWaktu") {
      panggilan++;
      throw new DOMException("synthetic cursor failure", "UnknownError");
    }
    return asli.apply(this, args);
  };
  t.after(() => { IDBIndex.prototype.openCursor = asli; });
  const bersaring = { ...opsi, cari: "Alice" };
  assert.deepEqual(await basis.ambilDaftarPartai(bersaring), { partai: [], total: 0, galat: true });
  await assert.rejects(basis.eksporPgnKoleksi(bersaring), /Gagal membaca partai untuk ekspor PGN/);
  assert.equal(panggilan, 2);
  IDBIndex.prototype.openCursor = asli;
  assert.equal(await basis.eksporPgnKoleksi(bersaring), pgn);
});

const require = createRequire(import.meta.url);
const { act } = TestRenderer;
const komponenKosong = () => null;
function kompilasiDatabase(dependencies) {
  const file = new URL("../src/halaman/Database/Database.jsx", import.meta.url);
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

test("Database reports export read failure, retains empty dialog for empty results and can retry", async (t) => {
  const koleksi = (await basis.ambilSemuaKoleksi()).find((item) => item.id === koleksiId);
  assert.ok(koleksi);
  const Database = kompilasiDatabase({
    "../../components/ui/index.js": { PanelLayar: ({ children, headerKanan }) => React.createElement("div", null, headerKanan, children) },
    "../svg/database.jsx": { default: komponenKosong },
    "../../components/svg/index.js": { Back: komponenKosong, IkonJelajahi: komponenKosong },
    "../../components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children },
    "../../components/ui/Notifikasi.jsx": { default: NotifikasiUji },
    "../../lib/i18n.jsx": { useI18n: () => ({ t: (k) => k, bahasa: "id" }) },
    "../../modul/koleksi/database.js": {
      bacaRevisiBasis: basis.bacaRevisiBasis, langgananRevisi: () => () => {},
      ambilSemuaKoleksi: async () => [koleksi], hitungStatistikBasisData: async () => ({ totalPartai: 1 }),
      hitungStatistikKoleksiRingan: async () => ({ jumlah: 1 }),
      ambilDaftarPartai: async () => ({ partai: [], total: 0 }),
      pastikanKoleksi: async () => koleksi, eksporPgnKoleksi: basis.eksporPgnKoleksi, ambilPartai: basis.ambilPartai,
    },
    "../../modul/koleksi/index.js": { cobaBacaDaftarAkun: () => ({ berhasil: true, daftar: [] }) },
    "./komponen/formatDatabase.js": { BARIS_PER_HALAMAN: 20 },
    "./komponen/ToolbarJelajahi.jsx": { default: komponenKosong },
    "./komponen/toolbarTabel.jsx": { default: komponenKosong },
    "./komponen/kolomKoleksi.jsx": { default: (props) => React.createElement("div", { "data-uji": "kolom", ...props }) },
    "./komponen/panelRingkasanDatabase.jsx": { default: (props) => React.createElement("div", { "data-uji": "ringkasan", ...props }) },
    "./komponen/panelTabelData.jsx": { default: komponenKosong },
    "./komponen/dialogDatabase.jsx": { default: (props) => React.createElement("div", { "data-uji": "dialog", ...props }) },
  });
  let renderer;
  const analisis = [];
  t.after(() => { if (renderer) act(() => renderer.unmount()); });
  await act(async () => { renderer = TestRenderer.create(React.createElement(Database, { aktif: true, onTutup() {}, onAnalisa(data) { analisis.push(data); return false; }, onBukaAkun() {} })); await flush(); await flush(); });
  const dialog = () => renderer.root.findByProps({ "data-uji": "dialog" }).props;
  const analisa = (id) => renderer.root.findByProps({ "data-uji": "ringkasan" }).props.tanganiAnalisa({ id });
  await act(async () => { await analisa("tidak-ada"); await flush(); });
  assert.equal(renderer.root.findByProps({ role: "alert" }).findByType("span").children[0], "analisa.basisData.pgnTidakAda");
  const getAsli = IDBObjectStore.prototype.get;
  IDBObjectStore.prototype.get = function (key) {
    if (this.name === "partai" && key === "ekspor-sintetis") throw new DOMException("synthetic failure", "UnknownError");
    return getAsli.call(this, key);
  };
  t.after(() => { IDBObjectStore.prototype.get = getAsli; });
  await act(async () => { await analisa("ekspor-sintetis"); await flush(); });
  assert.equal(renderer.root.findByProps({ role: "alert" }).findByType("span").children[0], "analisa.basisData.pgnBacaGagal");
  assert.deepEqual(analisis, []);
  IDBObjectStore.prototype.get = getAsli;
  await act(async () => { await analisa("ekspor-sintetis"); await flush(); });
  assert.deepEqual(analisis, [{ format: "pgn", string: pgn }]);
  assert.equal(dialog().dialogEksporKosong, false);
  const injeksi = gagalCount(t);
  await act(async () => { await renderer.root.findByProps({ "data-uji": "kolom" }).props.tanganiEksporPgn(koleksiId); await flush(); });
  assert.equal(injeksi.jumlah(), 1);
  assert.equal(dialog().dialogEksporKosong, false);
  const notif = renderer.root.findByProps({ role: "alert" });
  assert.equal(notif.props.role, "alert");
  assert.equal(notif.findByType("span").children[0], "analisa.basisData.eksporPgnGagal");
  injeksi.pulihkan();
  await act(async () => { await renderer.root.findByProps({ "data-uji": "kolom" }).props.tanganiEksporPgn("chessCom:kosongeksportest"); await flush(); });
  assert.equal(dialog().dialogEksporKosong, true);
  act(() => dialog().setDialogEksporKosong(false));

  const docAsli = globalThis.document;
  const createAsli = URL.createObjectURL;
  const revokeAsli = URL.revokeObjectURL;
  let unduhan = 0;
  let isi;
  globalThis.document = { querySelector: () => null, body: { appendChild() {}, removeChild() {} }, createElement: () => ({ click() { unduhan++; } }) };
  URL.createObjectURL = (blob) => { isi = blob; return "blob:synthetic"; };
  URL.revokeObjectURL = () => {};
  t.after(() => { globalThis.document = docAsli; URL.createObjectURL = createAsli; URL.revokeObjectURL = revokeAsli; });
  await act(async () => { await renderer.root.findByProps({ "data-uji": "kolom" }).props.tanganiEksporPgn(koleksiId); await flush(); });
  assert.equal(dialog().dialogEksporKosong, false);
  assert.equal(unduhan, 1);
  assert.equal(await isi.text(), pgn);
  assert.equal(renderer.root.findByProps({ role: "status" }).findByType("span").children[0], "analisa.basisData.eksporPgnSukses");
});
