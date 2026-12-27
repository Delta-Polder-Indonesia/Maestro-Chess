import { NotifikasiUji } from "./bantuInteraksi.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { runInThisContext } from "node:vm";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import ts from "typescript";
import { indexedDB, IDBDatabase, IDBKeyRange, IDBObjectStore } from "fake-indexeddb";
import { storageMemori } from "./bantuStorage.mjs";

// Observasi terbatas pada fake IndexedDB dan data sintetis, bukan browser nyata.
globalThis.localStorage = storageMemori();
globalThis.window = { indexedDB, setTimeout, clearTimeout };
globalThis.document = { querySelector: () => null };
globalThis.IDBKeyRange = IDBKeyRange;
const basis = await import("../src/halaman/Analisa/basisData.js");
const kelompok = await import("../src/modul/berkas/kelompok.js");
const { bukaDB } = await import("../src/halaman/Analisa/database/migrasi.js");
const pgn = '[Event "Synthetic"]\n[White "Alice"]\n[Black "Bob"]\n\n1. e4 e5 *';
const game = (id) => ({ id, pgn, whiteName: "Alice", blackName: "Bob", timestamp: 1 });
const flush = () => new Promise((resolve) => setImmediate(resolve));
const batas = (promise) => Promise.race([promise.then((v) => ({ status: "selesai", nilai: v })), new Promise((resolve) => setTimeout(() => resolve({ status: "tertunda" }), 100))]);

async function bacaLangsung(db, store, id) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction([store], "readonly");
    const req = tx.objectStore(store).get(id);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function batalkanSetelahPutKoleksi(t) {
  const txAsli = IDBDatabase.prototype.transaction;
  const putAsli = IDBObjectStore.prototype.put;
  const peristiwa = [];
  let abortSelesai;
  const abort = new Promise((resolve) => { abortSelesai = resolve; });
  IDBDatabase.prototype.transaction = function (stores, mode, ...args) {
    const tx = txAsli.call(this, stores, mode, ...args);
    if (mode === "readwrite" && stores.includes("partai") && stores.includes("koleksi")) {
      tx.addEventListener("error", () => peristiwa.push("error"));
      // Listener independen membuktikan event abort terjadi; bukan perubahan implementasi.
      tx.addEventListener("abort", () => { peristiwa.push("abort"); peristiwa.push(tx.onabort === null ? "tanpa-handler" : "ada-handler"); abortSelesai(); });
      tx.addEventListener("complete", () => peristiwa.push("complete"));
    }
    return tx;
  };
  IDBObjectStore.prototype.put = function (...args) {
    const req = putAsli.apply(this, args);
    if (this.name === "koleksi" && this.transaction.mode === "readwrite") {
      req.addEventListener("success", () => this.transaction.abort(), { once: true });
    }
    return req;
  };
  t.after(() => { IDBDatabase.prototype.transaction = txAsli; IDBObjectStore.prototype.put = putAsli; });
  return { peristiwa, abort };
}

test("abort after delete requests resolves false after rollback without revision", async (t) => {
  const id = "abort-unit-synthetic";
  assert.equal((await basis.simpanBanyakPartai([game(id)], { platform: "chessCom", username: "AbortUnit" })).tersimpan, 1);
  const db = await bukaDB();
  const sebelum = await bacaLangsung(db, "koleksi", "chessCom:abortunit");
  const revisi = basis.bacaRevisiBasis();
  const { peristiwa, abort } = batalkanSetelahPutKoleksi(t);
  const hapus = basis.hapusPartai(id, { terkunci: true });
  await abort;
  assert.deepEqual(peristiwa, ["abort", "ada-handler"]);
  assert.deepEqual(await batas(hapus), { status: "selesai", nilai: false });
  assert.equal((await bacaLangsung(db, "partai", id)).id, id);
  assert.deepEqual(await bacaLangsung(db, "koleksi", "chessCom:abortunit"), sebelum);
  assert.equal(basis.bacaRevisiBasis(), revisi);
});

