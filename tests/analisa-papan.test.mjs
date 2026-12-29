import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { runInThisContext } from "node:vm";
import React from "react";
import TestRenderer from "react-test-renderer";
import ts from "typescript";
import { analisa as indonesia } from "../src/lib/terjemahan/id/analisa.js";
import { analisa as english } from "../src/lib/terjemahan/en/analisa.js";
import { daftarRiwayat, KUNCI_FITUR } from "../src/halaman/Analisa/riwayatFitur.js";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const SelectDaftar = buatPemuatJsx({ "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children } }, { "lucide-react": createRequire(import.meta.url)("lucide-react") })("src/components/ui/SelectDaftar.jsx").default;

const svgPusat = buatPemuatJsx({ "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children } })("src/components/svg/index.js");

// Node's test runner cannot import JSX directly. Compile the two UI components
// and substitute only the storage/i18n boundaries.
const nodeRequire = createRequire(import.meta.url);
const TautanUji = React.forwardRef(function TautanUji(props, ref) {
  return React.createElement("a", { ...props, ref });
});

function compile(path, dependencies, exportName = "default") {
  const filename = new URL(path, import.meta.url);
  const source = readFileSync(filename, "utf8");
  const compiled = ts.transpileModule(source, {
    fileName: filename.pathname,
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const factory = runInThisContext(`(function (require, module, exports) {\n${compiled}\n})`);
  const compiledModule = { exports: {} };
  factory((id) => {
    if (id === "react" || id === "react/jsx-runtime" || id === "lucide-react") return nodeRequire(id);
    if (id in dependencies) return dependencies[id];
    throw new Error(`Unexpected dashboard dependency: ${id}`);
  }, compiledModule, compiledModule.exports);
  return compiledModule.exports[exportName];
}

function renderPapan(dictionary, handlers = {}, work = { siap: true, tersedia: true, menyimpan: false, daftar: [], aktif: {} }) {
  const translate = (key) => key.split(".").reduce((value, part) => value?.[part], { analisa: dictionary }) ?? key;
  const i18n = { useI18n: () => ({ t: translate, bahasa: dictionary === english ? "en" : "id" }) };
  const Daftar = compile("../src/halaman/Analisa/komponen/nav/daftarPekerjaan.jsx", {
    "../../../../lib/i18n.jsx": i18n,
    "../../../../modul/pekerjaan/index.js": { daftarRiwayat, KUNCI_FITUR, usePekerjaan: () => work },
  });
  // Kartu mode latihan dan daftar modenya milik fitur TekaTeki; di sini
  // keduanya diganti tiruan supaya tes beranda tidak ikut menguji fitur lain.
  const KartuMode = ({ kunci, judul, labelTombol, segera, beta, onClick, labelSegera, labelBeta }) =>
    React.createElement(
      "div",
      { "data-uji": `teka-kartu-${kunci}` },
      segera || beta ? React.createElement("span", null, segera ? labelSegera : labelBeta) : null,
      React.createElement("h3", null, judul),
      React.createElement("button", { type: "button", "data-uji": `teka-tombol-${kunci}`, disabled: segera, onClick }, labelTombol),
    );
  const MODE_TEKA_TEKI = [
    { kunci: "review", ikon: "review", segera: false, sumber: "skakmat" },
    { kunci: "rating", ikon: "rating", segera: true, tahap: 2 },
    { kunci: "kilat", ikon: "kilat", segera: true, tahap: 3 },
  ];
  const Papan = compile("../src/halaman/Analisa/komponen/nav/layarPapan.jsx", {
    "../../../../components/ui/index.js": { PanelLayar: ({ children }) => React.createElement("section", null, children) },
    "./daftarPekerjaan.jsx": { default: Daftar },
    "../../../TekaTeki/komponen/kartuModeTekaTeki.jsx": { default: KartuMode },
    "../../../TekaTeki/logika/modeTekaTeki.js": {
      MODE_TEKA_TEKI,
      adaModeSiap: (daftar = MODE_TEKA_TEKI) => daftar.some((m) => !m.segera),
      KUNCI_GRUP_TEKA_TEKI: {
        judul: "analisa.papan.grup.tekaTeki.judul",
        deskripsi: "analisa.papan.grup.tekaTeki.deskripsi",
      },
    },
    "../../../../lib/i18n.jsx": i18n,
  });
  return TestRenderer.create(React.createElement(Papan, handlers));
}

function renderNav(dictionary, penyimpanan = { bacaBoolean: (_key, fallback) => fallback, tulisBoolean: () => {} }, onTampilan = () => {}, onBukaPapan = () => {}, tampilan = "papan", onBahasa = () => {}) {
  const translate = (key) => key.split(".").reduce((value, part) => value?.[part], { analisa: dictionary }) ?? key;
  const svg = { default: () => React.createElement("svg") };
  const Nav = compile("../src/halaman/Analisa/komponen/nav/nav.jsx", {
    "next/link": { default: TautanUji },
    "../../../../lib/repo.js": { URL_REPO: "https://github.com/Delta-Polder-Indonesia/Maestro-Chess" },
    "../svg/github.jsx": svg,
    "../svg/license.jsx": svg,
    "../../../../components/ui/index.js": { SelectDaftar },
    "../../../../components/svg/index.js": { Profile: svg.default, IkonBahasa: svgPusat.IkonBahasa, IkonBantuan: svgPusat.IkonBantuan },
    "../../../../modul/sesi/analisa.js": { TAMPILAN_ANALISA: { PAPAN: "papan", BERMAIN: "bermain", AKUN: "akun", FILE: "file", BASIS_DATA: "database", ENGINE: "engine", IMPOR: "impor", DETEKSI_ENGINE: "deteksi-engine", WAWASAN: "wawasan", PENGATURAN: "pengaturan", BANTUAN: "bantuan" } },
    "../../../../modul/sesi/papan.js": { useTampilan: () => [tampilan, onTampilan] },
    "@/modul/sesi/index.js": { useTabKerja: () => ({ bukaImpor() {}, bukaPapan: onBukaPapan, perluPulih: false }) },
    "../../../../lib/i18n.jsx": { useI18n: () => ({ t: translate, bahasa: dictionary === english ? "en" : "id", setBahasa: onBahasa }) },
    "../../../../components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children },
    "../../konstanta.js": { navTop: 516 },
    "../../../../modul/sesi/preferensi.js": penyimpanan,
  });
  return TestRenderer.create(React.createElement(Nav));
}

function byTestId(renderer, id) {
  return renderer.root.find((node) => node.props["data-uji"] === id);
}

function item(renderer, id) {
  return renderer.root.find((node) => node.props["data-pekerjaan-id"] === id);
}

function text(node) {
  return node.children.map((child) => typeof child === "string" ? child : text(child)).join(" ");
}

function description(row, button) {
  const id = button.props["aria-describedby"];
  assert.ok(id, "the detailed information must describe its button");
  const matches = row.findAll((node) => node.props.id === id);
  assert.equal(matches.length, 1);
  return matches[0];
}

test("navigation wordmark keeps the visible brand in its accessible name in both languages", () => {
  for (const [dictionary, name] of [[indonesia, "Maestro Chess — Beranda"], [english, "Maestro Chess — Home"]]) {
    const renderer = renderNav(dictionary);
    const link = renderer.root.findAllByType("a").find((node) => node.props.href === "/");
    assert.ok(link);
    assert.equal(link.props["aria-label"], name);
    assert.match(text(link), /Maestro\s+Chess/);
    assert.match(link.findByType("span").props.className, /hidden navTop:block/);
    TestRenderer.act(() => byTestId(renderer, "nav-tutup").props.onClick());
    assert.equal(link.props["aria-label"], name);
    assert.ok(link.props.className.split(/\s+/).includes("hidden"), "mobile hides the empty link even when the sidebar is pinned open");
    assert.ok(link.props.className.split(/\s+/).includes("navTop:flex"), "desktop expanded sidebar retains its home link");
    assert.ok(!link.props.className.split(/\s+/).includes("flex"));
    TestRenderer.act(() => byTestId(renderer, "nav-tutup").props.onClick());
    assert.ok(link.props.className.split(/\s+/).includes("hidden"));
    assert.ok(!link.props.className.split(/\s+/).includes("navTop:flex"), "collapsed desktop sidebar has no empty link");
    assert.match(byTestId(renderer, "nav-papan").props.className, /min-h-10/);
    renderer.unmount();
  }
});

test("navigation starts collapsed and saves the user's choice with clear toggle labels in both languages", () => {
  for (const [dictionary, tutup, buka] of [
    [indonesia, "Perkecil bilah navigasi", "Perluas bilah navigasi"],
    [english, "Collapse navigation", "Expand navigation"],
  ]) {
    // Tanpa pilihan tersimpan (`null`), nav WAJIB mulai menciut: membuka bilah
    // adalah tindakan pengguna, bukan keadaan awal halaman.
    let tersimpan = null;
    const storage = {
      bacaBoolean: (_key, fallback) => tersimpan ?? fallback,
      tulisBoolean: (key, value) => { assert.equal(key, "navTerbuka"); tersimpan = value; },
    };
    let renderer;
    TestRenderer.act(() => { renderer = renderNav(dictionary, storage); });
    const toggle = () => byTestId(renderer, "nav-tutup");
    // Merender halaman TIDAK boleh menulis apa pun: kalau menulis, pengunjung
    // yang belum memilih akan tercatat "memilih" dan bilah melebar selamanya.
    assert.equal(tersimpan, null, "mount must not persist a choice the user never made");
    assert.equal(toggle().props["aria-expanded"], false, "fresh visit starts collapsed");
    assert.equal(toggle().props["aria-label"], buka);
    assert.match(byTestId(renderer, "nav-akun").props.className, /navTop:gap-0/);
    assert.match(byTestId(renderer, "nav-akun").props.className, /navTop:px-\[7px\]/);

    TestRenderer.act(() => { toggle().props.onClick(); });
    assert.equal(toggle().props["aria-expanded"], true);
    assert.equal(toggle().props["aria-label"], tutup);
    assert.equal(tersimpan, true);

    TestRenderer.act(() => { renderer.unmount(); renderer = renderNav(dictionary, storage); });
    assert.equal(toggle().props["aria-expanded"], true, "the expanded choice survives remount");
    TestRenderer.act(() => { toggle().props.onClick(); });
    assert.equal(toggle().props["aria-expanded"], false);
    assert.equal(tersimpan, false);
    // Tiga klik dari keadaan tertutup: buka → tutup → buka.
    TestRenderer.act(() => { toggle().props.onClick(); toggle().props.onClick(); toggle().props.onClick(); });
    assert.equal(toggle().props["aria-expanded"], true, "batched clicks use the latest state");
    assert.equal(tersimpan, true);
    TestRenderer.act(() => renderer.unmount());
  }
});

test("navigation places Engine between database and settings with the requested chip icon", () => {
  const lintas = [];
  const renderer = renderNav(english, undefined, (tampilan) => lintas.push(tampilan));
  const tombol = renderer.root.findAll((node) => typeof node.props["data-uji"] === "string" && node.props["data-uji"].startsWith("nav-") && node.props["data-uji"] !== "nav-tutup");
  assert.deepEqual(
    tombol.map((node) => node.props["data-uji"]),
    ["nav-papan", "nav-akun", "nav-file", "nav-database", "nav-engine", "nav-pengaturan", "nav-bantuan", "nav-bahasa"],
  );
  const engine = byTestId(renderer, "nav-engine");
  assert.equal(engine.props["aria-label"], "Engine");
  const ikon = engine.findByType("svg");
  assert.equal(ikon.props.width, 18);
  assert.equal(ikon.props.height, 18);
  assert.equal(
    ikon.findByType("path").props.d,
    "M9,15V9h6v6H9Zm2-2h2V11H11v2ZM9,21V19H7q-0.82,0-1.41-0.59T5,17V15H3V13H5V11H3V9H5V7Q5,6.18 5.59,5.59T7,5H9V3h2V5h2V3h2V5h2q0.82,0 1.41,0.59Q19,6.18 19,7V9h2v2H19v2h2v2H19v2q0,0.82-0.59,1.41T17,19H15v2H13V19H11v2H9Zm8-4V7H7V17H17Zm-5-5Z",
  );
  TestRenderer.act(() => engine.props.onClick());
  assert.deepEqual(lintas, ["engine"]);
  renderer.unmount();
});

test("board navigation returns to the saved workspace instead of resetting it", () => {
  const tujuan = [];
  const renderer = renderNav(english, undefined, (layar) => tujuan.push(layar), () => tujuan.push("buka-papan"));
  TestRenderer.act(() => byTestId(renderer, "nav-papan").props.onClick());
  assert.deepEqual(tujuan, ["buka-papan"]);
  TestRenderer.act(() => byTestId(renderer, "nav-pengaturan").props.onClick());
  assert.deepEqual(tujuan, ["buka-papan", "pengaturan"]);
  renderer.unmount();
  const laporan = renderNav(english, undefined, undefined, undefined, "bermain");
  assert.equal(byTestId(laporan, "nav-papan").props["aria-current"], "true");
  assert.equal(byTestId(laporan, "nav-pengaturan").props["aria-current"], undefined);
  laporan.unmount();
});

test("navigation keeps only the home link; source and attributions live in settings", () => {
  const renderer = renderNav(english);
  const href = renderer.root.findAllByType("a").map((node) => node.props.href);
  assert.deepEqual(href, ["/"]);
  renderer.unmount();
});

test("a stable tooltip keeps its trigger mounted and only describes a visible label", () => {
  const pembungkus = ({ children }) => children;
  const Root = ({ children }) => children;
  const Trigger = ({ children }) => children;
  const TooltipLabel = compile("../src/components/ui/tooltip.jsx", {
    "@radix-ui/react-tooltip": {
      Provider: pembungkus, Root, Trigger,
      Portal: pembungkus, Content: pembungkus, Arrow: () => null,
    },
    "@/lib/utils": { cn: (...values) => values.filter(Boolean).join(" ") },
  }, "TooltipLabel");
  let mounts = 0;
  let unmounts = 0;
  function Tombol() {
    React.useEffect(() => { mounts++; return () => { unmounts++; }; }, []);
    return React.createElement("button", { "data-uji": "tooltip-trigger-test" });
  }
  const buat = (label) => React.createElement(TooltipLabel, { label, stabil: true }, React.createElement(Tombol));
  let renderer;
  TestRenderer.act(() => { renderer = TestRenderer.create(buat(undefined)); });
  const tombol = byTestId(renderer, "tooltip-trigger-test");
  const root = () => renderer.root.findByType(Root);
  assert.equal(root().props.open, false);
  TestRenderer.act(() => renderer.root.findByType(Trigger).props.onFocus());
  TestRenderer.act(() => renderer.update(buat("Akun")));
  assert.equal(byTestId(renderer, "tooltip-trigger-test"), tombol);
  assert.equal(root().props.open, true, "a newly visible label describes the still-focused control");
  TestRenderer.act(() => root().props.onOpenChange(false));
  assert.equal(root().props.open, false, "Escape may close the tooltip without moving focus");
  TestRenderer.act(() => renderer.update(buat(undefined)));
  assert.equal(root().props.open, false);
  assert.equal(byTestId(renderer, "tooltip-trigger-test"), tombol);
  assert.equal(mounts, 1);
  assert.equal(unmounts, 0);
  TestRenderer.act(() => renderer.unmount());
  assert.equal(unmounts, 1);
});

test("tooltips remain arrowless with or without ResizeObserver", (t) => {
  const sebelumnya = globalThis.ResizeObserver;
  t.after(() => { if (sebelumnya === undefined) delete globalThis.ResizeObserver; else globalThis.ResizeObserver = sebelumnya; });
  const pembungkus = ({ children }) => children;
  const Arrow = () => null;
  const TooltipContent = compile("../src/components/ui/tooltip.jsx", {
    "@radix-ui/react-tooltip": { Portal: pembungkus, Content: pembungkus, Arrow },
    "@/lib/utils": { cn: (...values) => values.filter(Boolean).join(" ") },
  }, "TooltipContent");
  globalThis.ResizeObserver = undefined;
  let renderer;
  TestRenderer.act(() => { renderer = TestRenderer.create(React.createElement(TooltipContent, null, "Akun")); });
  assert.equal(renderer.root.findAllByType(Arrow).length, 0);
  globalThis.ResizeObserver = class {};
  TestRenderer.act(() => renderer.update(React.createElement(TooltipContent, null, "Akun")));
  assert.equal(renderer.root.findAllByType(Arrow).length, 0);
  TestRenderer.act(() => renderer.unmount());
});

test("dashboard has one report button and opens recent features or saved work", () => {
  const calls = [];
  const work = {
    siap: true, tersedia: true, menyimpan: false,
    aktif: { id: "running", digunakan: true, berjalan: true },
    daftar: [
      { id: "draft", jenis: "draf", status: "draf", waktu: 1 },
      { id: "done", jenis: "laporan", status: "selesai", judul: "Alice vs Bob", adaHasil: true, waktu: 2 },
      { id: "interrupted", jenis: "laporan", status: "berjalan", judul: "Carol vs Dan", adaHasil: false, waktu: 3 },
      { id: "previous", jenis: "laporan", status: "terputus", judul: "Eve vs Fox", adaHasil: true, waktu: 4 },
      { id: "running", jenis: "laporan", status: "berjalan", judul: "Gina vs Han", adaHasil: false, waktu: 5 },
      { id: "fitur:wawasan", jenis: "fitur", fitur: "wawasan", waktu: 6 },
    ],
  };
  const renderer = renderPapan(indonesia, {
    onMainCatur: () => calls.push("main"),
    onReport: () => calls.push("report"),
    onImpor: () => calls.push("impor"),
    onTekaTeki: () => calls.push("teka-teki"),
    onDeteksiEngine: () => calls.push("deteksi-engine"),
    onWawasan: () => calls.push("wawasan"),
    onBukaPekerjaan: (record) => calls.push(`buka:${record.id}`),
  }, work);
  // Empat belas kartu alat; kartu puzzle berada di kelompok latihan di bawah.
  const cards = renderer.root.findAll((node) => node.props["data-uji"]?.startsWith("papan-kartu-"));
  assert.equal(cards.length, 14);
  const kartuLatihan = renderer.root.findAll((node) => node.props["data-uji"]?.startsWith("teka-kartu-"));
  assert.equal(kartuLatihan.length, 3, "kartu latihan dirender sebagai kelompok sendiri");
  // Dua baris kartu (alat dan latihan) memakai lima kolom di layar lebar,
  // supaya ukuran kartu latihan sama dengan kartu alat di atasnya.
  const grid = renderer.root.findAll((node) => typeof node.props.className === "string" && /grid grid-cols-1.*xl:grid-cols-5/.test(node.props.className));
  assert.equal(grid.length, 2);
  const report = byTestId(renderer, "papan-kartu-report");
  assert.equal(report.findByType("h2").children.join(""), "Report Analisa");
  assert.equal(report.findAllByType("button").length, 1);
  assert.match(text(byTestId(renderer, "pekerjaan-daftar")), /File Terbaru/);
  assert.match(text(item(renderer, "fitur:wawasan")), /Wawasan/);
  assert.match(text(item(renderer, "interrupted")), /Terputus/);
  assert.match(text(item(renderer, "previous")), /Terputus/);
  const previousRow = item(renderer, "previous");
  const previousOpen = previousRow.find((node) => node.props["data-uji"] === "pekerjaan-buka");
  assert.match(text(description(previousRow, previousOpen)), /hasil sebelumnya tersedia/);
  assert.match(text(item(renderer, "running")), /Proses/);
  assert.equal(item(renderer, "previous").findAllByType("button").length, 1);

  TestRenderer.act(() => {
    byTestId(renderer, "papan-tombol-main").props.onClick();
    byTestId(renderer, "papan-tombol-report").props.onClick();
    byTestId(renderer, "papan-tombol-impor").props.onClick();
    byTestId(renderer, "teka-tombol-review").props.onClick();
    byTestId(renderer, "papan-tombol-deteksi-engine").props.onClick();
    byTestId(renderer, "papan-tombol-wawasan").props.onClick();
    for (const id of ["draft", "done", "interrupted", "previous", "running", "fitur:wawasan"]) {
      item(renderer, id).find((node) => node.props["data-uji"] === "pekerjaan-buka").props.onClick();
    }
  });
  assert.deepEqual(calls, ["main", "report", "impor", "teka-teki", "deteksi-engine", "wawasan", "buka:draft", "buka:done", "buka:interrupted", "buka:previous", "buka:running", "buka:fitur:wawasan"]);
  // Mode latihan yang sudah jadi: tombol aktif dan membuka layar teka-teki.
  assert.ok(!byTestId(renderer, "teka-tombol-review").props.disabled, "tombol mode review tidak dinonaktifkan");
  // Mode yang belum dibangun tetap tampil, tetapi tombolnya mati.
  assert.equal(byTestId(renderer, "teka-tombol-rating").props.disabled, true);
  assert.equal(byTestId(renderer, "teka-tombol-kilat").props.disabled, true);
  assert.equal(byTestId(renderer, "papan-tombol-main").props.disabled, false);
  for (const key of ["analisa", "repertoar", "variants", "learn", "openings"]) {
    assert.equal(byTestId(renderer, `papan-tombol-${key}`).props.disabled, true);
  }
  renderer.unmount();
});

test("dashboard and board controls retain Indonesian and English labels", () => {
  for (const [dictionary, title, button, recent, flip, settings, promotion] of [
    [indonesia, "Report Analisa", "Buka laporan", "File Terbaru", "Balik papan", "Pengaturan", "Pilih bidak promosi"],
    [english, "Analysis Report", "View report", "Recent Files", "Flip board", "Settings", "Choose promotion piece"],
  ]) {
    const renderer = renderPapan(dictionary);
    assert.equal(byTestId(renderer, "papan-kartu-report").findByType("h2").children.join(""), title);
    assert.equal(byTestId(renderer, "papan-tombol-report").children.join(""), button);
    assert.equal(byTestId(renderer, "pekerjaan-daftar").findByType("h2").children.join(""), recent);
    assert.equal(dictionary.papan.balik, flip);
    assert.equal(dictionary.papan.pengaturan, settings);
    assert.equal(dictionary.papan.promosi, promotion);
    renderer.unmount();
  }
});

test("recent files use the original compact panel and empty state without explanatory copy", () => {
  const renderer = renderPapan(indonesia);
  const panel = byTestId(renderer, "pekerjaan-daftar");
  assert.match(panel.props.className, /rounded-\[6px\] border-2 border-border bg-backgroundBoxBox p-4/);
  assert.match(text(panel), /Belum ada file yang dibuka/);
  assert.doesNotMatch(text(panel), /Laporan dan draf disimpan otomatis/);
  assert.doesNotMatch(text(panel), /Impor partai atau mulai laporan/);
  assert.equal(byTestId(renderer, "pekerjaan-lihat-semua").props.disabled, true);
  assert.equal(byTestId(renderer, "pekerjaan-status").props.className, "sr-only");
  renderer.unmount();
});

test("stored feature names follow the current language", () => {
  const work = {
    siap: true, tersedia: true, menyimpan: false, aktif: {},
    daftar: [{ id: "fitur:wawasan", jenis: "fitur", fitur: "wawasan", waktu: Date.now() }],
  };
  for (const [dictionary, label] of [[indonesia, "Wawasan"], [english, "Insights"]]) {
    const renderer = renderPapan(dictionary, {}, work);
    assert.match(text(item(renderer, "fitur:wawasan")), new RegExp(label));
    renderer.unmount();
  }
});

test("recent files retain the same height and scroll vertically when populated", () => {
  const empty = renderPapan(indonesia);
  const emptyPanel = byTestId(empty, "pekerjaan-daftar");
  assert.ok(emptyPanel.findAllByType("div").some((node) => node.props.className?.includes("h-[200px]")));
  empty.unmount();

  const work = {
    siap: true, tersedia: true, menyimpan: false, aktif: {},
    daftar: [{ id: "fitur:wawasan", jenis: "fitur", fitur: "wawasan", waktu: Date.now() }],
  };
  const populated = renderPapan(indonesia, {}, work);
  const scroll = byTestId(populated, "pekerjaan-scroll");
  assert.match(scroll.props.className, /h-\[200px\].*overflow-y-auto/);
  assert.equal(scroll.props.role, "region");
  assert.equal(scroll.props.tabIndex, 0);
  assert.equal(scroll.props["aria-labelledby"], "judul-pekerjaan");
  populated.unmount();
});

test("recent-file names come from their visible content and details use unique descriptions", () => {
  const waktu = Date.now() - 9 * 60 * 1000;
  const work = {
    siap: true, tersedia: true, menyimpan: false, aktif: {},
    daftar: [
      { id: "fitur:impor", jenis: "fitur", fitur: "impor", waktu },
      { id: "fitur:wawasan", jenis: "fitur", fitur: "wawasan", waktu },
      { id: "fitur:deteksi-engine", jenis: "fitur", fitur: "deteksi-engine", waktu: 0 },
      { id: "laporan:tanpa-waktu", jenis: "laporan", status: "baru", waktu: 0 },
    ],
  };
  for (const [dictionary, prefix, judul] of [
    [indonesia, "Buka: ", ["Impor Permainan", "Wawasan"]],
    [english, "Open: ", ["Import Game", "Insights"]],
  ]) {
    const renderer = renderPapan(dictionary, {}, work);
    const ids = [];
    for (const [index, key] of ["fitur:impor", "fitur:wawasan"].entries()) {
      const row = item(renderer, key);
      const open = row.findByProps({ "data-uji": "pekerjaan-buka" });
      assert.equal(open.props["aria-label"], undefined);
      assert.equal(open.findByProps({ className: "sr-only" }).children.join(""), prefix);
      assert.match(text(open), new RegExp(judul[index]));
      const detail = description(row, open);
      assert.equal(detail.props.className, "sr-only");
      assert.equal(detail.findByProps({ className: "sm:hidden" }).children.join(""), dictionary === indonesia ? "9 menit yang lalu" : "9 minutes ago");
      ids.push(detail.props.id);
    }
    assert.equal(new Set(ids).size, ids.length);
    const noTime = item(renderer, "fitur:deteksi-engine").findByProps({ "data-uji": "pekerjaan-buka" });
    assert.equal(noTime.props["aria-describedby"], undefined);
    const statusOnlyRow = item(renderer, "laporan:tanpa-waktu");
    const statusOnly = statusOnlyRow.findByProps({ "data-uji": "pekerjaan-buka" });
    assert.equal(text(description(statusOnlyRow, statusOnly)), dictionary.pekerjaan.statusBaru);
    renderer.unmount();
  }
});

test("recent-file status badges and their full descriptions remain available in both languages", () => {
  const waktu = Date.now() - 5 * 60 * 1000;
  const work = {
    siap: true, tersedia: true, menyimpan: false, aktif: { id: "running", berjalan: true },
    daftar: [
      { id: "draft", jenis: "draf", status: "draf", waktu },
      { id: "done", jenis: "laporan", status: "selesai", waktu },
      { id: "interrupted", jenis: "laporan", status: "terputus", adaHasil: false, waktu },
      { id: "previous", jenis: "laporan", status: "terputus", adaHasil: true, waktu },
      { id: "running", jenis: "laporan", status: "berjalan", waktu },
      { id: "new", jenis: "laporan", status: "baru", waktu },
    ],
  };
  const cases = [
    ["draft", "statusDraf", "singkatDraf"], ["done", "statusSelesai", "singkatSelesai"],
    ["interrupted", "statusTerputus", "singkatTerputus"], ["previous", "statusHasilLama", "singkatTerputus"],
    ["running", "statusBerjalan", "singkatBerjalan"], ["new", "statusBaru", "singkatBaru"],
  ];
  for (const dictionary of [indonesia, english]) {
    const renderer = renderPapan(dictionary, {}, work);
    for (const [id, full, short] of cases) {
      const row = item(renderer, id);
      const open = row.findByProps({ "data-uji": "pekerjaan-buka" });
      assert.equal(open.findByProps({ title: dictionary.pekerjaan[full] }).children.join(""), dictionary.pekerjaan[short]);
      assert.ok(text(description(row, open)).includes(dictionary.pekerjaan[full]));
    }
    renderer.unmount();
  }
});

test("compact timestamps keep the full relative time accessible in both languages", () => {
  const waktu = Date.now() - 2 * 60 * 60 * 1000;
  const work = {
    siap: true, tersedia: true, menyimpan: false, aktif: {},
    daftar: [{ id: "previous", jenis: "laporan", status: "terputus", judul: "Alice vs Bob", adaHasil: true, waktu }],
  };
  for (const [dictionary, singkat, lengkap, status] of [
    [indonesia, "2j", "2 jam yang lalu", "Analisis terputus · hasil sebelumnya tersedia"],
    [english, "2h", "2 hours ago", "Analysis interrupted · previous result available"],
  ]) {
    const renderer = renderPapan(dictionary, {}, work);
    const row = item(renderer, "previous");
    const open = row.find((node) => node.props["data-uji"] === "pekerjaan-buka");
    const detail = description(row, open);
    assert.equal(detail.props.className, "sr-only");
    assert.match(text(detail), new RegExp(status));
    const fullMobileTime = detail.find((node) => node.props.className === "sm:hidden");
    assert.equal(fullMobileTime.children.join(""), `. ${lengkap}`);
    const time = row.findByType("time");
    assert.equal(time.props.dateTime, new Date(waktu).toISOString());
    const [mobile, desktop] = time.findAllByType("span");
    assert.equal(mobile.children.join(""), singkat);
    assert.match(mobile.props.className, /sm:hidden/);
    assert.equal(desktop.children.join(""), lengkap);
    assert.match(desktop.props.className, /hidden sm:inline/);
    renderer.unmount();
  }
});

test("recent-file timestamps reuse Intl formatters across rows and rerenders", () => {
  const tanggalAsli = Intl.DateTimeFormat;
  const relatifAsli = Intl.RelativeTimeFormat;
  let tanggalDibuat = 0;
  let relatifDibuat = 0;
  Intl.DateTimeFormat = function (...args) { tanggalDibuat++; return new tanggalAsli(...args); };
  Intl.RelativeTimeFormat = function (...args) { relatifDibuat++; return new relatifAsli(...args); };
  let renderer;
  try {
    const work = {
      siap: true, tersedia: true, menyimpan: false, aktif: {},
      daftar: Array.from({ length: 12 }, (_, n) => ({
        id: `draf-${n}`, jenis: "draf", status: "draf", waktu: Date.now() - n * 60000,
      })),
    };
    renderer = renderPapan(indonesia, {}, work);
    assert.equal(tanggalDibuat, 1);
    assert.equal(relatifDibuat, 1);
    TestRenderer.act(() => byTestId(renderer, "pekerjaan-lihat-semua").props.onClick());
    TestRenderer.act(() => byTestId(renderer, "pekerjaan-lihat-semua").props.onClick());
    assert.equal(tanggalDibuat, 1);
    assert.equal(relatifDibuat, 1);
  } finally {
    renderer?.unmount();
    Intl.DateTimeFormat = tanggalAsli;
    Intl.RelativeTimeFormat = relatifAsli;
  }
});

test("see all expands only the work history, including entries beyond the first ten", () => {
  const work = {
    siap: true, tersedia: true, menyimpan: false, aktif: {},
    daftar: Array.from({ length: 12 }, (_, n) => ({ id: `item-${n}`, jenis: "draf", status: "draf", judul: `Draft ${n}`, waktu: n + 1 })),
  };
  const renderer = renderPapan(indonesia, {}, work);
  const rows = () => renderer.root.findAll((node) => node.props["data-uji"] === "pekerjaan-item");
  assert.equal(rows().length, 10);
  assert.equal(byTestId(renderer, "pekerjaan-lihat-semua").props.disabled, false);
  TestRenderer.act(() => byTestId(renderer, "pekerjaan-lihat-semua").props.onClick());
  assert.equal(rows().length, 12);
  assert.equal(byTestId(renderer, "pekerjaan-lihat-semua").props["aria-expanded"], true);
  assert.equal(byTestId(renderer, "pekerjaan-lihat-semua").children.join(""), "Lihat lebih sedikit");
  TestRenderer.act(() => byTestId(renderer, "pekerjaan-lihat-semua").props.onClick());
  assert.equal(rows().length, 10);
  renderer.unmount();
});

/* ==========================================================================
 * Kelompok kartu latihan Teka-Teki (tahap 1: kartu dipisah per mode).
 *
 * Yang diuji adalah kontrak nyata, bukan tiruan: daftar mode dan komponen
 * kartu asli milik fitur TekaTeki dirender di dalam beranda Papan sungguhan.
 * Karena modul asli memakai JSX, ia dikompilasi seperti komponen lain di tes
 * ini, lalu dipasang sebagai dependensi — beranda tetap satu-satunya pintu
 * masuk, dan tiap mode tetap punya kartunya sendiri.
 * ========================================================================== */

function renderPapanAsli(dictionary, handlers = {}) {
  const translate = (key) => key.split(".").reduce((value, part) => value?.[part], { analisa: dictionary }) ?? key;
  const i18n = { useI18n: () => ({ t: translate, bahasa: dictionary === english ? "en" : "id" }) };
  const Daftar = compile("../src/halaman/Analisa/komponen/nav/daftarPekerjaan.jsx", {
    "../../../../lib/i18n.jsx": i18n,
    "../../../../modul/pekerjaan/index.js": { daftarRiwayat, KUNCI_FITUR, usePekerjaan: () => ({ siap: true, tersedia: true, menyimpan: false, daftar: [], aktif: {} }) },
  });
  const Kartu = compile("../src/halaman/TekaTeki/komponen/kartuModeTekaTeki.jsx", {
    "../../../components/svg/index.js": svgPusat,
  });
  const daftarMode = compile("../src/halaman/TekaTeki/logika/modeTekaTeki.js", {}, "MODE_TEKA_TEKI");
  const siap = compile("../src/halaman/TekaTeki/logika/modeTekaTeki.js", {}, "adaModeSiap");
  const kunciGrup = compile("../src/halaman/TekaTeki/logika/modeTekaTeki.js", {}, "KUNCI_GRUP_TEKA_TEKI");
  const Papan = compile("../src/halaman/Analisa/komponen/nav/layarPapan.jsx", {
    "../../../../components/ui/index.js": { PanelLayar: ({ children }) => React.createElement("section", null, children) },
    "./daftarPekerjaan.jsx": { default: Daftar },
    "../../../TekaTeki/komponen/kartuModeTekaTeki.jsx": { default: Kartu },
    "../../../TekaTeki/logika/modeTekaTeki.js": { MODE_TEKA_TEKI: daftarMode, adaModeSiap: siap, KUNCI_GRUP_TEKA_TEKI: kunciGrup },
    "../../../../lib/i18n.jsx": i18n,
  });
  return TestRenderer.create(React.createElement(Papan, handlers));
}

test("kartu latihan teka-teki jadi kelompok mode sendiri, bukan satu kartu campur", () => {
  const calls = [];
  const renderer = renderPapanAsli(indonesia, { onTekaTeki: (mode) => calls.push(`teka-teki:${mode}`) });

  // Kelompok punya judul sendiri sebagai pemisah dari kartu alat.
  const grup = renderer.root.find((node) => node.props.id === "papan-grup-tekataki");
  assert.equal(grup.children.join(""), "Latihan Teka-Teki");

  // Enam kartu mode tampil di beranda. Bertahan dipindah ke pintu masuk Rush,
  // jadi tidak punya kartu sendiri.
  const kartu = renderer.root.findAll((node) => node.props["data-uji"]?.startsWith("teka-kartu-"));
  assert.deepEqual(kartu.map((k) => k.props["data-uji"].replace("teka-kartu-", "")), [
    "review", "rating", "kilat", "rentetan", "harian", "kesalahan",
  ]);
  assert.equal(renderer.root.findAll((node) => node.props["data-uji"] === "teka-kartu-bertahan").length, 0);

  // Kartu alat tidak lagi memuat kartu teka-teki gabungan.
  const kartuAlat = renderer.root.findAll((node) => node.props["data-uji"]?.startsWith("papan-kartu-"));
  assert.equal(kartuAlat.length, 14);
  assert.ok(!kartuAlat.some((k) => k.props["data-uji"] === "papan-kartu-puzzle"));

  // Tiap kartu yang tampil punya judul dan tombol berlabel bahasa aktif.
  for (const mode of ["review", "rating", "kilat", "rentetan", "harian", "kesalahan"]) {
    const judul = byTestId(renderer, `teka-kartu-${mode}`).findByType("h3").children.join("");
    const tombol = byTestId(renderer, `teka-tombol-${mode}`).children.join("");
    assert.ok(judul && !judul.startsWith("analisa."), `judul ${mode} diterjemahkan`);
    assert.ok(tombol && !tombol.startsWith("analisa."), `tombol ${mode} diterjemahkan`);
  }

  // Mode yang tampil sudah aktif.
  assert.equal(byTestId(renderer, "teka-tombol-review").props.disabled, false);
  assert.equal(byTestId(renderer, "teka-tombol-rating").props.disabled, false, "mode Soal Rating sudah aktif");
  assert.equal(byTestId(renderer, "teka-tombol-kilat").props.disabled, false, "mode Kilat sudah aktif");
  assert.equal(byTestId(renderer, "teka-tombol-rentetan").props.disabled, false, "mode Rentetan sudah aktif");
  assert.equal(byTestId(renderer, "teka-tombol-harian").props.disabled, false, "mode Harian sudah aktif");
  assert.equal(byTestId(renderer, "teka-tombol-kesalahan").props.disabled, false, "mode Kesalahan sudah aktif");
  assert.equal(
    byTestId(renderer, "teka-kartu-kilat").findAll((node) => node.children?.join?.("") === "Segera hadir").length,
    0,
    "kartu Kilat sudah aktif, tidak berlencana",
  );

  // Semua kartu latihan tetap aktif tanpa teks Versi Beta.
  for (const mode of ["review", "rating", "kilat", "rentetan", "harian", "kesalahan"]) {
    assert.equal(
      byTestId(renderer, `teka-kartu-${mode}`).findAll((node) => node.children?.join?.("") === "Versi Beta").length,
      0,
      `kartu ${mode} tidak berlabel beta`,
    );
  }

  // Kunci mode ikut dikirim supaya layar tahu sifat sesi yang diminta.
  TestRenderer.act(() => byTestId(renderer, "teka-tombol-review").props.onClick());
  TestRenderer.act(() => byTestId(renderer, "teka-tombol-rating").props.onClick());
  assert.deepEqual(calls, ["teka-teki:review", "teka-teki:rating"]);
  renderer.unmount();
});

test("kelompok latihan mengikuti bahasa aktif", () => {
  const renderer = renderPapanAsli(english, { onTekaTeki: () => {} });
  assert.equal(renderer.root.find((node) => node.props.id === "papan-grup-tekataki").children.join(""), "Puzzle Training");
  assert.equal(byTestId(renderer, "teka-kartu-rating").findByType("h3").children.join(""), "Rated Puzzles");
  assert.equal(byTestId(renderer, "teka-tombol-kilat").children.join(""), "Start");
  assert.equal(
    byTestId(renderer, "teka-kartu-rentetan").findAll((node) => node.children?.join?.("") === "Beta version").length,
    0,
    "label beta tidak ditampilkan dalam bahasa Inggris",
  );
  renderer.unmount();
});

test("kelompok latihan disembunyikan bila belum ada mode yang bisa dibuka", () => {
  const renderer = renderPapanAsli(indonesia, {});
  assert.equal(renderer.root.findAll((node) => node.props["data-uji"]?.startsWith("teka-kartu-")).length, 0);
  assert.equal(renderer.root.findAll((node) => node.props.id === "papan-grup-tekataki").length, 0);
  renderer.unmount();
});

for (const [dictionary, description, button, badge] of [
  [indonesia, "Bermain melawan bot dengan berbagai tingkat kesulitan", "Main", "Segera hadir"],
  [english, "Play against bots with different difficulty levels", "Play", "Coming soon"],
]) {
  test(`kartu Play Bots tampil satu kali setelah Main Catur dan terbuka bila layar diberikan (${dictionary === english ? "en" : "id"})`, () => {
    const calls = [];
    const renderer = renderPapan(dictionary, { onMainCatur: () => {}, onPlayBots: () => calls.push("play-bots") });
    const cards = renderer.root.findAll((node) => node.props["data-uji"]?.startsWith("papan-kartu-"));
    assert.equal(cards.filter((card) => card.props["data-uji"] === "papan-kartu-playBots").length, 1);
    assert.deepEqual(cards.slice(0, 2).map((card) => card.props["data-uji"]), ["papan-kartu-main", "papan-kartu-playBots"]);
    const card = byTestId(renderer, "papan-kartu-playBots");
    assert.equal(card.findByType("h2").children.join(""), "Play Bots");
    assert.equal(card.findByType("p").children.join(""), description);
    assert.equal(card.findAllByType("span").filter((span) => span.children.length === 1 && span.children[0] === badge).length, 0);
    const action = byTestId(renderer, "papan-tombol-playBots");
    assert.equal(action.children.join(""), button);
    assert.equal(action.props.disabled, false);
    action.props.onClick();
    assert.deepEqual(calls, ["play-bots"]);
    assert.equal(card.findByType("svg").props["aria-hidden"], true);
    assert.match(card.findByType("svg").props.className, /h-\[60px\] w-\[60px\]/);
    assert.equal(byTestId(renderer, "papan-tombol-main").props.disabled, false);
    renderer.unmount();

    const tanpaHandler = renderPapan(dictionary);
    assert.equal(byTestId(tanpaHandler, "papan-tombol-playBots").props.disabled, true);
    assert.match(text(byTestId(tanpaHandler, "papan-kartu-playBots")), new RegExp(badge));
    tanpaHandler.unmount();
  });
}

for (const dictionary of [indonesia, english]) {
  test(`kartu Learn, Openings tampil sebagai segera hadir (${dictionary === english ? "en" : "id"})`, () => {
    const renderer = renderPapan(dictionary);
    for (const [key, judul] of [["learn", "Learn"], ["openings", "Openings"]]) {
      const card = byTestId(renderer, `papan-kartu-${key}`);
      assert.equal(card.findByType("h2").children.join(""), judul);
      assert.match(text(card), new RegExp(dictionary.papan.segera));
      assert.equal(byTestId(renderer, `papan-tombol-${key}`).props.disabled, true);
      assert.equal(card.findByType("svg").props["aria-hidden"], true);
      assert.match(card.findByType("svg").props.className, /h-\[60px\] w-\[60px\]/);
    }
    renderer.unmount();
  });
}

for (const dictionary of [indonesia, english]) {
  test(`kartu Learn terbuka bila handler diberikan (${dictionary === english ? "en" : "id"})`, () => {
    const calls = [];
    const renderer = renderPapan(dictionary, { onLearn: () => calls.push("learn") });
    const card = byTestId(renderer, "papan-kartu-learn");
    const action = byTestId(renderer, "papan-tombol-learn");
    assert.equal(action.props.disabled, false);
    assert.doesNotMatch(text(card), new RegExp(dictionary.papan.segera));
    action.props.onClick();
    assert.deepEqual(calls, ["learn"]);
    renderer.unmount();
  });
}

for (const dictionary of [indonesia, english]) {
  test(`kartu Variants terbuka bila layar diberikan, dan tetap segera hadir tanpa handler (${dictionary === english ? "en" : "id"})`, () => {
    const dibuka = [];
    const renderer = renderPapan(dictionary, { onVariants: () => dibuka.push("variants") });
    const card = byTestId(renderer, "papan-kartu-variants");
    assert.equal(card.findByType("h2").children.join(""), "Variants");
    assert.equal(byTestId(renderer, "papan-tombol-variants").props.disabled, false);
    assert.doesNotMatch(text(card), new RegExp(dictionary.papan.segera), "lencana segera hilang saat layar tersedia");
    byTestId(renderer, "papan-tombol-variants").props.onClick();
    assert.deepEqual(dibuka, ["variants"]);
    renderer.unmount();

    const tanpaHandler = renderPapan(dictionary);
    assert.equal(byTestId(tanpaHandler, "papan-tombol-variants").props.disabled, true, "tanpa onVariants kartu tetap mati");
    assert.match(text(byTestId(tanpaHandler, "papan-kartu-variants")), new RegExp(dictionary.papan.segera));
    tanpaHandler.unmount();
  });
}

for (const dictionary of [indonesia, english]) {
  test(`bahasa di bawah Pengaturan memakai setter bersama tanpa navigasi (${dictionary === english ? "en" : "id"})`, () => {
    const bahasa = [], layar = [];
    const renderer = renderNav(dictionary, undefined, (v) => layar.push(v), undefined, "papan", (v) => bahasa.push(v));
    const row = byTestId(renderer, "nav-bahasa");
    const select = row.parent.findByType("select");
    assert.equal(select.props.value, dictionary === english ? "en" : "id");
    assert.deepEqual(select.findAllByType("option").map((n) => [n.props.value, n.children.join("")]), [["id", "Indonesia"], ["en", "English"]]);
    assert.equal(row.findByType("svg").props["data-glyph"], "layout-text-languages");
    TestRenderer.act(() => { select.props.onChange({ target: { value: "en" } }); select.props.onChange({ target: { value: "id" } }); });
    assert.deepEqual(bahasa, ["en", "id"]);
    assert.deepEqual(layar, []);
    renderer.unmount();
  });
}

test("Bantuan & Dukungan membuka layar samping melalui navigasi", () => {
  for (const dictionary of [indonesia, english]) {
    const tujuan = [];
    const renderer = renderNav(dictionary, undefined, (layar) => tujuan.push(layar));
    const button = byTestId(renderer, "nav-bantuan");
    assert.equal(button.type, "button");
    assert.equal(button.props.disabled, false);
    TestRenderer.act(() => button.props.onClick());
    assert.deepEqual(tujuan, ["bantuan"]);
    assert.equal(button.props["aria-label"], dictionary.nav.bantuanDukungan);
    assert.equal(button.findByType("svg").props["data-glyph"], "square-fill-question");
    assert.equal(button.findByType("svg").props.width, 18);
    renderer.unmount();
  }
});

for (const dictionary of [indonesia, english]) {
  test(`kartu Kuis Catur, Hand & Brain, Turing Test mengikuti bahasa dan belum bernavigasi (${dictionary === english ? "en" : "id"})`, () => {
    const renderer = renderPapan(dictionary);
    for (const key of ["kuisCatur", "handBrain", "turingTest"]) {
      const kartu = byTestId(renderer, `papan-kartu-${key}`);
      const tombol = byTestId(renderer, `papan-tombol-${key}`);
      const terjemahan = dictionary.papan.kartu[key];
      assert.equal(kartu.findByType("h2").children.join(""), terjemahan.judul);
      assert.ok(text(kartu).includes(terjemahan.deskripsi));
      assert.ok(text(kartu).includes(dictionary.papan.segera));
      assert.equal(tombol.children.join(""), terjemahan.tombol);
      assert.equal(tombol.props.disabled, true);
      assert.equal(tombol.props.onClick, undefined);
      assert.equal(kartu.findByType("svg").props["aria-hidden"], true);
      assert.match(kartu.findByType("svg").props.className, /h-\[60px\] w-\[60px\]/);
    }
    renderer.unmount();
  });
}

test("kartu repertoar menampilkan label beta bilingual tanpa menonaktifkan tombol", () => {
  for (const [dictionary,label] of [[indonesia,"Versi Beta"],[english,"Beta version"]]) {
    let calls=0;
    const renderer=renderPapan(dictionary,{onRepertoar:()=>calls++});
    const card=byTestId(renderer,"papan-kartu-repertoar");
    assert.ok(text(card).includes(label));
    const button=byTestId(renderer,"papan-tombol-repertoar");
    assert.ok(!button.props.disabled);
    TestRenderer.act(()=>button.props.onClick());assert.equal(calls,1);
    assert.ok(!text(byTestId(renderer,"papan-kartu-report")).includes(label));
    renderer.unmount();
  }
});
