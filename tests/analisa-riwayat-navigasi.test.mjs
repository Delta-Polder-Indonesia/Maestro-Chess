import { buatDialogKonfirmasi } from "./bantuInteraksi.mjs";
import { NotifikasiUji } from "./bantuInteraksi.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { runInThisContext } from "node:vm";
import React from "react";
import TestRenderer from "react-test-renderer";
import ts from "typescript";
import { TAMPILAN_ANALISA } from "../src/halaman/Analisa/konteks/analyzeKonteks.js";
import { buatIdDrafImpor, buatPenyimpananPekerjaan, ID_DRAF_IMPOR, simpanDrafImpor, snapshotLaporanAman } from "../src/halaman/Analisa/pekerjaan.js";
import { catatFitur, KUNCI_FITUR } from "../src/halaman/Analisa/riwayatFitur.js";
import * as modelTab from "../src/halaman/Analisa/tabKerja.js";
import * as ruteVarian from "../src/modul/sesi/ruteVarian.js";
import { useUkuranArea } from "../src/halaman/Analisa/komponen/useUkuranArea.js";
import { tangkapGalatDiuji } from "./bantuGalat.mjs";

const require = createRequire(import.meta.url);
const { act } = TestRenderer;
const flush = () => new Promise((resolve) => setImmediate(resolve));

function adapterMemori() {
  const isi = new Map();
  const daftar = new Map();
  return {
    async daftar() { return structuredClone([...daftar.values()]); },
    async ambil(id) { return structuredClone(isi.get(id) ?? null); },
    async simpan(record, metadata) { isi.set(record.id, structuredClone(record)); daftar.set(record.id, structuredClone(metadata)); },
    async hapus(id) { isi.delete(id); daftar.delete(id); },
  };
}