test("successful deletion resolves after commit, updates collection and emits one revision", async (t) => {
  const id = "commit-unit-synthetic";
  assert.equal((await basis.simpanBanyakPartai([game(id)], { platform: "chessCom", username: "CommitUnit" })).tersimpan, 1);
  const db = await bukaDB();
  const revisi = basis.bacaRevisiBasis();
  const peristiwa = [];
  const asli = IDBDatabase.prototype.transaction;
  IDBDatabase.prototype.transaction = function (stores, mode, ...args) {
    const tx = asli.call(this, stores, mode, ...args);
    if (mode === "readwrite" && stores.includes("partai") && stores.includes("koleksi")) {
      tx.addEventListener("complete", () => peristiwa.push("commit"));
    }
    return tx;
  };
  const berhenti = basis.langgananRevisi(() => peristiwa.push("revisi"));
  t.after(() => { IDBDatabase.prototype.transaction = asli; berhenti(); });
  assert.equal(await basis.hapusPartai(id), true);
  peristiwa.push("selesai");
  assert.deepEqual(peristiwa, ["commit", "revisi", "selesai"]);
  assert.equal(await bacaLangsung(db, "partai", id), undefined);
  assert.equal((await bacaLangsung(db, "koleksi", "chessCom:commitunit")).jumlahPartai, 0);
  assert.equal(basis.bacaRevisiBasis(), revisi + 1);
});

test("a transaction setup error resolves false, without deleting a record", async (t) => {
  const id = "error-unit-synthetic";
  assert.equal((await basis.simpanBanyakPartai([game(id)], { platform: "chessCom", username: "ErrorUnit" })).tersimpan, 1);
  const db = await bukaDB();
  const asli = IDBDatabase.prototype.transaction;
  IDBDatabase.prototype.transaction = function (stores, mode, ...args) {
    if (mode === "readwrite" && stores.includes("partai") && stores.includes("koleksi")) throw new DOMException("simulated", "UnknownError");
    return asli.call(this, stores, mode, ...args);
  };
  t.after(() => { IDBDatabase.prototype.transaction = asli; });
  assert.equal(await basis.hapusPartai(id, { terkunci: true }), false);
  assert.equal((await bacaLangsung(db, "partai", id)).id, id);
});

test("a synchronous get setup error aborts the opened transaction before resolving", async (t) => {
  const id = "get-throw-synthetic";
  assert.equal((await basis.simpanBanyakPartai([game(id)], { platform: "chessCom", username: "GetThrow" })).tersimpan, 1);
  const db = await bukaDB();
  const revisi = basis.bacaRevisiBasis();
  const asli = IDBObjectStore.prototype.get;
  const peristiwa = [];
  IDBObjectStore.prototype.get = function (...args) {
    if (this.name === "partai" && this.transaction.mode === "readwrite") {
      this.transaction.addEventListener("abort", () => peristiwa.push("abort"));
      throw new DOMException("simulated", "UnknownError");
    }
    return asli.apply(this, args);
  };
  t.after(() => { IDBObjectStore.prototype.get = asli; });
  assert.equal(await basis.hapusPartai(id), false);
  peristiwa.push("selesai");
  assert.deepEqual(peristiwa, ["abort", "selesai"]);
  assert.equal((await bacaLangsung(db, "partai", id)).id, id);
  assert.equal((await bacaLangsung(db, "koleksi", "chessCom:getthrow")).jumlahPartai, 1);
  assert.equal(basis.bacaRevisiBasis(), revisi);
});

test("abort with a pending get request triggers request error and resolves false in fake IndexedDB", async (t) => {
  const id = "abort-get-synthetic";
  assert.equal((await basis.simpanBanyakPartai([game(id)], { platform: "chessCom", username: "AbortGet" })).tersimpan, 1);
  const db = await bukaDB();
  const revisi = basis.bacaRevisiBasis();
  const asli = IDBObjectStore.prototype.get;
  const peristiwa = [];
  let abortSelesai;
  const abort = new Promise((resolve) => { abortSelesai = resolve; });
  IDBObjectStore.prototype.get = function (...args) {
    const req = asli.apply(this, args);
    if (this.name === "partai" && this.transaction.mode === "readwrite") {
      req.addEventListener("error", () => peristiwa.push("request-error"));
      this.transaction.addEventListener("abort", () => { peristiwa.push("abort"); abortSelesai(); });
      queueMicrotask(() => this.transaction.abort());
    }
    return req;
  };
  t.after(() => { IDBObjectStore.prototype.get = asli; });
  const hasil = basis.hapusPartai(id, { terkunci: true }).then((nilai) => { peristiwa.push("selesai"); return nilai; });
  await abort;
  assert.equal(await hasil, false);
  assert.deepEqual(peristiwa, ["request-error", "abort", "selesai"]);
  assert.equal((await bacaLangsung(db, "partai", id)).id, id);
  assert.equal((await bacaLangsung(db, "koleksi", "chessCom:abortget")).jumlahPartai, 1);
  assert.equal(basis.bacaRevisiBasis(), revisi);
});

const require = createRequire(import.meta.url);
const { act } = TestRenderer;
const kosong = () => null;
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

