import { buatDialogKonfirmasi } from "./bantuInteraksi.mjs";
import { NotifikasiUji } from "./bantuInteraksi.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { runInThisContext } from "node:vm";
import React from "react";
import TestRenderer from "react-test-renderer";
import ts from "typescript";
import * as koordinasiAkun from "../src/halaman/Analisa/akun/koordinasiAkun.js";
import { PanelAktifContext } from "../src/halaman/Analisa/konteks/panelAktif.js";
const kelompok = await import("../src/modul/berkas/kelompok.js");
import { useDropdown } from "../src/halaman/Analisa/komponen/nav/useDropdown.js";

const require = createRequire(import.meta.url);
const { act } = TestRenderer;
const flush = () => new Promise((resolve) => setImmediate(resolve));
const wrapper = ({ children }) => React.createElement(React.Fragment, null, children);
const kosong = () => null;
const t = (key) => key;

function kompilasi(path, dependencies, namaExport = "default") {
  const filename = new URL(path, import.meta.url);
  const compiled = ts.transpileModule(readFileSync(filename, "utf8"), {
    fileName: filename.pathname,
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const result = { exports: {} };
  runInThisContext(`(function (require, module, exports) {\n${compiled}\n})`)((id) => {
    if (["react", "react/jsx-runtime", "lucide-react"].includes(id)) return require(id);
    if (id === "../../components/koleksi/index.js") return { StatusPemulihan: () => null };
    if (id === "../../lib/clipboard.js") return { salinTeks: async () => false };
    if (id === "../../modul/berkas/kelompok.js") return kelompok;
    if (id in dependencies) return dependencies[id];
    throw new Error(`Unexpected panel dependency: ${id}`);
  }, result, result.exports);
  return result.exports[namaExport];
}

function lingkungan(tes) {
  const lamaDocument = globalThis.document;
  const lamaWindow = globalThis.window;
  globalThis.document = { querySelector: () => null };
  globalThis.window = { setTimeout, clearTimeout };
  tes.after(() => {
    if (lamaDocument === undefined) delete globalThis.document; else globalThis.document = lamaDocument;
    if (lamaWindow === undefined) delete globalThis.window; else globalThis.window = lamaWindow;
  });
}

function dialogMock() {
  const nama = ["AlertDialogAction", "AlertDialogCancel", "AlertDialogContent", "AlertDialogDescription", "AlertDialogFooter", "AlertDialogHeader", "AlertDialogTitle"];
  return {
    ...Object.fromEntries(nama.map((key) => [key, wrapper])),
    AlertDialog: ({ open, children }) => React.createElement("div", { "data-uji": "dialog-test", "data-open": Boolean(open) }, open ? children : null),
  };
}

test("dropdown Escape is handled before navigation and hidden panels remove their global listeners", (tes) => {
  const sebelumnya = globalThis.document;
  const pendengar = new Map();
  let dialogTerbuka = false;
  const kunci = (jenis, tangkap) => `${jenis}:${Boolean(tangkap)}`;
  globalThis.document = {
    addEventListener(jenis, callback, tangkap) { pendengar.set(kunci(jenis, tangkap), callback); },
    removeEventListener(jenis, callback, tangkap) {
      const id = kunci(jenis, tangkap);
      if (pendengar.get(id) === callback) pendengar.delete(id);
    },
    querySelector: () => (dialogTerbuka ? {} : null),
  };
  tes.after(() => { if (sebelumnya === undefined) delete globalThis.document; else globalThis.document = sebelumnya; });
  function Menu() {
    const state = useDropdown();
    return React.createElement("div", { "data-uji": "dropdown-test", ...state });
  }
  const isi = (aktif) => React.createElement(PanelAktifContext.Provider, { value: aktif }, React.createElement(Menu));
  let renderer;
  act(() => { renderer = TestRenderer.create(isi(true)); });
  const state = () => renderer.root.findByProps({ "data-uji": "dropdown-test" }).props;
  act(() => state().setTerbuka(true));
  assert.equal(pendengar.has("mousedown:false"), true);
  assert.equal(pendengar.has("keydown:true"), true);
  let dicegah = false;
  act(() => pendengar.get("keydown:true")({ key: "Escape", preventDefault() { dicegah = true; } }));
  assert.equal(dicegah, true);
  assert.equal(state().terbuka, false);
  assert.equal(pendengar.size, 0);
  act(() => state().setTerbuka(true));
  dialogTerbuka = true;
  dicegah = false;
  act(() => pendengar.get("keydown:true")({ key: "Escape", preventDefault() { dicegah = true; } }));
  assert.equal(dicegah, false); // an alert dialog gets Escape first
  assert.equal(state().terbuka, true);
  act(() => renderer.update(isi(false)));
  assert.equal(state().terbuka, false);
  assert.equal(pendengar.size, 0);
  act(() => renderer.update(isi(true)));
  assert.equal(state().terbuka, false);
  act(() => renderer.unmount());
});

test("a hidden account tab closes its portaled delete confirmation", async (tes) => {
  lingkungan(tes);
  const KartuAkun = kompilasi("../src/halaman/Akun/komponen/KartuAkun.jsx", {
    "../../../components/ui/Notifikasi.jsx": { default: NotifikasiUji },
    "../../../lib/i18n.jsx": { useI18n: () => ({ t, bahasa: "id" }) },
    "../../../components/ui/tooltip.jsx": { TooltipLabel: wrapper },
    "../../../components/ui/DialogKonfirmasi.jsx": buatDialogKonfirmasi(dialogMock()),
    "@/modul/profil/index.js": { useKartuPemain: () => null },
    "../../../modul/koleksi/database.js": { bacaRevisiBasis: () => 0, ambilDaftarPartai: async () => ({ partai: [], total: 0 }) },
    "../../../components/svg/index.js": { Trash: kosong, Profile: kosong },
  });
  let renderer;
  const props = { platform: "chessCom", username: "Alice", onPilih() {}, onHapus() {} };
  await act(async () => { renderer = TestRenderer.create(React.createElement(KartuAkun, { ...props, tabAktif: true })); await flush(); });
  act(() => renderer.root.findByProps({ "aria-label": "analisa.akun.hapus: Alice" }).props.onClick({ stopPropagation() {} }));
  assert.equal(renderer.root.findByProps({ "data-uji": "dialog-test" }).props["data-open"], true);
  assert.equal(renderer.root.findAll((node) => node.props.posisi === "kanan-bawah").length, 1, "hapus akun memakai panel kanan bawah");
  act(() => renderer.update(React.createElement(KartuAkun, { ...props, tabAktif: false })));
  assert.equal(renderer.root.findByProps({ "data-uji": "dialog-test" }).props["data-open"], false);
  act(() => renderer.update(React.createElement(KartuAkun, { ...props, tabAktif: true })));
  assert.equal(renderer.root.findByProps({ "data-uji": "dialog-test" }).props["data-open"], false);
  act(() => renderer.unmount());
});

test("account cards refresh game counts on revision without accepting stale reads or losing dialogs", async (tes) => {
  lingkungan(tes);
  const pembaca = [];
  let revisi = 0;
  const KartuAkun = kompilasi("../src/halaman/Akun/komponen/KartuAkun.jsx", {
    "../../../components/ui/Notifikasi.jsx": { default: NotifikasiUji },
    "../../../lib/i18n.jsx": { useI18n: () => ({ t, bahasa: "id" }) },
    "../../../components/ui/tooltip.jsx": { TooltipLabel: wrapper },
    "../../../components/ui/DialogKonfirmasi.jsx": buatDialogKonfirmasi(dialogMock()),
    "@/modul/profil/index.js": { useKartuPemain: () => null },
    "../../../modul/koleksi/database.js": {
      bacaRevisiBasis: () => revisi,
      ambilDaftarPartai: () => new Promise((resolve) => pembaca.push(resolve)),
    },
    "../../../components/svg/index.js": { Trash: kosong, Profile: kosong },
  });
  const props = { platform: "chessCom", username: "Alice", onPilih() {}, onHapus() {} };
  let renderer;
  act(() => { renderer = TestRenderer.create(React.createElement(KartuAkun, { ...props, revisi })); });
  act(() => renderer.root.findByProps({ "aria-label": "analisa.akun.hapus: Alice" }).props.onClick({ stopPropagation() {} }));
  revisi = 1;
  act(() => renderer.update(React.createElement(KartuAkun, { ...props, revisi })));
  await act(async () => { pembaca[1]({ partai: [], total: 4 }); await flush(); });
  await act(async () => { pembaca[0]({ partai: [], total: 50 }); await flush(); });
  assert.equal(renderer.root.findAllByType("span").some((node) => node.children.join("") === "4 / 4"), true);
  assert.equal(renderer.root.findByProps({ "data-uji": "dialog-test" }).props["data-open"], true);
  revisi = 2;
  act(() => renderer.update(React.createElement(KartuAkun, { ...props, revisi })));
  await act(async () => { pembaca[2]({ partai: [], total: 0, galat: true }); await flush(); });
  assert.equal(renderer.root.findByProps({ role: "status" }).children.includes("analisa.statistik.galatBasis"), true);
  assert.equal(renderer.root.findAllByType("span").some((node) => node.children.join("") === "0 / 0"), false);
  revisi = 3;
  act(() => renderer.update(React.createElement(KartuAkun, { ...props, revisi })));
  await act(async () => { pembaca[3]({ partai: [], total: 5 }); await flush(); });
  assert.equal(renderer.root.findAllByProps({ role: "status" }).length, 0);
  assert.equal(renderer.root.findAllByType("span").some((node) => node.children.join("") === "5 / 5"), true);
  act(() => renderer.unmount());
});

test("a hidden detection tab closes its portal and aborts its engine search without losing input", async (tes) => {
  lingkungan(tes);
  const AnalyzeContext = React.createContext(null);
  let sinyal;
  let galatBasis = false;
  let galatDaftarDeteksi = true;
  const mesin = { idEngine: "engine", opsi: { hash: 32 }, siapkan: async () => ({}), setop() {} };
  const Deteksi = kompilasi("../src/halaman/DeteksiEngine/DeteksiEngine.jsx", {
    "../../components/ui/Notifikasi.jsx": { default: NotifikasiUji },
    "../../lib/i18n.jsx": { useI18n: () => ({ t }) },
    "../../lib/asets.js": { gambar: (x) => x },
    "../../modul/analisis/mesin.js": { DAFTAR_ENGINE: [{ id: "engine", label: "Stockfish 18" }], cariEngine: () => ({ label: "Stockfish 18" }), hashUntukEngine: () => 32 },
    "../../modul/sesi/analisa.js": { AnalyzeContext },
    "../../modul/sesi/mesin.js": { useMesin: () => mesin },
    "../../modul/koleksi/database.js": { ambilDaftarPartai: async () => (galatBasis ? { partai: [], galat: true } : { partai: [{ pgn: "1. e4 *" }] }) },
    "../../modul/koleksi/hook.js": { useAkunKoleksi: () => ({ akunTersimpan: [], koleksi: [], galatDaftarAkun: galatDaftarDeteksi, cobaMuatDaftarAkun: () => { galatDaftarDeteksi = false; } }) },
    "../../modul/koleksi/koordinasi.js": koordinasiAkun,
    "./logika/antiCheatRiwayat.js": {
      BATAS_PARTAI: 50, KEDALAMAN_AGGREGAT: 6, batasPartaiDariInput: (value) => Number(value) || 50,
      analisisRiwayatAntiCheat: ({ sinyal: value }) => { sinyal = value; return new Promise(() => {}); },
    },
    "../../modul/analisis/multiPv.js": { MULTI_PV: 1 },
    "../Analisa/mesin/laporanPeninjauan.js": { unduhLaporanPeninjauan() {} },
    "./komponen/ringkasanAntiCheat.jsx": { default: kosong },
    "./komponen/ringkasanSidikAlat.jsx": { default: kosong },
    "../../components/ui/index.js": { Gambar: kosong, PanelLayar: wrapper, SelectDaftar: kosong },
    "../../components/ui/DialogKonfirmasi.jsx": buatDialogKonfirmasi(dialogMock()),
  });
  const analyze = { akun: [{ platform: "chessCom", username: "Alice" }, () => {}], pageState: ["default"], analyzingMove: [false] };
  const isi = (aktif) => React.createElement(AnalyzeContext.Provider, { value: analyze }, React.createElement(Deteksi, { aktif }));
  let renderer;
  await act(async () => { renderer = TestRenderer.create(isi(true)); await flush(); });
  assert.equal(renderer.root.findByProps({ "data-uji": "daftar-akun-deteksi-gagal" }).props.role, "alert");
  act(() => renderer.root.findByProps({ "data-uji": "daftar-akun-deteksi-gagal" }).findByType("button").props.onClick());
  act(() => renderer.update(isi(true)));
  assert.equal(renderer.root.findAllByProps({ "data-uji": "daftar-akun-deteksi-gagal" }).length, 0);
  act(() => renderer.root.findByProps({ "data-uji": "deteksi-jumlah" }).props.onChange({ currentTarget: { value: "12" } }));
  act(() => renderer.root.findByProps({ "data-uji": "info-jumlah" }).props.onClick());
  assert.equal(renderer.root.findByProps({ "data-uji": "dialog-test" }).props["data-open"], true);
  const mulai = renderer.root.findAllByType("button").find((node) => node.children.includes("analisa.antiCheat.riwayat.mulai"));
  await act(async () => { mulai.props.onClick(); await flush(); });
  assert.ok(sinyal && !sinyal.aborted);
  await act(async () => { renderer.update(isi(false)); await flush(); });
  assert.equal(sinyal.aborted, true);
  assert.equal(renderer.root.findAllByProps({ "data-uji": "dialog-test" }).length, 0);
  assert.equal(renderer.root.findByProps({ "data-uji": "deteksi-jumlah" }).props.value, "12");
  act(() => renderer.update(isi(true)));
  assert.equal(renderer.root.findAllByProps({ "data-uji": "dialog-test" }).length, 0);
  assert.equal(renderer.root.findByProps({ "data-uji": "deteksi-jumlah" }).props.value, "12");
  galatBasis = true;
  const mulaiLagi = renderer.root.findAllByType("button").find((node) => node.children.includes("analisa.antiCheat.riwayat.mulai"));
  await act(async () => { mulaiLagi.props.onClick(); await flush(); });
  assert.equal(renderer.root.findAllByProps({ role: "alert" }).some((node) => node.children.includes("analisa.antiCheat.riwayat.gagal")), true);
  act(() => renderer.unmount());
});

test("hidden database dialogs and delayed reads cannot reopen or navigate a later visit", async (tes) => {
  lingkungan(tes);
  const ekspor = [];
  const partai = [];
  const analisis = [];
  let tutup = 0;
  const Database = kompilasi("../src/halaman/Database/Database.jsx", {
    "../../components/ui/index.js": { PanelLayar: wrapper },
    "../svg/database.jsx": { default: kosong },
    "../../components/svg/index.js": { Back: kosong, IkonJelajahi: kosong },
    "../../components/ui/tooltip.jsx": { TooltipLabel: wrapper },
    "../../components/ui/Notifikasi.jsx": { default: NotifikasiUji },
    "../../lib/i18n.jsx": { useI18n: () => ({ t, bahasa: "id" }) },
    "../../modul/koleksi/database.js": {
      bacaRevisiBasis: () => 0, langgananRevisi: () => () => {},
      ambilSemuaKoleksi: async () => [], hitungStatistikBasisData: async () => ({}),
      ambilDaftarPartai: async () => ({ partai: [], total: 0 }),
      hitungStatistikKoleksiRingan: async () => ({}), pastikanKoleksi: async () => {},
      eksporPgnKoleksi: () => new Promise((resolve) => ekspor.push(resolve)),
      ambilPartai: () => new Promise((resolve) => partai.push(resolve)),
    },
    "../../modul/koleksi/index.js": { cobaBacaDaftarAkun: () => ({ berhasil: true, daftar: [] }) },
    "./komponen/formatDatabase.js": { BARIS_PER_HALAMAN: 20 },
    "./komponen/ToolbarJelajahi.jsx": { default: kosong },
    "./komponen/toolbarTabel.jsx": { default: kosong },
    "./komponen/kolomKoleksi.jsx": { default: (props) => React.createElement(React.Fragment, null,
      React.createElement("button", { "data-uji": "tes-hapus", onClick: () => props.tanganiHapusKoleksi("koleksi:1") }),
      React.createElement("button", { "data-uji": "tes-ekspor", onClick: () => props.tanganiEksporPgn("koleksi:1") })) },
    "./komponen/panelRingkasanDatabase.jsx": { default: (props) => React.createElement("button", { "data-uji": "tes-analisa", onClick: () => props.tanganiAnalisa({ id: "partai:1" }) }) },
    "./komponen/panelTabelData.jsx": { default: kosong },
    "./komponen/dialogDatabase.jsx": { default: (props) => React.createElement("div", { "data-uji": "dialog-database-test", ...props }) },
  });
  const props = { onAnalisa: (data) => { analisis.push(data); return false; }, onTutup: () => { tutup += 1; }, onBukaAkun() {} };
  let renderer;
  await act(async () => { renderer = TestRenderer.create(React.createElement(Database, { ...props, aktif: true })); await flush(); });
  const dialog = () => renderer.root.findByProps({ "data-uji": "dialog-database-test" });
  act(() => renderer.root.findByProps({ "data-uji": "tes-hapus" }).props.onClick());
  assert.equal(dialog().props.dialogHapusKoleksi, "koleksi:1");
  act(() => renderer.update(React.createElement(Database, { ...props, aktif: false })));
  assert.equal(renderer.root.findAllByProps({ "data-uji": "dialog-database-test" }).length, 0);
  act(() => renderer.update(React.createElement(Database, { ...props, aktif: true })));
  assert.equal(dialog().props.dialogHapusKoleksi, null);

  act(() => { renderer.root.findByProps({ "data-uji": "tes-ekspor" }).props.onClick(); });
  act(() => { renderer.root.findByProps({ "data-uji": "tes-analisa" }).props.onClick(); });
  act(() => renderer.update(React.createElement(Database, { ...props, aktif: false })));
  act(() => renderer.update(React.createElement(Database, { ...props, aktif: true })));
  await act(async () => { ekspor[0](""); partai[0]({ pgn: "1. e4 *" }); await flush(); });
  assert.equal(dialog().props.dialogEksporKosong, false);
  assert.deepEqual(analisis, []);
  assert.equal(tutup, 0);

  act(() => { renderer.root.findByProps({ "data-uji": "tes-analisa" }).props.onClick(); });
  await act(async () => { partai[1]({ pgn: "1. d4 *" }); await flush(); });
  assert.deepEqual(analisis, [{ format: "pgn", string: "1. d4 *" }]);
  assert.equal(tutup, 0); // onAnalisa=false defers closing to the workspace confirmation
  act(() => { renderer.root.findByProps({ "data-uji": "tes-ekspor" }).props.onClick(); });
  await act(async () => { ekspor[1](""); await flush(); });
  assert.equal(dialog().props.dialogEksporKosong, true);
  act(() => renderer.unmount());
});

test("database reloads metadata when its revision changes during a pending read", async (tes) => {
  lingkungan(tes);
  let revisi = 0;
  const pembaca = [];
  const pendengar = new Set();
  const Database = kompilasi("../src/halaman/Database/Database.jsx", {
    "../../components/ui/index.js": { PanelLayar: wrapper },
    "../svg/database.jsx": { default: kosong },
    "../../components/svg/index.js": { Back: kosong, IkonJelajahi: kosong },
    "../../components/ui/tooltip.jsx": { TooltipLabel: wrapper },
    "../../components/ui/Notifikasi.jsx": { default: NotifikasiUji },
    "../../lib/i18n.jsx": { useI18n: () => ({ t, bahasa: "id" }) },
    "../../modul/koleksi/database.js": {
      bacaRevisiBasis: () => revisi,
      langgananRevisi: (callback) => { pendengar.add(callback); return () => pendengar.delete(callback); },
      ambilSemuaKoleksi: () => new Promise((resolve) => pembaca.push(resolve)),
      hitungStatistikBasisData: async () => ({}), ambilDaftarPartai: async () => ({ partai: [], total: 0 }),
      hitungStatistikKoleksiRingan: async () => ({}), pastikanKoleksi: async () => {},
    },
    "../../modul/koleksi/index.js": { cobaBacaDaftarAkun: () => ({ berhasil: true, daftar: [] }) },
    "./komponen/formatDatabase.js": { BARIS_PER_HALAMAN: 20 },
    "./komponen/ToolbarJelajahi.jsx": { default: kosong },
    "./komponen/toolbarTabel.jsx": { default: kosong },
    "./komponen/kolomKoleksi.jsx": { default: (props) => React.createElement("div", { "data-uji": "koleksi-test", ...props }) },
    "./komponen/panelRingkasanDatabase.jsx": { default: kosong },
    "./komponen/panelTabelData.jsx": { default: kosong },
    "./komponen/dialogDatabase.jsx": { default: kosong },
  });
  let renderer;
  await act(async () => {
    renderer = TestRenderer.create(React.createElement(Database, { aktif: true, onTutup() {}, onAnalisa() {}, onBukaAkun() {} }));
    await flush();
  });
  assert.equal(pembaca.length, 1);
  revisi = 1;
  act(() => { for (const callback of pendengar) callback(); });
  await act(async () => { pembaca[0]([{ id: "lama", label: "Alice" }]); await flush(); });
  assert.equal(pembaca.length, 2); // an old revision cannot satisfy the new request
  await act(async () => { pembaca[1]([{ id: "baru", label: "Bob" }]); await flush(); });
  assert.deepEqual(renderer.root.findByProps({ "data-uji": "koleksi-test" }).props.koleksiList.map((k) => k.label), ["Bob"]);
  act(() => renderer.unmount());
});

test("database player and event summaries refresh when shared games change", async (tes) => {
  lingkungan(tes);
  let revisi = 0;
  let partai = [{ id: "1", whiteName: "Alice", blackName: "Bob", event: "Turnamen Lama", result: "white", timestamp: 1 }];
  const pendengar = new Set();
  const Database = kompilasi("../src/halaman/Database/Database.jsx", {
    "../../components/ui/index.js": { PanelLayar: wrapper },
    "../svg/database.jsx": { default: kosong },
    "../../components/svg/index.js": { Back: kosong, IkonJelajahi: kosong },
    "../../components/ui/tooltip.jsx": { TooltipLabel: wrapper },
    "../../components/ui/Notifikasi.jsx": { default: NotifikasiUji },
    "../../lib/i18n.jsx": { useI18n: () => ({ t, bahasa: "id" }) },
    "../../modul/koleksi/database.js": {
      bacaRevisiBasis: () => revisi,
      langgananRevisi: (callback) => { pendengar.add(callback); return () => pendengar.delete(callback); },
      ambilSemuaKoleksi: async () => [], hitungStatistikBasisData: async () => ({}),
      ambilDaftarPartai: async () => ({ partai, total: partai.length }),
      hitungStatistikKoleksiRingan: async () => ({}), pastikanKoleksi: async () => {},
    },
    "../../modul/koleksi/index.js": { cobaBacaDaftarAkun: () => ({ berhasil: true, daftar: [] }) },
    "./komponen/formatDatabase.js": { BARIS_PER_HALAMAN: 20 },
    "./komponen/ToolbarJelajahi.jsx": { default: kosong },
    "./komponen/toolbarTabel.jsx": { default: kosong },
    "./komponen/kolomKoleksi.jsx": { default: (props) => React.createElement("div", { "data-uji": "koleksi-test", ...props }) },
    "./komponen/panelRingkasanDatabase.jsx": { default: kosong },
    "./komponen/panelTabelData.jsx": { default: (props) => React.createElement("div", { "data-uji": "tabel-test", ...props }) },
    "./komponen/dialogDatabase.jsx": { default: kosong },
  });
  let renderer;
  await act(async () => {
    renderer = TestRenderer.create(React.createElement(Database, { aktif: true, onTutup() {}, onAnalisa() {}, onBukaAkun() {} }));
    await flush();
  });
  const tabel = () => renderer.root.findByProps({ "data-uji": "tabel-test" }).props;
  await act(async () => { renderer.root.findByProps({ "data-uji": "koleksi-test" }).props.setMode("tabel"); await flush(); });
  await act(async () => { tabel().setTampilan("pemain"); await flush(); });
  assert.deepEqual(tabel().daftarPemainTampil.map((p) => p.nama).sort(), ["Alice", "Bob"]);
  partai = [{ id: "2", whiteName: "Carol", blackName: "Dan", event: "Turnamen Baru", result: "black", timestamp: 2 }];
  revisi += 1;
  await act(async () => { for (const callback of pendengar) callback(); await flush(); });
  assert.deepEqual(tabel().daftarPemainTampil.map((p) => p.nama).sort(), ["Carol", "Dan"]);
  await act(async () => { tabel().setTampilan("event"); await flush(); });
  assert.deepEqual(tabel().daftarEventTampil.map((p) => p.nama), ["Turnamen Baru"]);
  partai = [{ ...partai[0], event: "Turnamen Terbaru" }];
  revisi += 1;
  await act(async () => { for (const callback of pendengar) callback(); await flush(); });
  assert.deepEqual(tabel().daftarEventTampil.map((p) => p.nama), ["Turnamen Terbaru"]);
  act(() => renderer.unmount());
});

test("returning to an account tab refreshes the shared list changed by another tab", async (tes) => {
  lingkungan(tes);
  const AnalyzeContext = React.createContext(null);
  let daftar = [{ platform: "chessCom", username: "Alice" }, { platform: "chessCom", username: "Bob" }];
  let revisi = 0;
  const pendengar = new Set();
  const Akun = kompilasi("../src/halaman/Akun/Akun.jsx", {
    "../../components/ui/Notifikasi.jsx": { default: NotifikasiUji },
    "../../lib/i18n.jsx": { useI18n: () => ({ t }) },
    "../../modul/analisis/cacheRiwayat.js": { bersihkanCacheAntiCheat: () => true },
    "../../modul/koleksi/koordinasi.js": koordinasiAkun,
    "../../components/ui/index.js": { PanelLayar: wrapper },
    "./komponen/DaftarAkun.jsx": { default: (props) => React.createElement("div", { "data-uji": "daftar-akun-test", ...props }) },
    "./komponen/PanelTarikPartai.jsx": { default: kosong },
    "../../modul/koleksi/index.js": { bacaDaftarAkun: () => [...daftar], cobaBacaDaftarAkun: () => ({ berhasil: true, daftar: [...daftar] }), tambahKeDaftar: () => [...daftar], cobaTambahKeDaftar: () => ({ status: "berhasil", daftar: [...daftar] }), hapusDariDaftar: () => [...daftar] },
    "../../modul/koleksi/pemulihan.js": { bukaDBMutasi: async () => ({ siap: true }) },
    "../../modul/koleksi/database.js": {
      bacaRevisiBasis: () => revisi, pastikanKoleksi: async () => {}, hapusKoleksi: async () => {},
      langgananRevisi: (callback) => { pendengar.add(callback); return () => pendengar.delete(callback); },
    },
    "../../modul/sesi/analisa.js": { AnalyzeContext },
    "../../modul/sesi/galat.js": { ErrorsContext: React.createContext({ errors: [[], () => {}] }), pushPageWarning: () => {} },
  });
  const analyze = { akun: [{ platform: "chessCom", username: "" }, () => {}] };
  const isi = (aktif) => React.createElement(AnalyzeContext.Provider, { value: analyze }, React.createElement(Akun, { aktif, onTutup() {} }));
  let renderer;
  await act(async () => { renderer = TestRenderer.create(isi(true)); await flush(); });
  const panel = () => renderer.root.findByProps({ "data-uji": "daftar-akun-test" }).props;
  const akun = () => panel().daftar.map((item) => item.username);
  assert.deepEqual(akun(), ["Alice", "Bob"]);
  assert.equal(pendengar.size, 1);
  act(() => renderer.update(isi(false)));
  assert.equal(pendengar.size, 0);
  daftar = [daftar[1]];
  revisi = 1;
  assert.deepEqual(akun(), ["Alice", "Bob"]);
  act(() => renderer.update(isi(true)));
  assert.deepEqual(akun(), ["Bob"]);
  assert.equal(panel().revisi, 1);
  revisi = 2;
  act(() => { for (const callback of pendengar) callback(); });
  assert.equal(panel().revisi, 2);
  act(() => renderer.unmount());
  assert.equal(pendengar.size, 0);
});

test("active account options refresh on database revisions and ignore stale reads", async () => {
  let akun = [{ username: "Alice" }, { username: "Bob" }];
  let gagalBaca = false;
  const pembaca = [];
  const pendengar = new Set();
  const useAkunKoleksi = kompilasi("../src/modul/koleksi/useAkunKoleksi.js", {
    "./database.js": {
      ambilSemuaKoleksi: () => new Promise((resolve) => pembaca.push(resolve)),
      langgananRevisi: (callback) => { pendengar.add(callback); return () => pendengar.delete(callback); },
    },
    "./index.js": { cobaBacaDaftarAkun: () => gagalBaca ? { berhasil: false, daftar: null } : { berhasil: true, daftar: [...akun] } },
  }, "useAkunKoleksi");
  function Panel({ aktif }) {
    const data = useAkunKoleksi(aktif);
    return React.createElement("div", { "data-uji": "akun-koleksi-test", ...data });
  }
  let renderer;
  act(() => { renderer = TestRenderer.create(React.createElement(Panel, { aktif: true })); });
  const nilai = () => renderer.root.findByProps({ "data-uji": "akun-koleksi-test" }).props;
  assert.equal(pendengar.size, 1);
  await act(async () => { pembaca[0]([{ username: "Alice" }, { username: "Bob" }]); await flush(); });
  assert.deepEqual(nilai().koleksi.map((a) => a.username), ["Alice", "Bob"]);
  gagalBaca = true;
  act(() => nilai().cobaMuatDaftarAkun());
  assert.equal(nilai().galatDaftarAkun, true);
  assert.deepEqual(nilai().akunTersimpan.map((a) => a.username), ["Alice", "Bob"]);
  gagalBaca = false;
  act(() => nilai().cobaMuatDaftarAkun());
  assert.equal(nilai().galatDaftarAkun, false);
  akun = [{ username: "Bob" }];
  act(() => { for (const callback of pendengar) { callback(); callback(); } });
  await act(async () => { pembaca[2]([{ username: "Bob" }]); await flush(); });
  await act(async () => { pembaca[1]([{ username: "Alice" }, { username: "Bob" }]); await flush(); });
  assert.deepEqual(nilai().akunTersimpan.map((a) => a.username), ["Bob"]);
  assert.deepEqual(nilai().koleksi.map((a) => a.username), ["Bob"]);
  act(() => renderer.update(React.createElement(Panel, { aktif: false })));
  assert.equal(pendengar.size, 0);
  akun = [{ username: "Carol" }];
  act(() => renderer.update(React.createElement(Panel, { aktif: true })));
  await act(async () => { pembaca[3]([{ username: "Carol" }]); await flush(); });
  assert.deepEqual(nilai().akunTersimpan.map((a) => a.username), ["Carol"]);
  assert.deepEqual(nilai().koleksi.map((a) => a.username), ["Carol"]);
  act(() => renderer.unmount());
  assert.equal(pendengar.size, 0);
});

test("collection hook retains prior data on rejection and retry recovers", async () => {
  let gagal = false;
  let koleksi = [{ username: "Alice" }];
  const pendengar = new Set();
  const useAkunKoleksi = kompilasi("../src/modul/koleksi/useAkunKoleksi.js", {
    "./database.js": {
      ambilSemuaKoleksi: async () => { if (gagal) throw new Error("read failure"); return koleksi; },
      langgananRevisi: (callback) => { pendengar.add(callback); return () => pendengar.delete(callback); },
    },
    "./index.js": { cobaBacaDaftarAkun: () => ({ berhasil: true, daftar: [] }) },
  }, "useAkunKoleksi");
  function Panel() { return React.createElement("div", { "data-uji": "hook-galat", ...useAkunKoleksi(true) }); }
  let renderer;
  await act(async () => { renderer = TestRenderer.create(React.createElement(Panel)); await flush(); });
  const nilai = () => renderer.root.findByProps({ "data-uji": "hook-galat" }).props;
  gagal = true;
  await act(async () => { for (const cb of pendengar) cb(); await flush(); });
  assert.equal(nilai().galatBacaKoleksi, true);
  assert.deepEqual(nilai().koleksi, [{ username: "Alice" }]);
  gagal = false;
  koleksi = [{ username: "Bob" }];
  await act(async () => { nilai().cobaMuatKoleksi(); await flush(); });
  assert.equal(nilai().galatBacaKoleksi, false);
  assert.deepEqual(nilai().koleksi, [{ username: "Bob" }]);
  act(() => renderer.unmount());
});

test("database retains metadata when collection or statistics reading fails and retries", async (tes) => {
  lingkungan(tes);
  let revisi = 0;
  let gagal = "";
  const pendengar = new Set();
  const Database = kompilasi("../src/halaman/Database/Database.jsx", {
    "../../components/ui/index.js": { PanelLayar: wrapper },
    "../svg/database.jsx": { default: kosong },
    "../../components/svg/index.js": { Back: kosong, IkonJelajahi: kosong },
    "../../components/ui/tooltip.jsx": { TooltipLabel: wrapper },
    "../../components/ui/Notifikasi.jsx": { default: NotifikasiUji },
    "../../lib/i18n.jsx": { useI18n: () => ({ t, bahasa: "id" }) },
    "../../modul/koleksi/database.js": {
      bacaRevisiBasis: () => revisi,
      langgananRevisi: (cb) => { pendengar.add(cb); return () => pendengar.delete(cb); },
      ambilSemuaKoleksi: async () => { if (gagal === "koleksi") throw new Error("read"); return [{ id: "akun:alice", label: "Alice" }]; },
      hitungStatistikBasisData: async () => ({ totalPartai: revisi + 1 }),
      hitungStatistikKoleksiRingan: async () => { if (gagal === "statistik") throw new Error("read"); return { jumlah: revisi + 1 }; },
      ambilDaftarPartai: async () => ({ partai: [], total: 0 }), pastikanKoleksi: async () => null,
    },
    "../../modul/koleksi/index.js": { cobaBacaDaftarAkun: () => ({ berhasil: true, daftar: [] }) },
    "./komponen/formatDatabase.js": { BARIS_PER_HALAMAN: 20 },
    "./komponen/ToolbarJelajahi.jsx": { default: kosong },
    "./komponen/toolbarTabel.jsx": { default: kosong },
    "./komponen/kolomKoleksi.jsx": { default: (props) => React.createElement("div", { "data-uji": "metadata-test", ...props }) },
    "./komponen/panelRingkasanDatabase.jsx": { default: kosong },
    "./komponen/panelTabelData.jsx": { default: kosong },
    "./komponen/dialogDatabase.jsx": { default: kosong },
  });
  let renderer;
  await act(async () => { renderer = TestRenderer.create(React.createElement(Database, { aktif: true, onTutup() {}, onAnalisa() {}, onBukaAkun() {} })); await flush(); });
  const data = () => renderer.root.findByProps({ "data-uji": "metadata-test" }).props;
  assert.equal(data().statMap["akun:alice"].jumlah, 1);
  for (const jenis of ["koleksi", "statistik"]) {
    const lama = data().statMap["akun:alice"].jumlah;
    gagal = jenis; revisi++;
    await act(async () => { for (const cb of pendengar) cb(); await flush(); });
    assert.equal(renderer.root.findAllByProps({ "data-uji": "metadata-database-gagal" }).length, 1);
    assert.equal(data().koleksiList[0].label, "Alice");
    assert.equal(data().statMap["akun:alice"].jumlah, lama);
    gagal = "";
    await act(async () => { renderer.root.findByProps({ "data-uji": "metadata-database-gagal" }).findByType("button").props.onClick(); await flush(); });
    assert.equal(renderer.root.findAllByProps({ "data-uji": "metadata-database-gagal" }).length, 0);
    assert.equal(data().statMap["akun:alice"].jumlah, revisi + 1);
  }
  act(() => renderer.unmount());
});

test("insights reload shared games on activation and revisions while retaining filters", async (tes) => {
  lingkungan(tes);
  const AnalyzeContext = React.createContext(null);
  const pembaca = [];
  const permintaan = [];
  const pendengar = new Set();
  const agregasi = [];
  let galatDaftarWawasan = true;
  const Wawasan = kompilasi("../src/halaman/Wawasan/Wawasan.jsx", {
    "../../components/ui/Notifikasi.jsx": { default: NotifikasiUji },
    "../../lib/i18n.jsx": { useI18n: () => ({ t, bahasa: "id" }) },
    "../../lib/pgnRingan.js": { hashPgn: () => "hash" },
    "../../modul/sesi/analisa.js": { AnalyzeContext },
    "../../modul/koleksi/database.js": {
      ambilDaftarPartai: (query) => { permintaan.push(query); return new Promise((resolve) => pembaca.push(resolve)); },
      langgananRevisi: (callback) => { pendengar.add(callback); return () => pendengar.delete(callback); },
    },
    "../../modul/koleksi/hook.js": { useAkunKoleksi: () => ({ akunTersimpan: [], koleksi: [], galatDaftarAkun: galatDaftarWawasan, cobaMuatDaftarAkun: () => { galatDaftarWawasan = false; } }) },
    "./komponen/DashboardAkun.jsx": { default: kosong },
    "../../modul/analisis/wawasan.js": {
      agregasiWawasan: (daftar) => { agregasi.push(daftar.length); return { totalPartai: daftar.length, trenRating: [], hasilUmum: {}, sebagaiPutih: {}, sebagaiHitam: {} }; },
      filterPartaiWawasan: (daftar) => daftar, hitungPembukaanTeratas: () => [],
    },
    "../../modul/analisis/analisisTersimpan.js": { ambilPetaAnalisis: () => ({}), langgananAnalisis: () => () => {} },
    "../../components/ui/index.js": { PanelLayar: wrapper, SelectDaftar: kosong },
    "./komponen/kartuProfil.jsx": { default: kosong },
    "./komponen/filterBar.jsx": { default: (props) => React.createElement("div", { "data-uji": "filter-test", ...props }) },
    "./komponen/kpiGrid.jsx": { default: ({ wawasan }) => React.createElement("div", { "data-uji": "kpi-test", total: wawasan.totalPartai }) },
    "./komponen/grafikTrenRating.jsx": { default: kosong },
    "./komponen/distribusiHasil.jsx": { default: kosong },
    "./komponen/kartuPembukaan.jsx": { default: kosong },
    "./komponen/kartuAkurasi.jsx": { default: kosong },
  });
  const context = { akun: [{ platform: "chessCom", username: "Alice" }, () => {}], game: [[]], players: [[]] };
  const isi = (aktif, akunTab) => React.createElement(AnalyzeContext.Provider, { value: context }, React.createElement(Wawasan, { aktif, akunTab }));
  const data = (jumlah) => ({ partai: Array.from({ length: jumlah }, (_, i) => ({ id: `partai:${i}` })) });
  let renderer;
  act(() => { renderer = TestRenderer.create(isi(true)); });
  assert.equal(renderer.root.findByProps({ "data-uji": "daftar-akun-wawasan-gagal" }).props.role, "alert");
  act(() => renderer.root.findByProps({ "data-uji": "daftar-akun-wawasan-gagal" }).findByType("button").props.onClick());
  act(() => renderer.update(isi(true)));
  assert.equal(renderer.root.findAllByProps({ "data-uji": "daftar-akun-wawasan-gagal" }).length, 0);
  await act(async () => { pembaca[0](data(1)); await flush(); });
  assert.equal(renderer.root.findByProps({ "data-uji": "kpi-test" }).props.total, 1);
  act(() => renderer.root.findByProps({ "data-uji": "filter-test" }).props.onWarna("white"));
  act(() => { for (const callback of pendengar) callback(); });
  act(() => renderer.update(isi(false)));
  assert.equal(pendengar.size, 0);
  await act(async () => { pembaca[1](data(99)); await flush(); });
  assert.equal(agregasi.includes(99), false);
  act(() => renderer.update(isi(true)));
  await act(async () => { pembaca[2](data(2)); await flush(); });
  assert.equal(renderer.root.findByProps({ "data-uji": "kpi-test" }).props.total, 2);
  assert.equal(renderer.root.findByProps({ "data-uji": "filter-test" }).props.filterWarna, "white");
  act(() => { for (const callback of pendengar) callback(); });
  await act(async () => { pembaca[3](data(3)); await flush(); });
  assert.equal(renderer.root.findByProps({ "data-uji": "kpi-test" }).props.total, 3);
  act(() => { for (const callback of pendengar) callback(); });
  await act(async () => { pembaca[4]({ partai: [], total: 0, galat: true }); await flush(); });
  assert.equal(renderer.root.findAllByProps({ role: "alert" }).length, 1);
  assert.equal(renderer.root.findAllByProps({ "data-uji": "kpi-test" }).length, 0);
  const ulang = renderer.root.findAllByType("button").find((node) => node.children.includes("analisa.wawasan.cobaMuatLagi"));
  act(() => { void ulang.props.onClick(); });
  await act(async () => { pembaca[5](data(4)); await flush(); });
  assert.equal(renderer.root.findByProps({ "data-uji": "kpi-test" }).props.total, 4);
  assert.equal(renderer.root.findByProps({ "data-uji": "filter-test" }).props.filterWarna, "white");
  // Pergantian akun membatalkan secara logis pembacaan lama meski selesai belakangan.
  act(() => { for (const callback of pendengar) callback(); });
  act(() => renderer.update(isi(true, [{ platform: "lichessOrg", username: "Bob" }, () => {}])));
  assert.equal(permintaan[6].koleksiId, "chessCom:alice");
  assert.equal(permintaan[7].koleksiId, "lichessOrg:bob");
  await act(async () => { pembaca[7](data(5)); await flush(); });
  await act(async () => { pembaca[6](data(99)); await flush(); });
  assert.equal(renderer.root.findByProps({ "data-uji": "kpi-test" }).props.total, 5);
  assert.equal(agregasi.includes(99), false);
  act(() => renderer.unmount());
  assert.equal(pendengar.size, 0);
});

test("database reports null collection synchronization without discarding readable metadata", async (tes) => {
  lingkungan(tes);
  let selesai;
  let mode = "pending";
  let metadata = 0;
  let sinkron = 0;
  const Database = kompilasi("../src/halaman/Database/Database.jsx", {
    "../../components/ui/index.js": { PanelLayar: wrapper },
    "../../components/svg/index.js": { Back: kosong, IkonJelajahi: kosong },
    "../../components/ui/tooltip.jsx": { TooltipLabel: wrapper },
    "../../components/ui/Notifikasi.jsx": { default: NotifikasiUji },
    "../../lib/i18n.jsx": { useI18n: () => ({ t, bahasa: "id" }) },
    "../../modul/koleksi/database.js": {
      bacaRevisiBasis: () => 0, langgananRevisi: () => () => {},
      ambilSemuaKoleksi: async () => { metadata++; return [{ id: "lichessOrg:bob", label: "Bob" }]; },
      hitungStatistikBasisData: async () => ({}), hitungStatistikKoleksiRingan: async () => ({}),
      ambilDaftarPartai: async () => ({ partai: [], total: 0 }),
      pastikanKoleksi: ({ username }) => {
        sinkron++;
        if (username !== "Alice") return Promise.resolve({ id: "lichessOrg:bob" });
        if (mode === "pending") return new Promise((resolve) => { selesai = resolve; });
        if (mode === "reject") return Promise.reject(new Error("storage unavailable"));
        return Promise.resolve({ id: "chessCom:alice" });
      },
    },
    "../../modul/koleksi/index.js": { cobaBacaDaftarAkun: () => mode === "readfail" ? { berhasil: false, daftar: null } : { berhasil: true, daftar: [{ platform: "chessCom", username: "Alice" }, { platform: "lichessOrg", username: "Bob" }] } },
    "./komponen/formatDatabase.js": { BARIS_PER_HALAMAN: 20 },
    "./komponen/ToolbarJelajahi.jsx": { default: kosong },
    "./komponen/toolbarTabel.jsx": { default: kosong },
    "./komponen/kolomKoleksi.jsx": { default: (props) => React.createElement("div", { "data-uji": "koleksi-database-test", ...props }) },
    "./komponen/panelRingkasanDatabase.jsx": { default: kosong },
    "./komponen/panelTabelData.jsx": { default: kosong },
    "./komponen/dialogDatabase.jsx": { default: kosong },
  });
  let renderer;
  await act(async () => { renderer = TestRenderer.create(React.createElement(Database, { aktif: true })); await flush(); });
  assert.equal(renderer.root.findAllByProps({ "data-uji": "koleksi-database-gagal" }).length, 0);
  await act(async () => { selesai(null); await flush(); });
  const warning = renderer.root.findByProps({ "data-uji": "koleksi-database-gagal" });
  assert.equal(warning.props.role, "alert");
  assert.equal(warning.children[0], "analisa.basisData.sinkronKoleksiGagal");
  assert.ok(metadata > 0);
  assert.equal(renderer.root.findByProps({ "data-uji": "koleksi-database-test" }).props.koleksiList[0].id, "lichessOrg:bob");
  act(() => renderer.update(React.createElement(Database, { aktif: false })));
  act(() => renderer.update(React.createElement(Database, { aktif: true })));
  assert.equal(renderer.root.findAllByProps({ "data-uji": "koleksi-database-gagal" }).length, 1);
  act(() => renderer.unmount());
  mode = "success";
  await act(async () => { renderer = TestRenderer.create(React.createElement(Database, { aktif: true })); await flush(); });
  assert.equal(renderer.root.findAllByProps({ "data-uji": "koleksi-database-gagal" }).length, 0);
  act(() => renderer.unmount());
  mode = "reject";
  await act(async () => { renderer = TestRenderer.create(React.createElement(Database, { aktif: true })); await flush(); });
  assert.equal(renderer.root.findAllByProps({ "data-uji": "koleksi-database-gagal" }).length, 1);
  act(() => renderer.unmount());
  mode = "readfail";
  const sebelumGagalBaca = sinkron;
  await act(async () => { renderer = TestRenderer.create(React.createElement(Database, { aktif: true })); await flush(); });
  assert.equal(renderer.root.findByProps({ "data-uji": "daftar-akun-database-gagal" }).props.role, "alert");
  assert.equal(sinkron, sebelumGagalBaca);
  assert.equal(renderer.root.findByProps({ "data-uji": "koleksi-database-test" }).props.koleksiList[0].id, "lichessOrg:bob");
  mode = "success";
  await act(async () => { renderer.root.findByProps({ "data-uji": "daftar-akun-database-gagal" }).findByType("button").props.onClick(); await flush(); });
  assert.equal(renderer.root.findAllByProps({ "data-uji": "daftar-akun-database-gagal" }).length, 0);
  assert.equal(sinkron, sebelumGagalBaca + 2);
  act(() => renderer.unmount());
  mode = "pending";
  await act(async () => { renderer = TestRenderer.create(React.createElement(Database, { aktif: true })); await flush(); });
  act(() => renderer.unmount());
  await act(async () => { selesai(null); await flush(); });
});
