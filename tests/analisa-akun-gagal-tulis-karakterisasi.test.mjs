import { NotifikasiUji } from "./bantuInteraksi.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { runInThisContext } from "node:vm";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import ts from "typescript";
import { storageMemori } from "./bantuStorage.mjs";
import * as daftarAkun from "../src/halaman/Analisa/akun/daftarAkun.js";
import * as koordinasi from "../src/halaman/Analisa/akun/koordinasiAkun.js";
import * as preferensi from "../src/modul/sesi/preferensi.js";

const require = createRequire(import.meta.url);
const { act } = TestRenderer;
const flush = () => new Promise((resolve) => setImmediate(resolve));
const key = "maestro-analisa-daftar-akun";
const alice = { platform: "chessCom", username: "AliceSynthetic" };
const bob = { platform: "chessCom", username: "BobSynthetic" };

function lingkungan(t) {
  const sebelumnya = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const storage = storageMemori([[key, JSON.stringify([alice])]]);
  const tulisAsli = storage.setItem;
  let gagal = false;
  let jumlahGagal = 0;
  storage.setItem = function (k, nilai) {
    if (gagal && k === key) {
      jumlahGagal++;
      throw new DOMException("simulated quota", "QuotaExceededError");
    }
    tulisAsli.call(this, k, nilai);
  };
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: storage });
  const consoleAsli = console.error;
  console.error = () => {};
  t.after(() => {
    console.error = consoleAsli;
    if (sebelumnya) Object.defineProperty(globalThis, "localStorage", sebelumnya);
    else delete globalThis.localStorage;
  });
  return { storage, setGagal: (nilai) => { gagal = nilai; }, jumlahGagal: () => jumlahGagal };
}