test("database reports failure and retains the game after an aborted deletion", async (t) => {
  const id = "abort-ui-synthetic";
  assert.equal((await basis.simpanBanyakPartai([game(id)], { platform: "chessCom", username: "AbortUi" })).tersimpan, 1);
  const db = await bukaDB();
  const partai = await bacaLangsung(db, "partai", id);
  const koleksi = await bacaLangsung(db, "koleksi", "chessCom:abortui");
  const revisi = basis.bacaRevisiBasis();
  let bacaan = 0;
  let hapusPromise;
  const Database = kompilasiDatabase({
    "../../components/ui/index.js": { PanelLayar: ({ children, headerKanan }) => React.createElement("div", null, headerKanan, children) },
    "../svg/database.jsx": { default: kosong },
    "../../components/svg/index.js": { Back: kosong, IkonJelajahi: kosong },
    "../../components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children },
    "../../components/ui/Notifikasi.jsx": { default: NotifikasiUji },
    "../../lib/i18n.jsx": { useI18n: () => ({ t: (k) => k, bahasa: "id" }) },
    "../../modul/koleksi/database.js": {
      bacaRevisiBasis: basis.bacaRevisiBasis, langgananRevisi: () => () => {},
      ambilSemuaKoleksi: async () => [koleksi], hitungStatistikBasisData: async () => ({ totalPartai: 1 }),
      hitungStatistikKoleksiRingan: async () => ({ jumlah: 1 }),
      ambilDaftarPartai: async () => { bacaan++; return { partai: [partai], total: 1 }; },
      pastikanKoleksi: async () => koleksi,
      hapusPartai: (gameId) => { hapusPromise = basis.hapusPartai(gameId); return hapusPromise; },
    },
    "../../modul/koleksi/index.js": { cobaBacaDaftarAkun: () => ({ berhasil: true, daftar: [] }) },
    "./komponen/formatDatabase.js": { BARIS_PER_HALAMAN: 20 },
    "./komponen/ToolbarJelajahi.jsx": { default: kosong },
    "./komponen/toolbarTabel.jsx": { default: kosong },
    "./komponen/kolomKoleksi.jsx": { default: (props) => React.createElement("div", { "data-uji": "kolom", ...props }) },
    "./komponen/panelRingkasanDatabase.jsx": { default: kosong },
    "./komponen/panelTabelData.jsx": { default: (props) => React.createElement("div", { "data-uji": "tabel", ...props }) },
    "./komponen/dialogDatabase.jsx": { default: (props) => React.createElement("div", { "data-uji": "dialog", ...props }) },
  });
  let renderer;
  t.after(() => { if (renderer) act(() => renderer.unmount()); });
  await act(async () => { renderer = TestRenderer.create(React.createElement(Database, { aktif: true, onTutup() {}, onAnalisa() {}, onBukaAkun() {} })); await flush(); await flush(); });
  await act(async () => { renderer.root.findByProps({ "data-uji": "kolom" }).props.setMode("tabel"); await flush(); });
  const tabel = () => renderer.root.findByProps({ "data-uji": "tabel" }).props;
  const dialog = () => renderer.root.findByProps({ "data-uji": "dialog" }).props;
  assert.equal(tabel().daftarPartai[0].id, id);
  act(() => tabel().bukaDialogHapusPartai(null, partai));
  assert.equal(dialog().dialogHapusPartai, true);
  const { peristiwa, abort } = batalkanSetelahPutKoleksi(t);
  let handler;
  await act(async () => { handler = dialog().tanganiHapusPartai(); await abort; await handler; await flush(); });
  assert.deepEqual(peristiwa, ["abort", "ada-handler"]);
  assert.deepEqual(await batas(hapusPromise), { status: "selesai", nilai: false });
  assert.deepEqual(await batas(handler), { status: "selesai", nilai: undefined });
  // Operasi berikutnya dapat masuk setelah transaksi abort selesai.
  const { denganKunciAkun } = await import("../src/halaman/Analisa/akun/koordinasiAkun.js");
  const operasiBerikut = denganKunciAkun(() => "masuk");
  assert.deepEqual(await batas(operasiBerikut), { status: "selesai", nilai: "masuk" });
  assert.equal(dialog().dialogHapusPartai, false);
  assert.equal(renderer.root.findByProps({ role: "alert" }).findByType("span").children[0], "analisa.basisData.hapusPartaiGagal");
  assert.ok(bacaan >= 1);
  assert.equal(tabel().daftarPartai[0].id, id);
  assert.equal((await bacaLangsung(db, "partai", id)).id, id);
  assert.deepEqual(await bacaLangsung(db, "koleksi", "chessCom:abortui"), koleksi);
  assert.equal(basis.bacaRevisiBasis(), revisi);
});