function kompilasi(path, dependencies) {
  const filename = new URL(path, import.meta.url);
  const source = readFileSync(filename, "utf8");
  const compiled = ts.transpileModule(source, {
    fileName: filename.pathname,
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const factory = runInThisContext(`(function (require, module, exports) {\n${compiled}\n})`);
  const result = { exports: {} };
  factory((id) => {
    if (id === "react" || id === "react/jsx-runtime") return require(id);
    if (id in dependencies) return dependencies[id];
    throw new Error(`Unexpected workspace dependency: ${id}`);
  }, result, result.exports);
  return result.exports;
}

// Render the real workspace and tab provider with screen/engine boundaries replaced.
function siapkanAreaKerja(store, navigasi) {
  const Board = React.createContext(null);
  const Import = React.createContext(null);
  const Errors = React.createContext(null);
  const tab = kompilasi("../src/modul/sesi/TabKerjaProvider.jsx", {
    "./titipanAnalisa.js": { adaPgnTitipan: () => Boolean(navigasi.adaTitipan) },
    "../pekerjaan/index.js": { ID_DRAF_IMPOR, buatIdDrafImpor, pekerjaan: store },
    "./tabKerja.js": modelTab,
    "./analyzeKonteks.js": { TAMPILAN_ANALISA },
    "./boardKonteks.js": { useTampilan: () => React.useContext(Board).tampilan },
  });
  let waktu = 0;
  const kosong = () => null;
  const translate = (key) => key;
  const pembungkus = ({ children }) => React.createElement(React.Fragment, null, children);
  const layarPapan = (props) => { navigasi.papan = props; return null; };
  const layarImpor = (props) => { navigasi.impor = props; return null; };
  const layarTekaTeki = (props) => { navigasi.tekaTeki = props; return null; };
  function GameMock() {
    navigasi.gameRenders = (navigasi.gameRenders ?? 0) + 1;
    React.useEffect(() => {
      navigasi.gameMounts = (navigasi.gameMounts ?? 0) + 1;
      return () => { navigasi.gameUnmounts = (navigasi.gameUnmounts ?? 0) + 1; };
    }, []);
    return React.createElement("div", { "data-uji": "game-tetap-terpasang" });
  }
  const LayarDatabaseMock = ({ aktif }) => {
    const [cari, setCari] = React.useState("");
    return React.createElement("input", { "data-uji": "database-cari-test", "data-tab-aktif": aktif, value: cari, onChange: (e) => setCari(e.target.value) });
  };
  const LayarAkunTabMock = (props) => React.createElement("div", { "data-uji": "akun-tab-test", ...props });
  const LayarVariantsMock = (props) => {
    navigasi.varian ??= {};
    navigasi.varian[props.tabId] = props;
    return React.createElement("div", { "data-uji": "varian-tab-test", "data-tab": props.tabId });
  };
  function TabBarMock(props) {
    navigasi.tabBar = props;
    React.useEffect(() => () => { navigasi.tabBar = null; }, []);
    return React.createElement("div", { "data-uji": "tab-kerja-bar-test" });
  }
  const layar = { "../../Akun/Akun.jsx": { default: LayarAkunTabMock } };
  layar["../../DeteksiEngine/DeteksiEngine.jsx"] = { default: LayarAkunTabMock };
  layar["../../Wawasan/Wawasan.jsx"] = { default: LayarAkunTabMock };
  layar["../../Pengaturan/Pengaturan.jsx"] = { default: kosong };
  layar["../../Variants/Variants.jsx"] = { default: LayarVariantsMock };
  layar["../../MainCatur/MainCatur.jsx"] = { default: (props) => { navigasi.main = props; return React.createElement("div", { "data-uji": "main-tab-test" }); } };
  layar["./nav/layarEngine.jsx"] = { default: kosong };
  const dependencies = {
    "../../../modul/sesi/analisa.js": { TAMPILAN_ANALISA },
    "../../../modul/sesi/papan.js": {
      useTampilan: () => React.useContext(Board).tampilan,
      useSetTampilan: () => React.useContext(Board).tampilan[1],
    },
    "../../../modul/sesi/impor.js": { useImport: () => React.useContext(Import) },
    "@/modul/sesi/index.js": tab,
    "../../../modul/sesi/panel.js": { PanelAktifContext: React.createContext(true) },
    "../../../modul/sesi/galat.js": { ErrorsContext: Errors, pushPageError: () => {}, pushPageWarning: () => {} },
    "../../../modul/pekerjaan/index.js": {
      pekerjaan: store, snapshotLaporanAman, KUNCI_FITUR, buatIdPekerjaan: () => `laporan:baru:${++waktu}`,
      catatFitur: (fitur, target) => catatFitur(fitur, target, store, ++waktu),
      usePekerjaan: () => React.useSyncExternalStore(store.langganan, store.snapshot, store.snapshot),
    },
    "../../../components/ui/Notifikasi.jsx": { default: NotifikasiUji },
    "../../../lib/i18n.jsx": { useI18n: () => ({ t: translate }) },
    "../../../components/ui/DialogKonfirmasi.jsx": buatDialogKonfirmasi({
      ...Object.fromEntries([
        "AlertDialogCancel", "AlertDialogContent", "AlertDialogDescription",
        "AlertDialogFooter", "AlertDialogHeader", "AlertDialogTitle",
      ].map((nama) => [nama, pembungkus])),
      AlertDialog: (props) => { navigasi.dialog = props; return props.open ? React.createElement(React.Fragment, null, props.children) : null; },
      AlertDialogAction: ({ children, ...props }) => React.createElement("button", props, children),
    }),
    "./useUkuranArea.js": { useUkuranArea },
    "./game/game.jsx": { default: GameMock },
    "./tabBar.jsx": { default: TabBarMock },
    "./boardMenu/boardMenu.jsx": { default: kosong },
    "./menu/menu.jsx": { default: kosong },
    "./menu/analysis/gameButtons.jsx": { default: kosong },
    "../../ImporPermainan/validasi.js": { validasiPgn: () => {} },
    "../../../modul/sesi/titipan.js": { ambilPgnTitipan: () => "" },
    // areaKerja mengingat mode latihan terakhir lewat penyimpanan preferensi.
    "../../../modul/sesi/preferensi.js": { tulis: (k, v) => { navigasi.tersimpan = { ...navigasi.tersimpan, [k]: v }; } },
    "../../Variants/links": { ...ruteVarian, writeVariantHash: (...args) => navigasi.tulisHash?.(...args) },
    "./nav/layarPapan.jsx": { default: layarPapan },
    "../../ImporPermainan/ImporPermainan.jsx": { default: layarImpor },
    "../../TekaTeki/TekaTeki.jsx": { default: layarTekaTeki },
    "../../Database/Database.jsx": { default: LayarDatabaseMock },
    ...layar,
  };
  const area = kompilasi("../src/halaman/Analisa/komponen/areaKerja.jsx", dependencies);

  function AmatiTab() {
    navigasi.tab = tab.useTabKerja();
    return null;
  }

  function Providers() {
    const tampilan = React.useState(TAMPILAN_ANALISA.PAPAN);
    const data = React.useState({ format: "fen", string: "", pekerjaanId: "laporan:aktif" });
    const pageState = React.useState("default");
    const errors = React.useState([]);
    navigasi.tampilan = tampilan[0];
    navigasi.setTampilan = tampilan[1];
    navigasi.data = data[0];
    return React.createElement(Board.Provider, { value: { tampilan } },
      React.createElement(Import.Provider, { value: { data, pageState } },
        React.createElement(Errors.Provider, { value: { errors } },
          React.createElement(tab.TabKerjaProvider, null,
            React.createElement(AmatiTab), React.createElement(area.default)))));
  }
  return Providers;
}

function pasangDocument(t) {
  const oldDocument = globalThis.document;
  const pendengar = new Map();
  globalThis.document = {
    addEventListener(jenis, fn) {
      if (!pendengar.has(jenis)) pendengar.set(jenis, new Set());
      pendengar.get(jenis).add(fn);
    },
    removeEventListener(jenis, fn) { pendengar.get(jenis)?.delete(fn); },
    querySelector() { return null; },
  };
  t.after(() => { if (oldDocument === undefined) delete globalThis.document; else globalThis.document = oldDocument; });
  return pendengar;
}

function pasangSession(t, awal = null) {
  const sebelumnya = globalThis.sessionStorage;
  const nilai = new Map();
  if (awal !== null) nilai.set(modelTab.KUNCI_SESI_TAB, JSON.stringify(awal));
  globalThis.sessionStorage = { getItem: (key) => nilai.get(key) ?? null, setItem: (key, value) => nilai.set(key, value) };
  t.after(() => { if (sebelumnya === undefined) delete globalThis.sessionStorage; else globalThis.sessionStorage = sebelumnya; });
  return nilai;
}

function pasangWindowVarian(t, hash = '', state = { __NA: true, __N: true, tree: ['root'] }) {
  const lama = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const pendengar = new Map();
  const location = { pathname: '/Maestro-Chess/', search: '?uji=1', hash };
  const calls = [];
  const history = {
    state,
    pushState(state, _, url) { calls.push(['push', url, state]); this.state = state; location.hash = new URL(url, 'https://example.test').hash; },
    replaceState(state, _, url) { calls.push(['replace', url, state]); this.state = state; location.hash = new URL(url, 'https://example.test').hash; },
  };
  const win = {
    location, history, calls,
    addEventListener(jenis, fn) { if (!pendengar.has(jenis)) pendengar.set(jenis, new Set()); pendengar.get(jenis).add(fn); },
    removeEventListener(jenis, fn) { pendengar.get(jenis)?.delete(fn); },
    dispatch(jenis, state = history.state) { for (const fn of pendengar.get(jenis) ?? []) fn({ type: jenis, state }); },
    external(hash, state = history.state) { location.hash = hash; history.state = state; },
  };
  Object.defineProperty(globalThis, 'window', { configurable: true, writable: true, value: win });
  t.after(() => { if (lama) Object.defineProperty(globalThis, 'window', lama); else delete globalThis.window; });
  return win;
}

test("cold Variants deep-link with a closed owner survives Next restoring the old URL", async (t) => {
  pasangDocument(t);
  pasangSession(t, { versi: 1, daftar: [{ ...modelTab.tabBaru('tab:a'), tampilan: 'variants', lokasiVarian: '/variants/gardner' }], aktifId: 'tab:a' });
  const win = pasangWindowVarian(t, '#/variants/losalamos', { __NA: true, maestroVariants: { tabId: 'tab:closed' } });
  const replace = win.history.replaceState.bind(win.history);
  let dipulihkan = false;
  win.history.replaceState = (state, _, url) => {
    replace(state, _, url);
    if (!dipulihkan && url.endsWith('#/variants')) {
      dipulihkan = true;
      queueMicrotask(() => win.external('#/variants/losalamos', state));
    }
  };
  const store = buatPenyimpananPekerjaan(adapterMemori()); await store.init();
  const navigasi = { tulisHash: ruteVarian.writeVariantHash };
  let renderer;
  await act(async () => { renderer = TestRenderer.create(React.createElement(siapkanAreaKerja(store, navigasi))); await new Promise((resolve) => setTimeout(resolve, 10)); await flush(); });
  try {
    assert.equal(navigasi.tab.aktifId, 'tab:a');
    assert.equal(navigasi.tampilan, 'variants');
    assert.equal(navigasi.varian['tab:a'].lokasi, '/variants');
    assert.equal(win.location.hash, '#/variants');
    assert.equal(ruteVarian.variantHistoryOwner(win.history.state), 'tab:a');
    assert.equal(win.calls.length, 2);
  } finally { await act(async () => { renderer.unmount(); await store.tungguTulis(); }); }
});

test("Variants workspace owns hash/history, isolates tabs, and safely handles a closed owner twice", async (t) => {
  const pendengar = pasangDocument(t);
  pasangSession(t);
  const win = pasangWindowVarian(t, '#/variants/gardner');
  const store = buatPenyimpananPekerjaan(adapterMemori());
  await store.init();
  const navigasi = { tulisHash: ruteVarian.writeVariantHash };
  let renderer;
  await act(async () => { renderer = TestRenderer.create(React.createElement(siapkanAreaKerja(store, navigasi))); await flush(); });
  try {
    const a = navigasi.tab.aktifId;
    assert.equal(navigasi.tampilan, 'variants');
    assert.equal(navigasi.varian[a].lokasi, '/variants/gardner');
    assert.equal(ruteVarian.variantHistoryOwner(win.history.state), a);
    assert.deepEqual(win.history.state.tree, ['root']);
    assert.equal(win.calls[0][1], '/Maestro-Chess/?uji=1#/variants/gardner');
    const queryAsli = globalThis.document.querySelector;
    globalThis.document.querySelector = (selector) => selector === 'dialog[open]' ? {} : null;
    await act(async () => { for (const fn of pendengar.get('keydown') ?? []) fn({ key: 'Escape', defaultPrevented: false }); await flush(); });
    assert.equal(navigasi.tampilan, 'variants', 'Escape pada sheet native tidak meninggalkan Variants');
    globalThis.document.querySelector = queryAsli;
    await act(async () => { navigasi.varian[a].onNavigasi(a, '/variants/gardner/play?vs=human&tc=none'); await flush(); });
    assert.equal(win.location.hash, '#/variants/gardner/play?vs=human&tc=none');
    assert.equal(navigasi.tab.daftar.find((tab) => tab.id === a).lokasiVarian, '/variants/gardner/play?vs=human&tc=none');
    assert.equal(win.calls.at(-1)[0], 'push');

    await act(async () => { navigasi.tabBar.onTambah(); await flush(); });
    const b = navigasi.tab.aktifId;
    assert.notEqual(b, a);
    assert.equal(win.location.hash, '');
    await act(async () => { navigasi.setTampilan('variants'); await flush(); });
    assert.equal(navigasi.varian[b].lokasi, undefined);
    assert.equal(win.location.hash, '#/variants');
    assert.equal(ruteVarian.variantHistoryOwner(win.history.state), b);
    await act(async () => { await navigasi.tabBar.onPilih(a); await flush(); });
    assert.equal(navigasi.tab.aktifId, a);
    assert.equal(navigasi.varian[a].lokasi, '/variants/gardner/play?vs=human&tc=none');
    assert.equal(win.location.hash, '#/variants/gardner/play?vs=human&tc=none');
    assert.equal(ruteVarian.variantHistoryOwner(win.history.state), a);

    win.external('#/review/id-b', { __NA: true, __N: true, maestroVariants: { tabId: b } });
    const sebelum = win.calls.length;
    await act(async () => { win.dispatch('popstate'); win.dispatch('hashchange'); await flush(); });
    assert.equal(navigasi.tab.aktifId, b);
    assert.equal(navigasi.varian[b].lokasi, '/review/id-b');
    assert.equal(win.calls.length, sebelum, 'dua event tidak menulis ulang entri yang sudah tepat');

    await act(async () => { await navigasi.tabBar.onPilih(a); await flush(); });
    await act(async () => { navigasi.tabBar.onTutup(b); await flush(); });
    assert.deepEqual(navigasi.tab.daftar.map((tab) => tab.id), [a]);
    win.external('#/variants/gardner/play?resume=1', { __NA: true, __N: true, maestroVariants: { tabId: b } });
    const sebelumTutup = win.calls.length;
    await act(async () => { win.dispatch('popstate'); win.dispatch('hashchange'); await flush(); });
    assert.equal(navigasi.tab.aktifId, a);
    assert.equal(navigasi.varian[a].lokasi, '/variants');
    assert.equal(win.location.hash, '#/variants');
    assert.equal(ruteVarian.variantHistoryOwner(win.history.state), a);
    assert.equal(win.calls.length, sebelumTutup + 1, 'fallback pemilik tertutup hanya replace sekali');
    assert.equal(win.calls.at(-1)[0], 'replace');

    const sebelumNext = win.calls.length;
    win.external('#/variants/gardner/play?resume=1', { __NA: true, __N: true, maestroVariants: { tabId: b } });
    await act(async () => {
      win.dispatch('popstate'); win.dispatch('hashchange');
      queueMicrotask(() => win.external('#/variants/gardner/play?resume=1', { __NA: true, __N: true, maestroVariants: { tabId: a } }));
      await new Promise((resolve) => setTimeout(resolve, 10)); await flush();
    });
    assert.equal(win.location.hash, '#/variants', 'Next yang memulihkan URL lama tidak menimpa fallback');
    assert.equal(win.calls.length, sebelumNext + 2, 'hanya satu perbaikan tambahan setelah Next');
    assert.equal(ruteVarian.variantHistoryOwner(win.history.state), a);

    await act(async () => { navigasi.varian[a].onNavigasi(a, '/variants/gardner', { replace: true }); await flush(); });
    await act(async () => { navigasi.varian[a].onPengaturan(); await flush(); });
    assert.equal(navigasi.tampilan, 'pengaturan');
    assert.equal(win.location.hash, '');
    assert.equal(navigasi.tab.daftar.find((tab) => tab.id === a).lokasiVarian, '/variants/gardner');
    await act(async () => { navigasi.tab.bukaPapan(); await flush(); });
    assert.equal(navigasi.tampilan, 'variants');
    assert.equal(navigasi.varian[a].lokasi, '/variants/gardner');
    assert.equal(win.location.hash, '#/variants/gardner');
  } finally { await act(async () => { renderer.unmount(); await store.tungguTulis(); }); }
});

test("screen changes and Escape keep the board mounted without rebuilding it", async (t) => {
  const pendengar = pasangDocument(t);
  pasangSession(t);
  const store = buatPenyimpananPekerjaan(adapterMemori());
  await store.init();
  const navigasi = {};
  let renderer;
  await act(async () => { renderer = TestRenderer.create(React.createElement(siapkanAreaKerja(store, navigasi))); await flush(); });
  const awal = navigasi.gameRenders;
  assert.equal(navigasi.gameMounts, 1);
  for (const layar of ["pengaturan", "database", "papan", "bermain", "pengaturan"]) {
    await act(async () => { navigasi.setTampilan(layar); await flush(); });
    assert.equal(navigasi.gameRenders, awal, `papan unexpectedly rebuilt for ${layar}`);
    assert.equal(renderer.root.findAllByProps({ "data-uji": "game-tetap-terpasang" }).length, 1);
  }
  await act(async () => {
    for (const fn of pendengar.get("keydown") ?? []) fn({ key: "Escape", defaultPrevented: false });
    await flush();
  });
  assert.equal(navigasi.tampilan, "bermain");
  assert.equal(navigasi.gameRenders, awal);
  assert.equal(navigasi.gameMounts, 1);
  assert.equal(navigasi.gameUnmounts ?? 0, 0);
  await act(async () => { renderer.unmount(); await store.tungguTulis(); });
  assert.equal(navigasi.gameUnmounts, 1);
});

test("the board and report panel use overflow-safe centering only when the workspace is wide enough", async (t) => {
  pasangDocument(t);
  pasangSession(t);
  const store = buatPenyimpananPekerjaan(adapterMemori());
  await store.init();
  const navigasi = {};
  let renderer;
  await act(async () => { renderer = TestRenderer.create(React.createElement(siapkanAreaKerja(store, navigasi))); await flush(); });

  const main = renderer.root.findByType("main");
  const wrapper = main.find((node) => node.type === "div" && node.props["data-panel-sejajar"] !== undefined);
  const kelas = wrapper.props.className.split(" ");
  for (const nama of ["flex-col", "items-center", "justify-start", "overflow-y-auto", "data-[panel-sejajar=true]:flex-row"]) {
    assert.ok(kelas.includes(nama), `missing ${nama}`);
  }
  const grupPapan = wrapper.find((node) => node.type === "div" && node.props.className?.split(" ").includes("w-min"));
  assert.ok(grupPapan.props.className.split(" ").includes("min-h-fit"), "short screens must scroll rather than overlap the panel");

  /*
   * Jarak papan -> panel adalah jumlah dua celah ditambah lebar strip ikon
   * (BoardMenu, 17px): A + 17 + B. Dulu A=10 dan B=8 sehingga hanya 35px,
   * terlihat menempel dibanding ruang kosong kiri/kanan (~70px). Kedua celah
   * wajib sama besar supaya papan tidak justru bergeser ke arah strip ikon
   * dan jarak tengah tetap seimbang dengan tepi.
   */
  const celahGrup = grupPapan.props.className.split(" ").find((nama) => nama.startsWith("group-data-[panel-sejajar=true]/papan:gap-"));
  const celahPanel = kelas.find((nama) => nama.startsWith("data-[panel-sejajar=true]:gap-"));
  assert.equal(celahGrup, "group-data-[panel-sejajar=true]/papan:gap-4", "celah papan -> strip ikon 16px");
  assert.equal(celahPanel, "data-[panel-sejajar=true]:gap-4", "celah strip ikon -> panel 16px");

  // Compile the actual classes with the project config: an unsupported
  // Tailwind utility would otherwise pass a class-name-only test.
  const postcss = require("postcss");
  const tailwind = require("tailwindcss");
  const config = require("tailwindcss/loadConfig")(fileURLToPath(new URL("../tailwind.config.ts", import.meta.url)));
  const css = await postcss([tailwind({ ...config, content: [{ raw: `<div class="${wrapper.props.className} ${grupPapan.props.className}"></div>` }] })])
    .process("@tailwind utilities;", { from: undefined });
  const rules = [];
  postcss.parse(css.css).walkRules((rule) => {
    if (rule.nodes.some((node) => node.prop === "justify-content" && node.value === "safe center")) rules.push(rule);
  });
  assert.equal(rules.length, 1);
  assert.equal(rules[0].parent.type, "root");
  assert.match(rules[0].selector, /\[data-panel-sejajar="true"\]/);
  let minHeightFit = false;
  postcss.parse(css.css).walkDecls("min-height", (declaration) => { if (declaration.value === "fit-content") minHeightFit = true; });
  assert.equal(minHeightFit, true, "the short-screen minimum height utility must be generated");

  await act(async () => { renderer.unmount(); await store.tungguTulis(); });
});

test("opened screens enter history and their rows return to the corresponding feature or saved target", async (t) => {
  pasangDocument(t);
  const store = buatPenyimpananPekerjaan(adapterMemori());
  await store.init();
  const navigasi = {};
  let renderer;
  await act(async () => { renderer = TestRenderer.create(React.createElement(siapkanAreaKerja(store, navigasi))); await flush(); });
  const records = () => store.snapshot().daftar.filter((item) => item.jenis === "fitur");
  const pindah = async (tampilan) => act(async () => { navigasi.setTampilan(tampilan); await flush(); await store.tungguTulis(); });
  assert.equal(records().length, 0); // The home screen itself is not a recent feature.

  // Semua layar tetap bisa dibuka, tetapi hanya fitur nav papan yang dicatat;
  // menu bilah samping (akun/database/pengaturan) tidak masuk File Terbaru.
  const dicatat = new Set(["main-catur", "deteksi-engine", "wawasan", "impor", "bermain"]);
  for (const fitur of ["akun", "database", "main-catur", "deteksi-engine", "wawasan", "pengaturan", "impor", "bermain"]) {
    await pindah(fitur);
    assert.equal(navigasi.tampilan, fitur);
    assert.equal(records().some((item) => item.fitur === fitur), dicatat.has(fitur), fitur);
    await pindah("papan");
  }
  assert.equal(records().length, 5);

  for (const fitur of ["main-catur", "deteksi-engine", "wawasan", "impor", "bermain"]) {
    const item = records().find((record) => record.fitur === fitur);
    await act(async () => { navigasi.papan.onBukaPekerjaan(item); await flush(); await store.tungguTulis(); });
    assert.equal(navigasi.tampilan, fitur);
    assert.ok(records().some((record) => record.fitur === fitur && record.waktu > item.waktu), fitur);
    await pindah("papan");
  }

  const fen = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
  await act(async () => {
    store.simpan({
      id: "laporan:lama", jenis: "laporan", status: "selesai", waktu: 1,
      sumber: { format: "fen", string: fen },
      snapshot: { versi: 1, game: [{ fen }], customLine: { moves: [] } },
    });
    store.simpan({ id: "draf:lama", jenis: "draf", status: "draf", waktu: 1, isi: { tipe: "pgn", pgn: "1. e4" } });
    catatFitur("bermain", "laporan:lama", store, 100);
    catatFitur("impor", "draf:lama", store, 101);
    await store.tungguTulis();
  });
  await act(async () => {
    navigasi.papan.onBukaPekerjaan(records().find((item) => item.targetId === "laporan:lama"));
    await flush(); await store.tungguTulis();
  });
  assert.equal(navigasi.tampilan, "bermain");
  assert.equal(navigasi.data.pekerjaanId, "laporan:lama");
  assert.equal(navigasi.data.pemulihan.snapshot.game[0].fen, fen);
  await pindah("papan");
  await act(async () => {
    store.tetapkanDrafAktif("draf:lain");
    navigasi.papan.onBukaPekerjaan(records().find((item) => item.targetId === "draf:lama"));
    await flush(); await store.tungguTulis();
  });
  assert.equal(navigasi.tampilan, "impor");
  assert.equal(store.snapshot().terakhirDrafId, "draf:lama");
  await act(async () => { renderer.unmount(); await store.tungguTulis(); });
});

test("the workspace tab bar stays on every Papan feature and only hides for sidebar menus, without deleting tab data", async (t) => {
  pasangDocument(t);
  const nilai = pasangSession(t);
  const store = buatPenyimpananPekerjaan(adapterMemori());
  await store.init();
  const navigasi = {};
  let renderer;
  await act(async () => { renderer = TestRenderer.create(React.createElement(siapkanAreaKerja(store, navigasi))); await flush(); });
  const tab1 = navigasi.tab.aktifId;
  await act(async () => {
    navigasi.tab.catat(tab1, { laporanId: "laporan:1", drafId: "draf:1", akun: { platform: "chessCom", username: "Alice" } });
    navigasi.tabBar.onTambah();
    await flush();
  });
  const tab2 = navigasi.tab.aktifId;
  await act(async () => { navigasi.tab.catat(tab2, { laporanId: "laporan:aktif", drafId: "draf:2" }); await flush(); });
  const pertama = structuredClone(navigasi.tab.daftar[0]);
  const tabBar = () => renderer.root.findAllByProps({ "data-uji": "tab-kerja-bar-test" });
  const konten = () => renderer.root.findByProps({ id: "konten-tab-kerja" });
  function periksaBilah(terlihat) {
    assert.equal(tabBar().length, terlihat ? 1 : 0);
    assert.equal(Boolean(navigasi.tabBar), terlihat);
    assert.equal(konten().props.role, terlihat ? "tabpanel" : undefined);
    assert.equal(konten().props["aria-labelledby"], terlihat ? `tab-kerja-${tab2}` : undefined);
  }
  periksaBilah(true);
  // Fitur yang dibuka dari beranda Papan tetap memakai bilah tab: nama fitur
  // menjadi label tab, bukan kepala penjelasan di dalam layar.
  for (const fitur of ["impor", "teka-teki", "deteksi-engine", "wawasan"]) {
    await act(async () => { navigasi.setTampilan(fitur); await flush(); });
    periksaBilah(true);
    assert.equal(navigasi.tabBar.tampilanAktif, fitur);
    assert.equal(navigasi.tab.aktifId, tab2);
    assert.deepEqual(navigasi.tab.daftar[0], pertama);
    assert.equal(navigasi.tab.daftar[1].laporanId, "laporan:aktif");
    assert.equal(navigasi.tab.daftar[1].drafId, "draf:2");
    await act(async () => { navigasi.setTampilan("papan"); await flush(); });
    periksaBilah(true);
  }
  // Menu bilah samping bukan fitur Papan: tanpa bilah tab, fokus masuk layar.
  for (const fitur of ["akun", "database", "engine", "pengaturan"]) {
    await act(async () => { navigasi.setTampilan(fitur); await flush(); });
    periksaBilah(false);
    assert.equal(navigasi.tab.aktifId, tab2);
    assert.deepEqual(navigasi.tab.daftar[0], pertama);
    assert.equal(navigasi.tab.daftar[1].laporanId, "laporan:aktif");
    assert.equal(navigasi.tab.daftar[1].drafId, "draf:2");
    await act(async () => { navigasi.setTampilan("papan"); await flush(); });
    periksaBilah(true);
  }
  await act(async () => { navigasi.setTampilan("bermain"); await flush(); });
  periksaBilah(true); // the analysis board is also part of Papan
  const tersimpan = JSON.parse(nilai.get(modelTab.KUNCI_SESI_TAB));
  assert.deepEqual(tersimpan.daftar.map((tab) => tab.id), [tab1, tab2]);
  assert.deepEqual(tersimpan.daftar[0], pertama);
  assert.equal(tersimpan.daftar[1].drafId, "draf:2");
  assert.equal(tersimpan.daftar[1].laporanId, "laporan:aktif");
  await act(async () => { renderer.unmount(); await store.tungguTulis(); });
});

test("opening a feature from its Papan card keeps the tab bar and names the tab after the feature", async (t) => {
  pasangDocument(t);
  pasangSession(t);
  const store = buatPenyimpananPekerjaan(adapterMemori());
  await store.init();
  const navigasi = {};
  let renderer;
  await act(async () => { renderer = TestRenderer.create(React.createElement(siapkanAreaKerja(store, navigasi))); await flush(); });
  const idTab = navigasi.tab.aktifId;
  const bilah = () => renderer.root.findAllByProps({ "data-uji": "tab-kerja-bar-test" });
  // Kartu beranda Papan membuka fitur di tab yang sama; bilah tab tidak hilang.
  for (const [pembuka, fitur] of [
    ["onMainCatur", "main-catur"],
    ["onTekaTeki", "teka-teki"],
    ["onDeteksiEngine", "deteksi-engine"],
    ["onWawasan", "wawasan"],
    ["onImpor", "impor"],
  ]) {
    await act(async () => { navigasi.setTampilan("papan"); await flush(); });
    assert.equal(bilah().length, 1);
    await act(async () => { navigasi.papan[pembuka](); await flush(); });
    assert.equal(navigasi.tampilan, fitur);
    assert.equal(bilah().length, 1, `bilah tab tetap tampil saat ${fitur} dibuka`);
    assert.equal(navigasi.tabBar.tampilanAktif, fitur);
    assert.equal(navigasi.tabBar.aktifId, idTab);
    assert.equal(navigasi.tab.aktifId, idTab);
    // Layar fitur dirender di dalam panel tab, bukan menggantikan area kerja.
    const panel = renderer.root.findByProps({ "data-layar": fitur });
    assert.equal(panel.props.hidden, false);
    assert.equal(renderer.root.findByProps({ id: "konten-tab-kerja" }).props.role, "tabpanel");
  }
  assert.equal(typeof navigasi.tekaTeki.onAnalisa, "function", "layar teka-teki terpasang dengan jalur analisa");
  assert.equal(typeof navigasi.main.onAnalisa, "function", "Main Catur terpasang dengan jalur analisa");
  await act(async () => { renderer.unmount(); await store.tungguTulis(); });
});

test("restoring a feature session does not flash a board tab bar while storage is loading", async (t) => {
  pasangDocument(t);
  pasangSession(t, { versi: 1, aktifId: "tab:akun", daftar: [{ id: "tab:akun", tampilan: "akun" }] });
  const adapter = adapterMemori();
  let lanjut;
  adapter.daftar = () => new Promise((resolve) => { lanjut = () => resolve([]); });
  const store = buatPenyimpananPekerjaan(adapter);
  const navigasi = {};
  let renderer;
  await act(async () => { renderer = TestRenderer.create(React.createElement(siapkanAreaKerja(store, navigasi))); await flush(); });
  assert.equal(typeof lanjut, "function");
  assert.equal(navigasi.tab.perluPulih, true);
  assert.equal(navigasi.tampilan, "papan"); // initial screen before recovery finishes
  assert.equal(navigasi.tabBar, undefined);
  assert.equal(renderer.root.findAllByProps({ "data-uji": "tab-kerja-bar-test" }).length, 0);
  assert.equal(renderer.root.findByProps({ id: "konten-tab-kerja" }).props.role, undefined);
  await act(async () => { lanjut(); await flush(); });
  assert.equal(navigasi.tab.perluPulih, false);
  assert.equal(navigasi.tampilan, "akun");
  assert.equal(renderer.root.findAllByProps({ "data-uji": "tab-kerja-bar-test" }).length, 0);
  await act(async () => { renderer.unmount(); await store.tungguTulis(); });
});

test("focus moves between feature screens and the board when the tab bar disappears or returns", async (t) => {
  const pendengar = pasangDocument(t);
  pasangSession(t, { versi: 1, aktifId: "tab:home", daftar: [
    { id: "tab:home", tampilan: "papan" },
    { id: "tab:akun", tampilan: "akun" },
  ] });
  const store = buatPenyimpananPekerjaan(adapterMemori());
  const navigasi = {};
  const fokus = [];
  let renderer;
  await act(async () => {
    renderer = TestRenderer.create(React.createElement(siapkanAreaKerja(store, navigasi)), {
      createNodeMock: (element) => element.props["data-layar"]
        ? { focus: (options) => fokus.push([element.props["data-layar"], options]) }
        : null,
    });
    await flush();
  });
  await act(async () => { await navigasi.tabBar.onPilih("tab:akun"); await flush(); });
  assert.equal(navigasi.tabBar, null);
  assert.equal(navigasi.tampilan, "akun");
  assert.deepEqual(fokus.at(-1), ["akun", { preventScroll: true }]);
  globalThis.document.body = {};
  globalThis.document.activeElement = globalThis.document.body;
  globalThis.document.getElementById = (id) => ({ focus: (options) => fokus.push([id, options]) });
  await act(async () => {
    for (const fn of pendengar.get("keydown") ?? []) fn({ key: "Escape", defaultPrevented: false });
    await flush();
  });
  assert.equal(navigasi.tampilan, "bermain");
  assert.ok(navigasi.tabBar);
  assert.deepEqual(fokus.at(-1), ["tab-kerja-tab:akun", { preventScroll: true }]);
  await act(async () => { navigasi.setTampilan("papan"); await flush(); });
  assert.deepEqual(fokus.at(-1), ["papan", { preventScroll: true }]);
  await act(async () => { renderer.unmount(); await store.tungguTulis(); });
});

test("switching import tabs never changes the other tab's draft pointer", async (t) => {
  pasangDocument(t);
  pasangSession(t);
  const store = buatPenyimpananPekerjaan(adapterMemori());
  await store.init();
  const navigasi = {};
  let renderer;
  await act(async () => { renderer = TestRenderer.create(React.createElement(siapkanAreaKerja(store, navigasi))); await flush(); });
  assert.equal(navigasi.tab.daftar.length, 1);
  const idTab1 = navigasi.tab.aktifId;
  await act(async () => { await navigasi.tab.bukaImpor(); await flush(); });
  const idDraf1 = navigasi.tab.daftar[0].drafId;
  assert.equal(navigasi.impor.drafId, idDraf1);
  // Impor tetap menampilkan bilah tab dengan label fiturnya sendiri.
  assert.ok(navigasi.tabBar);
  assert.equal(navigasi.tabBar.tampilanAktif, "impor");
  simpanDrafImpor({ tipe: "pgn", pgn: "draft first" }, idDraf1, store);
  await act(async () => { navigasi.setTampilan("papan"); await flush(); });
  await act(async () => { navigasi.tabBar.onTambah(); await flush(); });
  const idTab2 = navigasi.tab.aktifId;
  await act(async () => { await navigasi.tab.bukaImpor(); await flush(); });
  const idDraf2 = navigasi.tab.daftar[1].drafId;
  assert.notEqual(idDraf1, idDraf2);
  simpanDrafImpor({ tipe: "pgn", pgn: "draft second" }, idDraf2, store);

  await act(async () => { navigasi.setTampilan("papan"); await flush(); });
  await act(async () => { await navigasi.tabBar.onPilih(idTab1); await flush(); });
  await act(async () => { await navigasi.tab.bukaImpor(); await flush(); });
  assert.equal(navigasi.tab.aktifId, idTab1);
  assert.equal(navigasi.impor.drafId, idDraf1);
  assert.equal(navigasi.tab.daftar[1].drafId, idDraf2);
  await act(async () => { navigasi.setTampilan("papan"); await flush(); });
  await act(async () => { await navigasi.tabBar.onPilih(idTab2); await flush(); });
  await act(async () => { await navigasi.tab.bukaImpor(); await flush(); });
  assert.equal(navigasi.impor.drafId, idDraf2);
  assert.equal((await store.ambil(idDraf1)).isi.pgn, "draft first");
  assert.equal((await store.ambil(idDraf2)).isi.pgn, "draft second");

  await act(async () => { navigasi.setTampilan("papan"); await flush(); });
  await act(async () => { navigasi.tabBar.onTutup(idTab1); await flush(); });
  assert.deepEqual(navigasi.tab.daftar.map((item) => item.id), [idTab2]);
  await act(async () => { navigasi.tabBar.onTutup(idTab2); await flush(); });
  assert.equal(navigasi.tab.daftar.length, 1);
  assert.notEqual(navigasi.tab.aktifId, idTab2);
  assert.equal(navigasi.tampilan, "papan");
  assert.equal((await store.ambil(idDraf1)).isi.pgn, "draft first");
  assert.equal((await store.ambil(idDraf2)).isi.pgn, "draft second");
  await act(async () => { renderer.unmount(); await store.tungguTulis(); });
});

test("independent feature panels retain their local state while another tab is selected", async (t) => {
  pasangDocument(t);
  pasangSession(t);
  const store = buatPenyimpananPekerjaan(adapterMemori());
  await store.init();
  const navigasi = {};
  let renderer;
  await act(async () => { renderer = TestRenderer.create(React.createElement(siapkanAreaKerja(store, navigasi))); await flush(); });
  const tab1 = navigasi.tab.aktifId;
  await act(async () => { navigasi.setTampilan("database"); await flush(); });
  const panel = () => renderer.root.findAll((node) => node.props["data-layar"] === "database");
  assert.equal(panel()[0].props.tabIndex, -1);
  await act(async () => { panel()[0].findByProps({ "data-uji": "database-cari-test" }).props.onChange({ target: { value: "one" } }); });
  await act(async () => { navigasi.setTampilan("papan"); await flush(); });
  assert.equal(panel()[0].props.hidden, true);
  assert.equal(panel()[0].props.tabIndex, -1, "a hidden panel must retain its programmatic focus target");
  await act(async () => { navigasi.tabBar.onTambah(); await flush(); });
  const tab2 = navigasi.tab.aktifId;
  await act(async () => { navigasi.setTampilan("database"); await flush(); });
  assert.equal(panel().length, 2);
  await act(async () => { panel()[1].findByProps({ "data-uji": "database-cari-test" }).props.onChange({ target: { value: "two" } }); });
  await act(async () => { navigasi.setTampilan("papan"); await flush(); });
  await act(async () => { await navigasi.tabBar.onPilih(tab1); await flush(); });
  await act(async () => { navigasi.setTampilan("database"); await flush(); });
  assert.deepEqual(panel().map((item) => [item.props.hidden, item.findByProps({ "data-uji": "database-cari-test" }).props["data-tab-aktif"], item.findByProps({ "data-uji": "database-cari-test" }).props.value]), [
    [false, true, "one"], [true, false, "two"],
  ]);
  await act(async () => { navigasi.setTampilan("papan"); await flush(); });
  await act(async () => { await navigasi.tabBar.onPilih(tab2); await flush(); });
  await act(async () => { navigasi.setTampilan("database"); await flush(); });
  assert.deepEqual(panel().map((item) => [item.props.hidden, item.findByProps({ "data-uji": "database-cari-test" }).props.value]), [
    [true, "one"], [false, "two"],
  ]);
  await act(async () => { navigasi.setTampilan("papan"); await flush(); });
  await act(async () => { navigasi.tabBar.onTutup(tab1); await flush(); });
  assert.equal(panel().length, 1); // closing a tab also releases its cached panels
  assert.equal(panel()[0].findByProps({ "data-uji": "database-cari-test" }).props.value, "two");
  await act(async () => { renderer.unmount(); await store.tungguTulis(); });
});

test("blocked session storage warns while tabs remain usable and recovers after a successful save", async (t) => {
  pasangDocument(t);
  const galat = tangkapGalatDiuji(t, "Gagal menyimpan sesi tab Analisa:");
  const nilai = pasangSession(t);
  let diblokir = true;
  globalThis.sessionStorage = {
    getItem: (key) => nilai.get(key) ?? null,
    setItem(key, value) { if (diblokir) throw new Error("blocked"); nilai.set(key, value); },
  };
  const store = buatPenyimpananPekerjaan(adapterMemori());
  await store.init();
  const navigasi = {};
  let renderer;
  await act(async () => { renderer = TestRenderer.create(React.createElement(siapkanAreaKerja(store, navigasi))); await flush(); });
  assert.equal(navigasi.tab.sesiTersedia, false);
  assert.equal(renderer.root.findAllByProps({ "data-uji": "sesi-tab-gagal" }).length, 1);
  assert.ok(galat.length > 0);
  assert.match(String(galat[0][1]), /blocked/);
  await act(async () => { navigasi.tabBar.onTambah(); await flush(); });
  assert.equal(navigasi.tab.daftar.length, 2);
  diblokir = false;
  await act(async () => { navigasi.tabBar.onTambah(); await flush(); });
  assert.equal(navigasi.tab.daftar.length, 3);
  assert.equal(navigasi.tab.sesiTersedia, true);
  assert.equal(renderer.root.findAllByProps({ "data-uji": "sesi-tab-gagal" }).length, 0);
  assert.equal(JSON.parse(nilai.get(modelTab.KUNCI_SESI_TAB)).daftar.length, 3);
  await act(async () => { renderer.unmount(); await store.tungguTulis(); });
});

test("feature tabs keep independent account selections while sharing deliberate deletions", async (t) => {
  pasangDocument(t);
  pasangSession(t);
  const store = buatPenyimpananPekerjaan(adapterMemori());
  await store.init();
  const navigasi = {};
  let renderer;
  await act(async () => { renderer = TestRenderer.create(React.createElement(siapkanAreaKerja(store, navigasi))); await flush(); });
  const tab1 = navigasi.tab.aktifId;
  const aktif = () => renderer.root.findAllByProps({ "data-uji": "akun-tab-test" }).find((node) => node.props.aktif);
  const akun = (id) => navigasi.tab.daftar.find((tab) => tab.id === id).akun;
  await act(async () => { navigasi.setTampilan("akun"); await flush(); });
  await act(async () => { aktif().props.akunTab[1]({ platform: "chessCom", username: "Alice" }); await flush(); });
  await act(async () => { navigasi.setTampilan("papan"); await flush(); });
  await act(async () => { navigasi.tabBar.onTambah(); await flush(); });
  const tab2 = navigasi.tab.aktifId;
  assert.equal(akun(tab2).username, "Alice"); // a new tab starts from the current selection
  await act(async () => { navigasi.setTampilan("deteksi-engine"); await flush(); });
  await act(async () => { aktif().props.akunTab[1]({ platform: "chessCom", username: "Bob" }); await flush(); });
  assert.equal(akun(tab1).username, "Alice");
  assert.equal(akun(tab2).username, "Bob");
  await act(async () => { navigasi.setTampilan("wawasan"); await flush(); });
  assert.equal(aktif().props.akunTab[0].username, "Bob");
  await act(async () => { navigasi.setTampilan("papan"); await flush(); });
  await act(async () => { await navigasi.tabBar.onPilih(tab1); await flush(); });
  await act(async () => { navigasi.setTampilan("akun"); await flush(); });
  assert.equal(aktif().props.akunTab[0].username, "Alice");
  await act(async () => { aktif().props.onAkunDihapus("chessCom", "alice", { platform: "chessCom", username: "Bob" }); await flush(); });
  assert.equal(akun(tab1).username, "Bob");
  assert.equal(akun(tab2).username, "Bob");
  await act(async () => { renderer.unmount(); await store.tungguTulis(); });
});

test("returning from a feature or the board home restores the selected tab's report", async (t) => {
  const pendengar = pasangDocument(t);
  pasangSession(t, { versi: 1, aktifId: "tab:1", daftar: [
    { id: "tab:1", tampilan: "bermain", laporanId: "laporan:1" },
    { id: "tab:2", tampilan: "papan", laporanId: "laporan:2" },
  ] });
  const store = buatPenyimpananPekerjaan(adapterMemori());
  const fen = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
  const record = (id, nama) => ({
    id, jenis: "laporan", status: "selesai", judul: nama,
    sumber: { format: "fen", string: fen },
    snapshot: { versi: 1, game: [{ fen }], customLine: { moves: [] }, players: [{ name: nama }] },
  });
  store.simpan(record("laporan:1", "first"));
  store.simpan(record("laporan:2", "second"));
  await store.tungguTulis();
  const navigasi = {};
  let renderer;
  await act(async () => { renderer = TestRenderer.create(React.createElement(siapkanAreaKerja(store, navigasi))); await flush(); });
  assert.equal(navigasi.data.pekerjaanId, "laporan:1");
  await act(async () => { await navigasi.tabBar.onPilih("tab:2"); await flush(); });
  await act(async () => { navigasi.setTampilan("database"); await flush(); });
  assert.equal(navigasi.tabBar, null);
  store.tetapkanAktif({ id: "laporan:1", digunakan: true, berjalan: true });
  const escape = () => { for (const fn of pendengar.get("keydown") ?? []) fn({ key: "Escape", defaultPrevented: false }); };
  await act(async () => { escape(); await flush(); });
  assert.equal(navigasi.dialog.open, true);
  assert.equal(navigasi.data.pekerjaanId, "laporan:1");
  await act(async () => { navigasi.dialog.onOpenChange(false); await flush(); });
  assert.equal(navigasi.tampilan, "database");
  await act(async () => { escape(); await flush(); });
  await act(async () => { renderer.root.findByProps({ "data-uji": "pekerjaan-konfirmasi" }).props.onClick(); await flush(); });
  assert.equal(navigasi.tampilan, "bermain");
  assert.equal(navigasi.data.pekerjaanId, "laporan:2");
  assert.equal(navigasi.data.pemulihan.snapshot.players[0].name, "second");
  assert.equal(navigasi.data.rekamAwal, undefined);

  // The home screen is the route back to the hidden tab bar. Reopening the
  // second tab's report must not adopt whichever report another tab displayed.
  store.tetapkanAktif({ id: "laporan:2", digunakan: true, berjalan: false });
  await act(async () => { navigasi.setTampilan("database"); await flush(); });
  await act(async () => { navigasi.setTampilan("papan"); await flush(); });
  await act(async () => { await navigasi.tabBar.onPilih("tab:1"); await flush(); });
  assert.equal(navigasi.data.pekerjaanId, "laporan:1");
  store.tetapkanAktif({ id: "laporan:1", digunakan: true, berjalan: false });
  await act(async () => { await navigasi.tabBar.onPilih("tab:2"); await flush(); });
  assert.equal(navigasi.tampilan, "papan");
  await act(async () => { navigasi.papan.onReport(); await flush(); });
  assert.equal(navigasi.tampilan, "bermain");
  assert.equal(navigasi.data.pekerjaanId, "laporan:2");
  assert.equal(navigasi.data.pemulihan.snapshot.players[0].name, "second");
  assert.deepEqual(navigasi.tab.daftar.map((tab) => tab.laporanId), ["laporan:1", "laporan:2"]);

  const sudahTerpasang = navigasi.data;
  await act(async () => { navigasi.setTampilan("akun"); await flush(); });
  await act(async () => { escape(); await flush(); });
  assert.equal(navigasi.tampilan, "bermain");
  assert.equal(navigasi.data, sudahTerpasang); // the same board stays mounted
  await act(async () => { renderer.unmount(); await store.tungguTulis(); });
});

test("a restored feature tab asks before retrying its interrupted report", async (t) => {
  const pendengar = pasangDocument(t);
  const id = "laporan:terputus";
  pasangSession(t, { versi: 1, aktifId: "tab:akun", daftar: [{ id: "tab:akun", tampilan: "akun", laporanId: id }] });
  const store = buatPenyimpananPekerjaan(adapterMemori());
  store.simpan({ id, jenis: "laporan", status: "terputus", sumber: { format: "pgn", string: "1. e4 *" }, snapshot: null });
  await store.tungguTulis();
  const navigasi = {};
  let renderer;
  await act(async () => { renderer = TestRenderer.create(React.createElement(siapkanAreaKerja(store, navigasi))); await flush(); });
  assert.equal(navigasi.tampilan, "akun");
  assert.ok(!navigasi.tabBar);
  const escape = () => { for (const fn of pendengar.get("keydown") ?? []) fn({ key: "Escape", defaultPrevented: false }); };
  await act(async () => { escape(); await flush(); });
  assert.equal(navigasi.dialog.open, true);
  assert.equal(navigasi.data.pekerjaanId, "laporan:aktif");
  await act(async () => { navigasi.dialog.onOpenChange(false); await flush(); });
  assert.equal(navigasi.tampilan, "akun");
  assert.equal(navigasi.tab.daftar[0].laporanId, id);
  await act(async () => { escape(); await flush(); });
  await act(async () => { renderer.root.findByProps({ "data-uji": "pekerjaan-konfirmasi" }).props.onClick(); await flush(); });
  assert.equal(navigasi.tampilan, "bermain");
  assert.equal(navigasi.data.pekerjaanId, id);
  assert.equal(navigasi.data.rekamAwal.status, "terputus");
  assert.ok(navigasi.tabBar);
  await act(async () => { renderer.unmount(); await store.tungguTulis(); });
});

test("a delayed report lookup from board home cannot override later feature navigation", async (t) => {
  pasangDocument(t);
  const id = "laporan:lambat";
  const fen = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
  pasangSession(t, { versi: 1, aktifId: "tab:home", daftar: [{ id: "tab:home", tampilan: "papan", laporanId: id }] });
  const adapter = adapterMemori();
  const seed = buatPenyimpananPekerjaan(adapter);
  seed.simpan({ id, jenis: "laporan", status: "selesai", sumber: { format: "fen", string: fen }, snapshot: { versi: 1, game: [{ fen }], customLine: { moves: [] } } });
  await seed.tungguTulis();
  const ambil = adapter.ambil;
  adapter.daftar = async () => []; // an orphaned record requires an explicit read
  let lanjut;
  adapter.ambil = (key) => key === id ? new Promise((resolve) => { lanjut = async () => resolve(await ambil(key)); }) : ambil(key);
  const store = buatPenyimpananPekerjaan(adapter);
  const navigasi = {};
  let renderer;
  await act(async () => { renderer = TestRenderer.create(React.createElement(siapkanAreaKerja(store, navigasi))); await flush(); });
  await act(async () => { navigasi.papan.onReport(); await flush(); });
  assert.equal(typeof lanjut, "function");
  await act(async () => { navigasi.setTampilan("database"); await flush(); });
  await act(async () => { await lanjut(); await flush(); });
  assert.equal(navigasi.tampilan, "database");
  assert.equal(navigasi.data.pekerjaanId, "laporan:aktif");
  assert.equal(navigasi.tab.daftar[0].laporanId, id);
  assert.equal(navigasi.dialog.open, false);
  await act(async () => { renderer.unmount(); await store.tungguTulis(); });
});

test("switching report tabs restores the selected snapshot and confirms interruption", async (t) => {
  pasangDocument(t);
  pasangSession(t);
  const store = buatPenyimpananPekerjaan(adapterMemori());
  const fen = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
  const record = (id, nama) => ({
    id, jenis: "laporan", status: "selesai", judul: nama,
    sumber: { format: "fen", string: fen },
    snapshot: { versi: 1, game: [{ fen }], customLine: { moves: [] }, players: [{ name: nama }] },
  });
  store.simpan(record("laporan:1", "first"));
  store.simpan(record("laporan:2", "second"));
  await store.tungguTulis();
  const navigasi = {};
  let renderer;
  await act(async () => { renderer = TestRenderer.create(React.createElement(siapkanAreaKerja(store, navigasi))); await flush(); });
  const tab1 = navigasi.tab.aktifId;
  await act(async () => { navigasi.papan.onBukaPekerjaan({ id: "laporan:1", jenis: "laporan", status: "selesai" }); await flush(); });
  assert.equal(navigasi.data.pemulihan.snapshot.players[0].name, "first");
  await act(async () => { navigasi.tabBar.onTambah(); await flush(); });
  const tab2 = navigasi.tab.aktifId;
  assert.equal(navigasi.tab.daftar[0].laporanId, "laporan:1");
  assert.equal(navigasi.tab.daftar[1].laporanId, null); // a new tab must not inherit the visible report
  await act(async () => { navigasi.papan.onBukaPekerjaan({ id: "laporan:2", jenis: "laporan", status: "selesai" }); await flush(); });
  assert.equal(navigasi.data.pemulihan.snapshot.players[0].name, "second");
  assert.equal(navigasi.tab.daftar[0].laporanId, "laporan:1");
  assert.equal(navigasi.tab.daftar[1].laporanId, "laporan:2");

  store.tetapkanAktif({ id: "laporan:2", digunakan: true, berjalan: true });
  await act(async () => { await navigasi.tabBar.onPilih(tab1); await flush(); });
  assert.equal(navigasi.dialog.open, true);
  assert.equal(navigasi.tab.aktifId, tab2);
  await act(async () => { navigasi.dialog.onOpenChange(false); await flush(); });
  assert.equal(navigasi.tab.aktifId, tab2);
  assert.equal(navigasi.data.pekerjaanId, "laporan:2");
  await act(async () => { await navigasi.tabBar.onPilih(tab1); await flush(); });
  await act(async () => { renderer.root.findByProps({ "data-uji": "pekerjaan-konfirmasi" }).props.onClick(); await flush(); });
  assert.equal(navigasi.tab.aktifId, tab1);
  assert.equal(navigasi.data.pekerjaanId, "laporan:1");
  assert.equal(navigasi.data.pemulihan.snapshot.players[0].name, "first");
  assert.equal((await store.ambil("laporan:2")).judul, "second");
  await act(async () => { renderer.unmount(); await store.tungguTulis(); });
});

test("an interrupted session retains its original tab until the user chooses to retry", async (t) => {
  pasangDocument(t);
  const id = "laporan:terputus";
  pasangSession(t, { versi: 1, aktifId: "tab:lama", daftar: [{ id: "tab:lama", tampilan: "bermain", laporanId: id }] });
  const store = buatPenyimpananPekerjaan(adapterMemori());
  store.simpan({ id, jenis: "laporan", status: "terputus", sumber: { format: "pgn", string: "1. e4 *" }, snapshot: null });
  await store.tungguTulis();
  const navigasi = {};
  let renderer;
  await act(async () => { renderer = TestRenderer.create(React.createElement(siapkanAreaKerja(store, navigasi))); await flush(); await flush(); });
  assert.equal(navigasi.tab.perluPulih, false);
  assert.equal(navigasi.tab.daftar.length, 2);
  assert.equal(navigasi.tab.daftar[0].laporanId, id);
  assert.equal(navigasi.tab.daftar[0].tampilan, "bermain");
  assert.equal(navigasi.tampilan, "papan");
  const tabBaru = navigasi.tab.aktifId;
  await act(async () => { await navigasi.tabBar.onPilih("tab:lama"); await flush(); });
  assert.equal(navigasi.dialog.open, true);
  await act(async () => { navigasi.dialog.onOpenChange(false); await flush(); });
  assert.equal(navigasi.tab.aktifId, tabBaru);
  assert.equal(navigasi.tab.daftar[0].laporanId, id);
  await act(async () => { await navigasi.tabBar.onPilih("tab:lama"); await flush(); });
  await act(async () => { renderer.root.findByProps({ "data-uji": "pekerjaan-konfirmasi" }).props.onClick(); await flush(); });
  assert.equal(navigasi.tab.aktifId, "tab:lama");
  assert.equal(navigasi.data.pekerjaanId, id);
  assert.equal(navigasi.data.rekamAwal.status, "terputus");
  await act(async () => { renderer.unmount(); await store.tungguTulis(); });
});

test("closing an inactive tab cancels its pending report load", async (t) => {
  pasangDocument(t);
  const fen = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
  const id = "laporan:lambat";
  pasangSession(t, { versi: 1, aktifId: "tab:home", daftar: [
    { id: "tab:home", tampilan: "papan" },
    { id: "tab:lambat", tampilan: "bermain", laporanId: id },
  ] });
  const adapter = adapterMemori();
  const seed = buatPenyimpananPekerjaan(adapter);
  seed.simpan({ id, jenis: "laporan", status: "selesai", sumber: { format: "fen", string: fen }, snapshot: { versi: 1, game: [{ fen }], customLine: { moves: [] } } });
  await seed.tungguTulis();
  const ambilAsli = adapter.ambil;
  let lanjut;
  adapter.ambil = (key) => key === id ? new Promise((resolve) => { lanjut = async () => resolve(await ambilAsli(key)); }) : ambilAsli(key);
  const store = buatPenyimpananPekerjaan(adapter);
  await store.init();
  const navigasi = {};
  let renderer;
  await act(async () => { renderer = TestRenderer.create(React.createElement(siapkanAreaKerja(store, navigasi))); await flush(); });
  await act(async () => { navigasi.tabBar.onPilih("tab:lambat"); await flush(); });
  assert.equal(typeof lanjut, "function");
  await act(async () => { navigasi.tabBar.onTutup("tab:lambat"); await flush(); });
  await act(async () => { await lanjut(); await flush(); });
  assert.deepEqual(navigasi.tab.daftar.map((tab) => tab.id), ["tab:home"]);
  assert.equal(navigasi.tab.aktifId, "tab:home");
  assert.equal(navigasi.tampilan, "papan");
  assert.equal(navigasi.data.pekerjaanId, "laporan:aktif");
  await act(async () => { renderer.unmount(); await store.tungguTulis(); });
});

test("a completed session report restores its snapshot without requesting a new analysis", async (t) => {
  pasangDocument(t);
  const id = "laporan:selesai";
  const fen = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
  pasangSession(t, { versi: 1, aktifId: "tab:laporan", daftar: [{ id: "tab:laporan", tampilan: "bermain", laporanId: id }] });
  const store = buatPenyimpananPekerjaan(adapterMemori());
  store.simpan({ id, jenis: "laporan", status: "selesai", sumber: { format: "fen", string: fen }, snapshot: { versi: 1, game: [{ fen }], customLine: { moves: [] } } });
  await store.tungguTulis();
  const navigasi = {};
  let renderer;
  await act(async () => { renderer = TestRenderer.create(React.createElement(siapkanAreaKerja(store, navigasi))); await flush(); await flush(); });
  assert.equal(navigasi.tab.perluPulih, false);
  assert.equal(navigasi.tab.daftar.length, 1);
  assert.equal(navigasi.tab.aktifId, "tab:laporan");
  assert.equal(navigasi.data.pekerjaanId, id);
  assert.equal(navigasi.data.pemulihan.snapshot.game[0].fen, fen);
  assert.equal(navigasi.data.rekamAwal, undefined);
  await act(async () => { renderer.unmount(); await store.tungguTulis(); });
});

test("workspace supplies saved labels while a session report is still loading", async (t) => {
  pasangDocument(t);
  const id = "laporan:pulih-lambat";
  const fen = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
  pasangSession(t, { versi: 1, aktifId: "tab:laporan", daftar: [{ id: "tab:laporan", tampilan: "bermain", laporanId: id }] });
  const adapter = adapterMemori();
  const seed = buatPenyimpananPekerjaan(adapter);
  seed.simpan({ id, jenis: "laporan", status: "selesai", sumber: { format: "fen", string: fen }, snapshot: { versi: 1, game: [{ fen }], customLine: { moves: [] } } });
  await seed.tungguTulis();
  const ambilAsli = adapter.ambil;
  let lanjut;
  let mulaiBaca = false;
  const tunggu = new Promise((resolve) => { lanjut = resolve; });
  t.after(() => lanjut());
  adapter.ambil = async (key) => {
    if (key === id) { mulaiBaca = true; await tunggu; }
    return ambilAsli(key);
  };
  const store = buatPenyimpananPekerjaan(adapter);
  const navigasi = {};
  let renderer;
  await act(async () => { renderer = TestRenderer.create(React.createElement(siapkanAreaKerja(store, navigasi))); await flush(); });
  assert.equal(mulaiBaca, true);
  assert.equal(navigasi.tab.perluPulih, true);
  assert.equal(navigasi.tabBar.sibuk, true);
  assert.equal(navigasi.tabBar.tampilanAktif, null);
  assert.equal(navigasi.tabBar.daftar[0].laporanId, id);

  await act(async () => { lanjut(); await flush(); await flush(); });
  assert.equal(navigasi.tab.perluPulih, false);
  assert.equal(navigasi.tabBar.sibuk, false);
  assert.equal(navigasi.tabBar.tampilanAktif, "bermain");
  await act(async () => { renderer.unmount(); await store.tungguTulis(); });
});

test("an unreadable session report is not replaced or overwritten by an empty board", async (t) => {
  pasangDocument(t);
  const galat = tangkapGalatDiuji(t, "Gagal membaca pekerjaan Analisa:");
  const id = "laporan:berharga";
  pasangSession(t, { versi: 1, aktifId: "tab:berharga", daftar: [{ id: "tab:berharga", tampilan: "bermain", laporanId: id }] });
  const adapter = adapterMemori();
  const seed = buatPenyimpananPekerjaan(adapter);
  seed.simpan({ id, jenis: "laporan", status: "selesai", sumber: { format: "pgn", string: "1. e4 *" }, snapshot: null });
  await seed.tungguTulis();
  const ambilAsli = adapter.ambil;
  adapter.ambil = async () => { throw new Error("blocked"); };
  const store = buatPenyimpananPekerjaan(adapter);
  const navigasi = {};
  let renderer;
  await act(async () => { renderer = TestRenderer.create(React.createElement(siapkanAreaKerja(store, navigasi))); await flush(); await flush(); });
  assert.equal(store.snapshot().tersedia, false);
  assert.ok(galat.length > 0);
  assert.match(String(galat[0][1]), /blocked/);
  assert.equal(navigasi.tab.daftar.length, 2);
  assert.equal(navigasi.tab.daftar[0].id, "tab:berharga");
  assert.equal(navigasi.tab.daftar[0].laporanId, id);
  assert.equal(navigasi.tab.daftar[0].tampilan, "bermain");
  assert.notEqual(navigasi.tab.aktifId, "tab:berharga");
  assert.equal(navigasi.data.pekerjaanId, "laporan:aktif");
  await act(async () => { renderer.unmount(); await store.tungguTulis(); });
  assert.equal((await ambilAsli(id)).sumber.string, "1. e4 *");
});

test("a report without list metadata is read before deciding that it is an empty board", async (t) => {
  pasangDocument(t);
  const id = "laporan:orphan";
  const fen = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
  pasangSession(t, { versi: 1, aktifId: "tab:home", daftar: [
    { id: "tab:home", tampilan: "papan" },
    { id: "tab:orphan", tampilan: "bermain", laporanId: id },
  ] });
  const record = { id, jenis: "laporan", status: "selesai", sumber: { format: "fen", string: fen }, snapshot: { versi: 1, game: [{ fen }], customLine: { moves: [] } } };
  const adapter = { ...adapterMemori(), async daftar() { return []; }, async ambil(key) { return key === id ? structuredClone(record) : null; } };
  const store = buatPenyimpananPekerjaan(adapter);
  const navigasi = {};
  let renderer;
  await act(async () => { renderer = TestRenderer.create(React.createElement(siapkanAreaKerja(store, navigasi))); await flush(); });
  await act(async () => { await navigasi.tabBar.onPilih("tab:orphan"); await flush(); });
  assert.equal(navigasi.tab.aktifId, "tab:orphan");
  assert.equal(navigasi.data.pekerjaanId, id);
  assert.equal(navigasi.data.pemulihan.snapshot.game[0].fen, fen);
  await act(async () => { renderer.unmount(); await store.tungguTulis(); });
});

test("a PGN handoff keeps the saved tabs and opens a fresh one", async (t) => {
  pasangDocument(t);
  pasangSession(t, { versi: 1, aktifId: "tab:lama", daftar: [{ id: "tab:lama", tampilan: "akun" }] });
  const store = buatPenyimpananPekerjaan(adapterMemori());
  const navigasi = { adaTitipan: true };
  let renderer;
  await act(async () => { renderer = TestRenderer.create(React.createElement(siapkanAreaKerja(store, navigasi))); await flush(); });
  assert.equal(navigasi.tab.perluPulih, false);
  assert.equal(navigasi.tab.daftar.length, 2);
  assert.equal(navigasi.tab.daftar[0].id, "tab:lama");
  // Akun bukan identitas tab: tab lama tetap tab Papan, layar Akun diingat terpisah.
  assert.equal(navigasi.tab.daftar[0].tampilan, "papan");
  assert.equal(navigasi.tab.daftar[0].layarSamping, "akun");
  assert.notEqual(navigasi.tab.aktifId, "tab:lama");
  assert.equal(navigasi.tab.daftar[1].tampilan, "papan");
  await act(async () => { renderer.unmount(); await store.tungguTulis(); });
});

test("a late report read cannot undo a newer tab selection", async (t) => {
  pasangDocument(t);
  const fen = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
  const id = "laporan:lambat";
  pasangSession(t, { versi: 1, aktifId: "tab:home", daftar: [
    { id: "tab:home", tampilan: "papan" },
    { id: "tab:lambat", tampilan: "bermain", laporanId: id },
    { id: "tab:akun", tampilan: "akun" },
  ] });
  const adapter = adapterMemori();
  const seed = buatPenyimpananPekerjaan(adapter);
  seed.simpan({ id, jenis: "laporan", status: "selesai", sumber: { format: "fen", string: fen }, snapshot: { versi: 1, game: [{ fen }], customLine: { moves: [] } } });
  await seed.tungguTulis();
  const ambilAsli = adapter.ambil;
  let lanjut;
  adapter.ambil = (key) => key === id ? new Promise((resolve) => { lanjut = async () => resolve(await ambilAsli(key)); }) : ambilAsli(key);
  const store = buatPenyimpananPekerjaan(adapter);
  await store.init();
  const navigasi = {};
  let renderer;
  await act(async () => { renderer = TestRenderer.create(React.createElement(siapkanAreaKerja(store, navigasi))); await flush(); });
  await act(async () => { navigasi.tabBar.onPilih("tab:lambat"); await flush(); });
  assert.equal(typeof lanjut, "function");
  await act(async () => { await navigasi.tabBar.onPilih("tab:akun"); await flush(); });
  await act(async () => { await lanjut(); await flush(); });
  assert.equal(navigasi.tab.aktifId, "tab:akun");
  assert.equal(navigasi.tampilan, "akun");
  assert.equal(navigasi.data.pekerjaanId, "laporan:aktif");
  assert.equal(navigasi.dialog.open, false);
  assert.equal(navigasi.tab.daftar[1].laporanId, id);
  await act(async () => { renderer.unmount(); await store.tungguTulis(); });
});

test("sidebar screens preserve and return to the selected report tab without reloading its board", async (t) => {
  pasangDocument(t);
  const nilai = pasangSession(t, { versi: 1, aktifId: "tab:report", daftar: [
    { id: "tab:report", tampilan: "bermain", laporanId: "laporan:1" },
  ] });
  const fen = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
  const store = buatPenyimpananPekerjaan(adapterMemori());
  store.simpan({
    id: "laporan:1", jenis: "laporan", status: "selesai", judul: "Alice vs Bob",
    sumber: { format: "fen", string: fen },
    snapshot: { versi: 1, game: [{ fen }], customLine: { moves: [] } },
  });
  await store.tungguTulis();
  const navigasi = {};
  let renderer;
  await act(async () => { renderer = TestRenderer.create(React.createElement(siapkanAreaKerja(store, navigasi))); await flush(); await flush(); });
  const laporan = navigasi.data;
  const renderAwal = navigasi.gameRenders;
  assert.equal(navigasi.tampilan, "bermain");

  for (const fitur of ["pengaturan", "database", "engine", "akun"]) {
    await act(async () => { navigasi.setTampilan(fitur); await flush(); });
    assert.equal(navigasi.tab.daftar[0].tampilanPapan, "bermain");
    assert.equal(JSON.parse(nilai.get(modelTab.KUNCI_SESI_TAB)).daftar[0].tampilanPapan, "bermain");
    await act(async () => { await navigasi.tab.bukaPapan(); await flush(); });
    assert.equal(navigasi.tampilan, "bermain", fitur);
    assert.equal(navigasi.tab.aktifId, "tab:report");
    assert.equal(navigasi.tab.daftar[0].tampilan, "bermain");
    assert.equal(navigasi.tab.daftar[0].laporanId, "laporan:1");
    assert.equal(navigasi.data, laporan, "the existing board data must not be reloaded");
    assert.equal(navigasi.gameRenders, renderAwal);
    assert.equal(navigasi.gameMounts, 1);
  }
  await act(async () => { renderer.unmount(); await store.tungguTulis(); });
});

test("opening a sidebar screen keeps a Teka-Teki tab's identity and its mode", async (t) => {
  pasangDocument(t);
  const nilai = pasangSession(t, { versi: 1, aktifId: "tab:soal", daftar: [
    { id: "tab:soal", tampilan: "papan", modeTekaTeki: "rating" },
  ] });
  const store = buatPenyimpananPekerjaan(adapterMemori());
  const navigasi = {};
  let renderer;
  await act(async () => { renderer = TestRenderer.create(React.createElement(siapkanAreaKerja(store, navigasi))); await flush(); });
  await act(async () => { navigasi.papan.onTekaTeki(); await flush(); });
  assert.equal(navigasi.tampilan, "teka-teki");
  assert.equal(navigasi.tab.daftar[0].tampilan, "teka-teki");
  assert.equal(navigasi.tab.daftar[0].modeTekaTeki, "rating");

  // Akun, Database, Engine, dan Pengaturan tampil di luar sistem tab: tab tetap
  // memegang fitur Papan yang sama (Soal Rating), hanya layarnya yang berganti.
  for (const layar of ["akun", "database", "engine", "pengaturan"]) {
    await act(async () => { navigasi.setTampilan(layar); await flush(); });
    assert.equal(navigasi.tampilan, layar);
    assert.equal(navigasi.tab.daftar[0].tampilan, "teka-teki", `${layar} bukan identitas tab`);
    assert.equal(navigasi.tab.daftar[0].tampilanPapan, "teka-teki");
    assert.equal(navigasi.tab.daftar[0].modeTekaTeki, "rating");
    const tersimpan = JSON.parse(nilai.get(modelTab.KUNCI_SESI_TAB)).daftar[0];
    assert.equal(tersimpan.tampilan, "teka-teki");
    assert.equal(tersimpan.layarSamping, layar);
    assert.equal(tersimpan.modeTekaTeki, "rating");
  }

  // Kembali ke Papan membuka Teka-Teki dengan mode yang sama, di tab yang sama.
  await act(async () => { await navigasi.tab.bukaPapan(); await flush(); });
  assert.equal(navigasi.tampilan, "teka-teki");
  assert.equal(navigasi.tab.aktifId, "tab:soal");
  assert.equal(navigasi.tabBar.tampilanAktif, "teka-teki");
  assert.equal(navigasi.tab.daftar[0].tampilan, "teka-teki");
  assert.equal(navigasi.tab.daftar[0].layarSamping, null);
  assert.equal(navigasi.tab.daftar[0].modeTekaTeki, "rating");
  await act(async () => { renderer.unmount(); await store.tungguTulis(); });
});

test("a report tab returns after reload while settings is open", async (t) => {
  pasangDocument(t);
  const nilai = pasangSession(t, { versi: 1, aktifId: "tab:report", daftar: [
    { id: "tab:report", tampilan: "bermain", laporanId: "laporan:1" },
  ] });
  const fen = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
  const store = buatPenyimpananPekerjaan(adapterMemori());
  store.simpan({
    id: "laporan:1", jenis: "laporan", status: "selesai",
    sumber: { format: "fen", string: fen },
    snapshot: { versi: 1, game: [{ fen }], customLine: { moves: [] }, players: [{ name: "Alice" }] },
  });
  await store.tungguTulis();
  let navigasi = {};
  let renderer;
  await act(async () => { renderer = TestRenderer.create(React.createElement(siapkanAreaKerja(store, navigasi))); await flush(); await flush(); });
  await act(async () => { navigasi.setTampilan("pengaturan"); await flush(); });
  assert.equal(JSON.parse(nilai.get(modelTab.KUNCI_SESI_TAB)).daftar[0].tampilanPapan, "bermain");
  await act(async () => { renderer.unmount(); await store.tungguTulis(); });

  navigasi = {};
  await act(async () => { renderer = TestRenderer.create(React.createElement(siapkanAreaKerja(store, navigasi))); await flush(); await flush(); });
  assert.equal(navigasi.tampilan, "pengaturan");
  assert.equal(navigasi.data.pekerjaanId, "laporan:aktif"); // not yet restored while the feature is visible
  await act(async () => { await navigasi.tab.bukaPapan(); await flush(); await flush(); });
  assert.equal(navigasi.tampilan, "bermain");
  assert.equal(navigasi.tab.aktifId, "tab:report");
  assert.equal(navigasi.data.pekerjaanId, "laporan:1");
  assert.equal(navigasi.data.pemulihan.snapshot.players[0].name, "Alice");
  assert.equal(navigasi.data.rekamAwal, undefined);
  await act(async () => { renderer.unmount(); await store.tungguTulis(); });
});

test("returning to a new board tab does not replace a separate report tab", async (t) => {
  pasangDocument(t);
  pasangSession(t, { versi: 1, aktifId: "tab:report", daftar: [
    { id: "tab:report", tampilan: "bermain", laporanId: "laporan:1" },
  ] });
  const fen = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
  const store = buatPenyimpananPekerjaan(adapterMemori());
  store.simpan({ id: "laporan:1", jenis: "laporan", status: "selesai", sumber: { format: "fen", string: fen }, snapshot: { versi: 1, game: [{ fen }], customLine: { moves: [] } } });
  await store.tungguTulis();
  const navigasi = {};
  let renderer;
  await act(async () => { renderer = TestRenderer.create(React.createElement(siapkanAreaKerja(store, navigasi))); await flush(); await flush(); });
  await act(async () => { navigasi.tabBar.onTambah(); await flush(); });
  const tabHome = navigasi.tab.aktifId;
  assert.equal(navigasi.tampilan, "papan");
  await act(async () => { navigasi.setTampilan("pengaturan"); await flush(); });
  await act(async () => { await navigasi.tab.bukaPapan(); await flush(); });
  assert.equal(navigasi.tampilan, "papan");
  assert.equal(navigasi.tab.aktifId, tabHome);
  assert.deepEqual(navigasi.tab.daftar.map((tab) => tab.tampilan), ["bermain", "papan"]);

  await act(async () => { await navigasi.tabBar.onPilih("tab:report"); await flush(); });
  await act(async () => { navigasi.setTampilan("pengaturan"); await flush(); });
  await act(async () => { await navigasi.tab.bukaPapan(); await flush(); });
  assert.equal(navigasi.tampilan, "bermain");
  assert.equal(navigasi.tab.aktifId, "tab:report");
  assert.deepEqual(navigasi.tab.daftar.map((tab) => tab.tampilan), ["bermain", "papan"]);

  // Papan still offers its dashboard when already viewing a report, without
  // turning the report itself into a new tab.
  await act(async () => { await navigasi.tab.bukaPapan(); await flush(); });
  assert.equal(navigasi.tampilan, "papan");
  assert.equal(navigasi.tab.aktifId, tabHome);
  assert.deepEqual(navigasi.tab.daftar.map((tab) => tab.tampilan), ["bermain", "papan"]);
  await act(async () => { renderer.unmount(); await store.tungguTulis(); });
});

test("returning to an interrupted report still asks before reanalysis", async (t) => {
  pasangDocument(t);
  const id = "laporan:terputus";
  pasangSession(t, { versi: 1, aktifId: "tab:report", daftar: [
    { id: "tab:report", tampilan: "pengaturan", tampilanPapan: "bermain", laporanId: id },
  ] });
  const store = buatPenyimpananPekerjaan(adapterMemori());
  store.simpan({ id, jenis: "laporan", status: "terputus", sumber: { format: "pgn", string: "1. e4 *" }, snapshot: null });
  await store.tungguTulis();
  const navigasi = {};
  let renderer;
  await act(async () => { renderer = TestRenderer.create(React.createElement(siapkanAreaKerja(store, navigasi))); await flush(); await flush(); });
  assert.equal(navigasi.tampilan, "pengaturan");
  await act(async () => { await navigasi.tab.bukaPapan(); await flush(); });
  assert.equal(navigasi.dialog.open, true);
  assert.equal(navigasi.tampilan, "pengaturan");
  assert.equal(navigasi.data.pekerjaanId, "laporan:aktif");
  await act(async () => { navigasi.dialog.onOpenChange(false); await flush(); });
  assert.equal(navigasi.tab.daftar[0].laporanId, id);
  assert.equal(navigasi.tab.daftar[0].tampilanPapan, "bermain");
  await act(async () => { await navigasi.tab.bukaPapan(); await flush(); });
  await act(async () => { renderer.root.findByProps({ "data-uji": "pekerjaan-konfirmasi" }).props.onClick(); await flush(); });
  assert.equal(navigasi.tampilan, "bermain");
  assert.equal(navigasi.data.pekerjaanId, id);
  assert.equal(navigasi.data.rekamAwal.status, "terputus");
  await act(async () => { renderer.unmount(); await store.tungguTulis(); });
});

test("a late report lookup from sidebar navigation cannot undo a newer screen choice", async (t) => {
  pasangDocument(t);
  const id = "laporan:lambat";
  const fen = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
  pasangSession(t, { versi: 1, aktifId: "tab:report", daftar: [
    { id: "tab:report", tampilan: "pengaturan", tampilanPapan: "bermain", laporanId: id },
  ] });
  const adapter = adapterMemori();
  const seed = buatPenyimpananPekerjaan(adapter);
  seed.simpan({ id, jenis: "laporan", status: "selesai", sumber: { format: "fen", string: fen }, snapshot: { versi: 1, game: [{ fen }], customLine: { moves: [] } } });
  await seed.tungguTulis();
  const ambil = adapter.ambil;
  adapter.daftar = async () => [];
  let lanjut;
  adapter.ambil = (key) => key === id ? new Promise((resolve) => { lanjut = async () => resolve(await ambil(key)); }) : ambil(key);
  const store = buatPenyimpananPekerjaan(adapter);
  const navigasi = {};
  let renderer;
  await act(async () => { renderer = TestRenderer.create(React.createElement(siapkanAreaKerja(store, navigasi))); await flush(); });
  await act(async () => { void navigasi.tab.bukaPapan(); await flush(); });
  assert.equal(typeof lanjut, "function");
  await act(async () => { navigasi.setTampilan("database"); await flush(); });
  await act(async () => { await lanjut(); await flush(); });
  assert.equal(navigasi.tampilan, "database");
  assert.equal(navigasi.data.pekerjaanId, "laporan:aktif");
  assert.equal(navigasi.tab.daftar[0].laporanId, id);
  assert.equal(navigasi.tab.daftar[0].tampilanPapan, "bermain");
  assert.equal(navigasi.dialog.open, false);
  await act(async () => { renderer.unmount(); await store.tungguTulis(); });
});

test("a pending import request is canceled when leaving and returning to the same screen", async (t) => {
  pasangDocument(t);
  pasangSession(t);
  const adapter = adapterMemori();
  let lanjut;
  adapter.daftar = () => new Promise((resolve) => { lanjut = () => resolve([]); });
  const store = buatPenyimpananPekerjaan(adapter);
  const navigasi = {};
  let renderer;
  await act(async () => { renderer = TestRenderer.create(React.createElement(siapkanAreaKerja(store, navigasi))); await flush(); });
  let permintaan;
  await act(async () => { permintaan = navigasi.tab.bukaImpor(); await flush(); });
  assert.equal(typeof lanjut, "function");
  await act(async () => { navigasi.setTampilan("database"); await flush(); });
  await act(async () => { navigasi.setTampilan("papan"); await flush(); });
  await act(async () => { lanjut(); await flush(); });
  assert.equal(await permintaan, false);
  assert.equal(navigasi.tampilan, "papan");
  assert.equal(navigasi.tab.daftar[0].drafId, null);
  await act(async () => { renderer.unmount(); await store.tungguTulis(); });
});


test("X releases the report but switching tabs and side navigation retains it", async (t) => {
  pasangDocument(t);
  pasangSession(t, { versi: 1, aktifId: "tab:report", daftar: [
    { id: "tab:report", tampilan: "bermain", laporanId: "laporan:1" },
  ] });
  const fen = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
  const store = buatPenyimpananPekerjaan(adapterMemori());
  store.simpan({ id: "laporan:1", jenis: "laporan", status: "selesai", sumber: { format: "fen", string: fen }, snapshot: { versi: 1, game: [{ fen }], customLine: { moves: [] } } });
  await store.tungguTulis();
  const navigasi = {};
  let renderer;
  await act(async () => { renderer = TestRenderer.create(React.createElement(siapkanAreaKerja(store, navigasi))); await flush(); await flush(); });
  const laporan = navigasi.data;
  await act(async () => { navigasi.setTampilan("pengaturan"); await flush(); });
  await act(async () => { await navigasi.tab.bukaPapan(); await flush(); });
  assert.strictEqual(navigasi.data, laporan);
  await act(async () => { navigasi.tabBar.onTambah(); await flush(); });
  const home = navigasi.tab.aktifId;
  assert.strictEqual(navigasi.data, laporan);
  await act(async () => { navigasi.tabBar.onTutup("tab:report"); await flush(); });
  assert.equal(navigasi.tab.aktifId, home);
  assert.equal(navigasi.data.string, "");
  assert.equal(navigasi.data.awalPekerjaan, true);
  assert.notEqual(navigasi.data.pekerjaanId, "laporan:1");
  await act(async () => { await navigasi.papan.onReport(); await flush(); await flush(); });
  assert.equal(navigasi.tampilan, "bermain");
  assert.equal(navigasi.data.string, "");
  assert.notEqual(navigasi.data.pekerjaanId, "laporan:1");
  assert.ok(await store.ambil("laporan:1")); // Closing is not deleting history.
  await act(async () => { navigasi.tabBar.onTutup(navigasi.tab.aktifId); await flush(); });
  assert.equal(navigasi.tampilan, "papan");
  assert.equal(navigasi.data.awalPekerjaan, true);
  await act(async () => renderer.unmount());
});