function kompilasi(path, dependencies) {
  const file = new URL(path, import.meta.url);
  const compiled = ts.transpileModule(readFileSync(file, "utf8"), {
    fileName: file.pathname,
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const modul = { exports: {} };
  runInThisContext(`(function(require, module, exports) {\n${compiled}\n})`)((id) => {
    if (["react", "react/jsx-runtime"].includes(id)) return require(id);
    if (id === "../../components/koleksi/index.js") return { StatusPemulihan: () => null };
    if (id in dependencies) return dependencies[id];
    throw new Error(`Unexpected dependency: ${id}`);
  }, modul, modul.exports);
  return modul.exports.default;
}

const kosong = () => null;
const wrapper = ({ children }) => React.createElement(React.Fragment, null, children);
const i18n = { useI18n: () => ({ t: (k) => k }) };

test("checked account-list addition distinguishes failed writes while retaining legacy compatibility", (t) => {
  const { storage, setGagal, jumlahGagal } = lingkungan(t);
  const sebelum = storage.getItem(key);
  assert.deepEqual(daftarAkun.cobaBacaDaftarAkun(), { berhasil: true, daftar: [alice] });
  setGagal(true);
  assert.deepEqual(daftarAkun.cobaTambahKeDaftar(bob), { status: "gagalTulis", daftar: [alice] });
  assert.deepEqual(daftarAkun.tambahKeDaftar(bob), [alice, bob]); // legacy API remains unchanged
  assert.equal(jumlahGagal(), 2);
  assert.equal(storage.getItem(key), sebelum);
  assert.deepEqual(daftarAkun.cobaBacaDaftarAkun(), { berhasil: true, daftar: [alice] });
  setGagal(false);
  assert.deepEqual(daftarAkun.cobaTambahKeDaftar(bob), { status: "berhasil", daftar: [alice, bob] });
  assert.deepEqual(JSON.parse(storage.getItem(key)), [alice, bob]);
  setGagal(true);
  assert.deepEqual(daftarAkun.cobaTambahKeDaftar(bob), { status: "berhasil", daftar: [alice, bob] });
  storage.gagalBaca = true;
  assert.deepEqual(daftarAkun.cobaTambahKeDaftar(bob), { status: "gagalBaca", daftar: null });
});

test("account screen retains selection and list on failed write, and retry persists the account", async (t) => {
  const { storage, setGagal, jumlahGagal } = lingkungan(t);
  const Formulir = kompilasi("../src/halaman/Akun/komponen/FormulirAkun.jsx", {
    "../../../components/ui/index.js": { Gambar: kosong },
    "../../../components/svg/index.js": { ChessComLogo: kosong, LichessLogo: kosong },
    "../../../components/ui/Notifikasi.jsx": { default: NotifikasiUji },
    "../../../lib/i18n.jsx": i18n,
    "../../../lib/asets.js": { berkasPublik: (p) => p },
    "../../../modul/sesi/preferensi.js": preferensi,
  });
  const Daftar = kompilasi("../src/halaman/Akun/komponen/DaftarAkun.jsx", {
    "../../../components/ui/Notifikasi.jsx": { default: NotifikasiUji },
    "../../../lib/i18n.jsx": i18n,
    "./KartuAkun.jsx": { default: (props) => React.createElement("div", { "data-uji": "kartu-tiruan", ...props }, props.username) },
    "./FormulirAkun.jsx": { default: Formulir },
    "../../../components/svg/index.js": { Profile: kosong },
  });
  const AnalyzeContext = React.createContext(null);
  const peringatan = [];
  const koleksi = [];
  const Akun = kompilasi("../src/halaman/Akun/Akun.jsx", {
    "../../components/ui/Notifikasi.jsx": { default: NotifikasiUji },
    "../../lib/i18n.jsx": i18n,
    "../../components/ui/index.js": { PanelLayar: wrapper },
    "./komponen/DaftarAkun.jsx": { default: Daftar },
    "./komponen/PanelTarikPartai.jsx": { default: (props) => React.createElement("div", { "data-uji": "tarik-tiruan", ...props }) },
    "../../modul/koleksi/index.js": daftarAkun,
    "../../modul/koleksi/pemulihan.js": { bukaDBMutasi: async () => ({ siap: true }) },
    "../../modul/koleksi/database.js": {
      bacaRevisiBasis: () => 0, langgananRevisi: () => () => {},
      pastikanKoleksi: async (akun) => { koleksi.push(akun); return akun; },
    },
    "../../modul/sesi/analisa.js": { AnalyzeContext },
    "../../modul/sesi/galat.js": { ErrorsContext: React.createContext({ errors: [[], () => {}] }), pushPageWarning: (...args) => peringatan.push(args) },
    "../../modul/analisis/cacheRiwayat.js": { bersihkanCacheAntiCheat: () => true },
    "../../modul/koleksi/koordinasi.js": koordinasi,
  });
  let pilihan;
  function Harness({ aktif }) {
    pilihan = React.useState(alice);
    return React.createElement(AnalyzeContext.Provider, { value: { akun: pilihan } }, React.createElement(Akun, { aktif }));
  }
  let renderer;
  t.after(() => { if (renderer) act(() => renderer.unmount()); });
  await act(async () => { renderer = TestRenderer.create(React.createElement(Harness, { aktif: true })); await flush(); });
  const cards = () => renderer.root.findAllByProps({ "data-uji": "kartu-tiruan" });
  assert.deepEqual(cards().map((node) => node.props.username), [alice.username]);
  setGagal(true);
  act(() => renderer.root.findByProps({ "data-uji": "tambah-akun" }).props.onClick());
  act(() => renderer.root.findByProps({ "data-uji": "nama-akun" }).props.onChange({ currentTarget: { value: bob.username } }));
  await act(async () => { renderer.root.findByProps({ "data-uji": "tambah-akun" }).props.onClick(); await flush(); await flush(); });
  assert.ok(jumlahGagal() >= 1);
  assert.deepEqual(JSON.parse(storage.getItem(key)), [alice]);
  assert.deepEqual(pilihan[0], alice);
  assert.deepEqual(cards().map((node) => node.props.username), [alice.username]);
  assert.equal(cards()[0].props.aktif, true);
  assert.deepEqual(renderer.root.findByProps({ "data-uji": "tarik-tiruan" }).props.akun, alice);
  assert.equal(renderer.root.findByProps({ "data-uji": "daftar-akun-tulis-gagal" }).props.role, "alert");
  assert.equal(renderer.root.findAllByProps({ "data-uji": "daftar-akun-gagal" }).length, 0);
  assert.deepEqual(peringatan, []);
  assert.equal(koleksi.some((akun) => akun.username === bob.username), false);
  assert.equal(storage.getItem("maestro-analisa-chesscom"), null);
  assert.equal(storage.getItem("maestro-analisa-riwayat-chesscom"), null);
  await act(async () => { renderer.root.findByProps({ "data-uji": "daftar-akun-tulis-gagal" }).findByType("button").props.onClick(); await flush(); });
  assert.deepEqual(pilihan[0], alice);
  assert.deepEqual(JSON.parse(storage.getItem(key)), [alice]);
  assert.equal(renderer.root.findAllByProps({ "data-uji": "daftar-akun-tulis-gagal" }).length, 1);
  storage.gagalBaca = true;
  await act(async () => { renderer.root.findByProps({ "data-uji": "daftar-akun-tulis-gagal" }).findByType("button").props.onClick(); await flush(); });
  assert.equal(renderer.root.findByProps({ "data-uji": "daftar-akun-gagal" }).props.role, "alert");
  assert.deepEqual(pilihan[0], alice);
  storage.gagalBaca = false;
  setGagal(false);
  await act(async () => { renderer.root.findByProps({ "data-uji": "daftar-akun-tulis-gagal" }).findByType("button").props.onClick(); await flush(); await flush(); });
  assert.deepEqual(JSON.parse(storage.getItem(key)), [alice, bob]);
  assert.deepEqual(pilihan[0], bob);
  assert.deepEqual(cards().map((node) => node.props.username), [alice.username, bob.username]);
  assert.equal(renderer.root.findAllByProps({ "data-uji": "daftar-akun-tulis-gagal" }).length, 0);
  assert.equal(renderer.root.findAllByProps({ "data-uji": "daftar-akun-gagal" }).length, 0);
  assert.ok(koleksi.some((akun) => akun.username === bob.username));

  const carol = { platform: "lichessOrg", username: "CarolSynthetic" };
  setGagal(true);
  await act(async () => { pilihan[1](carol); await flush(); });
  assert.deepEqual(pilihan[0], carol); // pilihan dari luar layar tidak diubah
  assert.deepEqual(cards().map((node) => node.props.username), [alice.username, bob.username]);
  assert.deepEqual(JSON.parse(storage.getItem(key)), [alice, bob]);
  assert.equal(renderer.root.findAllByProps({ "data-uji": "daftar-akun-tulis-gagal" }).length, 1);
  assert.equal(koleksi.some((akun) => akun.username === carol.username), false);
  setGagal(false);
  await act(async () => { renderer.root.findByProps({ "data-uji": "daftar-akun-tulis-gagal" }).findByType("button").props.onClick(); await flush(); });
  assert.deepEqual(JSON.parse(storage.getItem(key)), [alice, bob, carol]);
  assert.deepEqual(pilihan[0], carol);
  assert.equal(renderer.root.findAllByProps({ "data-uji": "daftar-akun-tulis-gagal" }).length, 0);
});
