import { NotifikasiUji } from "./bantuInteraksi.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { runInThisContext } from "node:vm";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import ts from "typescript";
import { indexedDB, IDBDatabase, IDBKeyRange } from "fake-indexeddb";
import { storageMemori } from "./bantuStorage.mjs";
import { tangkapGalatDiuji } from "./bantuGalat.mjs";

const require = createRequire(import.meta.url);
const { act } = TestRenderer;
const flush = () => new Promise((resolve) => setImmediate(resolve));
const storage = storageMemori();
globalThis.localStorage = storage;
globalThis.window = { indexedDB, addEventListener() {}, removeEventListener() {} };
globalThis.IDBKeyRange = IDBKeyRange;
Object.defineProperty(globalThis, "navigator", { configurable: true, value: { locks: { request: async (_name, _options, fn) => fn() } } });
const basis = await import("../src/halaman/Analisa/basisData.js");
const daftarAkun = await import("../src/halaman/Analisa/akun/daftarAkun.js");
const koordinasi = await import("../src/halaman/Analisa/akun/koordinasiAkun.js");
const migrasi = await import("../src/halaman/Analisa/database/migrasi.js");
const AnalyzeContext = React.createContext(null);
const wrapper = ({ children }) => React.createElement(React.Fragment, null, children);
const kosong = () => null;
const dependencies = {
  "../../components/ui/Notifikasi.jsx": { default: NotifikasiUji },
  "../../lib/i18n.jsx": { useI18n: () => ({ t: (key) => key }) },
  "../../components/ui/index.js": { PanelLayar: wrapper },
  "./komponen/DaftarAkun.jsx": { default: (props) => React.createElement("div", { "data-uji": "daftar", ...props }) },
  "./komponen/PanelTarikPartai.jsx": { default: kosong },
  "../../modul/koleksi/index.js": daftarAkun,
  "../../modul/koleksi/pemulihan.js": migrasi,
  "../../modul/koleksi/database.js": basis,
  "../../modul/sesi/analisa.js": { AnalyzeContext },
  "../../modul/sesi/galat.js": { ErrorsContext: React.createContext({ errors: [[], () => {}] }), pushPageWarning() {} },
  "../../modul/analisis/cacheRiwayat.js": { bersihkanCacheAntiCheat: () => true },
  "../../modul/koleksi/koordinasi.js": koordinasi,
};
const file = new URL("../src/halaman/Akun/Akun.jsx", import.meta.url);
const compiled = ts.transpileModule(readFileSync(file, "utf8"), { fileName: file.pathname, compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const modul = { exports: {} };
runInThisContext(`(function(require, module, exports) {\n${compiled}\n})`)((id) => {
  if (["react", "react/jsx-runtime"].includes(id)) return require(id);
  if (id === "../../components/koleksi/index.js") return { StatusPemulihan: () => null };
    if (id in dependencies) return dependencies[id];
  throw new Error(`Unexpected dependency: ${id}`);
}, modul, modul.exports);
const Akun = modul.exports.default;

// Kegagalan penyimpanan di sini disimulasikan sengaja. Tangkap pesan yang
// memang diharapkan agar keluaran tes bersih, sementara galat lain tetap tampil.
const PESAN_STORAGE_GAGAL = [
  "Gagal membaca pengaturan Analisa:",
  "Gagal menyimpan pengaturan Analisa:",
];

test("A-02: partial deletion retains the last known list and permits retry after recovery", async (t) => {
  tangkapGalatDiuji(t, PESAN_STORAGE_GAGAL);
  const akunAwal = { platform: "chessCom", username: "Alice" };
  storage.setItem("maestro-analisa-daftar-akun", JSON.stringify([akunAwal]));
  const pgn = '[Event "Synthetic"]\n[White "Alice"]\n[Black "Bob"]\n\n1. e4 e5 *';
  assert.equal((await basis.simpanBanyakPartai([{ id: "a02-sintetis", pgn, timestamp: 1 }], akunAwal)).tersimpan, 1);
  let pilihan;
  const callback = [];
  function Harness({ aktif }) {
    pilihan = React.useState(akunAwal);
    return React.createElement(AnalyzeContext.Provider, { value: { akun: pilihan } }, React.createElement(Akun, { aktif, onAkunDihapus: (...args) => callback.push(args) }));
  }
  let renderer;
  await act(async () => { renderer = TestRenderer.create(React.createElement(Harness, { aktif: true })); await flush(); });
  const panel = () => renderer.root.findByProps({ "data-uji": "daftar" }).props;
  assert.deepEqual(panel().daftar, [akunAwal]);
  const revisiAwal = basis.bacaRevisiBasis();
  const transaksiAsli = IDBDatabase.prototype.transaction;
  IDBDatabase.prototype.transaction = function (stores, mode, ...args) {
    const tx = transaksiAsli.call(this, stores, mode, ...args);
    if (mode === "readwrite" && Array.isArray(stores) && stores.includes("partai") && stores.includes("koleksi")) {
      tx.addEventListener("complete", () => { storage.gagalBaca = true; });
    }
    return tx;
  };
  t.after(() => { IDBDatabase.prototype.transaction = transaksiAsli; storage.gagalBaca = false; renderer?.unmount(); });
  await act(async () => { await panel().onHapus("chessCom", "Alice"); await flush(); });
  assert.equal(renderer.root.findByProps({ "data-uji": "hapus-akun-gagal" }).props.role, "alert");
  assert.deepEqual(panel().daftar, [akunAwal]);
  assert.equal(renderer.root.findByProps({ "data-uji": "daftar-akun-gagal" }).props.role, "alert");
  assert.deepEqual(pilihan[0], akunAwal);
  assert.deepEqual(callback, []);
  assert.equal(basis.bacaRevisiBasis(), revisiAwal + 1);
  await act(async () => { await panel().onTambah("chessCom", "Bob"); await panel().onPilih("chessCom", "Bob"); await flush(); });
  await act(async () => { renderer.root.findByProps({ "data-uji": "daftar-akun-gagal" }).findByType("button").props.onClick(); await flush(); });
  assert.equal(renderer.root.findByProps({ "data-uji": "daftar-akun-gagal" }).props.role, "alert");
  assert.deepEqual(pilihan[0], akunAwal);
  assert.equal(daftarAkun.tambahKeDaftar({ platform: "chessCom", username: "Bob" }), null);
  assert.deepEqual(JSON.parse(storage.values.get("maestro-analisa-daftar-akun")), [akunAwal]);
  IDBDatabase.prototype.transaction = transaksiAsli;
  storage.gagalBaca = false;
  assert.equal(await basis.ambilPartai("a02-sintetis"), null);
  await act(async () => { renderer.root.findByProps({ "data-uji": "daftar-akun-gagal" }).findByType("button").props.onClick(); await flush(); });
  assert.equal(renderer.root.findAllByProps({ "data-uji": "daftar-akun-gagal" }).length, 0);
  assert.deepEqual(panel().daftar, [akunAwal]);
  assert.deepEqual(pilihan[0], akunAwal);
});

test("A-02: empty, corrupt and inaccessible lists are distinguished without overwriting", (t) => {
  tangkapGalatDiuji(t, PESAN_STORAGE_GAGAL);
  const key = "maestro-analisa-daftar-akun";
  t.after(() => { storage.gagalBaca = false; storage.removeItem(key); });
  storage.removeItem(key);
  assert.deepEqual(daftarAkun.cobaBacaDaftarAkun(), { berhasil: true, daftar: [] });
  for (const rusak of ["", "not-json", "{}", "null"]) {
    storage.setItem(key, rusak);
    assert.deepEqual(daftarAkun.cobaBacaDaftarAkun(), { berhasil: false, daftar: null });
    assert.equal(daftarAkun.tambahKeDaftar({ platform: "chessCom", username: "Bob" }), null);
    assert.equal(daftarAkun.hapusDariDaftar("chessCom", "Alice").tersimpan, false);
    assert.equal(storage.getItem(key), rusak);
  }
  storage.setItem(key, JSON.stringify([{ platform: "chessCom", username: "Alice" }]));
  storage.gagalBaca = true;
  assert.deepEqual(daftarAkun.cobaBacaDaftarAkun(), { berhasil: false, daftar: null });
  assert.equal(daftarAkun.tambahKeDaftar({ platform: "chessCom", username: "Bob" }), null);
  assert.equal(JSON.parse(storage.values.get(key))[0].username, "Alice");
});

test("A-02: initial read failure does not render a misleading empty list", async (t) => {
  tangkapGalatDiuji(t, PESAN_STORAGE_GAGAL);
  storage.gagalBaca = true;
  let renderer;
  t.after(() => { storage.gagalBaca = false; renderer?.unmount(); });
  const akun = [{ platform: "", username: "" }, () => {}];
  await act(async () => { renderer = TestRenderer.create(React.createElement(AnalyzeContext.Provider, { value: { akun } }, React.createElement(Akun))); await flush(); });
  assert.equal(renderer.root.findAllByProps({ "data-uji": "daftar" }).length, 0);
  const alert = renderer.root.findByProps({ "data-uji": "daftar-akun-gagal" });
  assert.equal(alert.props.role, "alert");
  storage.gagalBaca = false;
  await act(async () => { alert.findByType("button").props.onClick(); await flush(); });
  assert.deepEqual(renderer.root.findByProps({ "data-uji": "daftar" }).props.daftar, []);
  assert.equal(renderer.root.findAllByProps({ "data-uji": "daftar-akun-gagal" }).length, 0);
});

test("account write failure retains selection and creates no new collection before a successful retry", async (t) => {
  tangkapGalatDiuji(t, PESAN_STORAGE_GAGAL);
  const key = "maestro-analisa-daftar-akun";
  const lama = { platform: "chessCom", username: "OldWriteSynthetic" };
  const baru = { platform: "chessCom", username: "NewWriteSynthetic" };
  storage.setItem(key, JSON.stringify([lama]));
  let pilihan;
  function Harness() {
    pilihan = React.useState(lama);
    return React.createElement(AnalyzeContext.Provider, { value: { akun: pilihan } }, React.createElement(Akun));
  }
  let renderer;
  t.after(() => { storage.gagalTulis = false; if (renderer) act(() => renderer.unmount()); });
  await act(async () => { renderer = TestRenderer.create(React.createElement(Harness)); await flush(); await flush(); });
  const panel = () => renderer.root.findByProps({ "data-uji": "daftar" }).props;
  const asli = storage.setItem;
  storage.setItem = function (k, value) {
    if (k === key) throw new DOMException("simulated quota", "QuotaExceededError");
    return asli.call(this, k, value);
  };
  t.after(() => { storage.setItem = asli; });
  await act(async () => { await panel().onTambah(baru.platform, baru.username); await flush(); });
  assert.deepEqual(pilihan[0], lama);
  assert.deepEqual(panel().daftar, [lama]);
  assert.deepEqual(JSON.parse(storage.getItem(key)), [lama]);
  assert.equal(renderer.root.findByProps({ "data-uji": "daftar-akun-tulis-gagal" }).props.role, "alert");
  assert.equal((await basis.ambilSemuaKoleksi()).some((k) => k.id === "chessCom:newwritesynthetic"), false);
  storage.setItem = asli;
  await act(async () => { renderer.root.findByProps({ "data-uji": "daftar-akun-tulis-gagal" }).findByType("button").props.onClick(); await flush(); await flush(); });
  assert.deepEqual(JSON.parse(storage.getItem(key)), [lama, baru]);
  assert.deepEqual(pilihan[0], baru);
  assert.equal(renderer.root.findAllByProps({ "data-uji": "daftar-akun-tulis-gagal" }).length, 0);
});
