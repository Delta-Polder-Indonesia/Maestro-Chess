import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import React from "react";
import TestRenderer from "react-test-renderer";
import { riwayatDariPgn } from "../src/halaman/PapanAnalisis/posisi.js";
import { DAFTAR_SET_BIDAK } from "../src/components/chess/setBidak.js";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const { act } = TestRenderer;
const downloads = [];
let mode = "success";
const encoder = {
  pilihMimeVideo: () => "video/webm",
  ekstensiVideo: (mime) => String(mime).includes("mp4") ? "mp4" : "webm",
  namaBerkasVideo: () => "maestro-chess.webm",
  unduhVideo: (blob, nama) => { downloads.push({ blob, nama }); return true; },
  rekamVideo: async ({ signal }) => {
    if (mode === "error") throw new Error("codec tidak tersedia");
    if (mode === "cancel") {
      await new Promise((resolve) => signal.addEventListener("abort", resolve, { once: true }));
      return { cancelled: true };
    }
    return {
      blob: new Blob(["video"], { type: "video/webm" }), mimeType: "video/webm",
      extension: "webm", namaBerkas: "maestro-chess.webm", frames: 1,
    };
  },
};
const muat = buatPemuatJsx({
  "src/modul/profil/index.js": { useKartuPemain: () => null },
  "src/halaman/PapanAnalisis/logika/videoRenderer.js": {
    gambarVideoFrame: async () => {}, siapkanAsetVideo: async () => ({}),
  },
  "src/halaman/PapanAnalisis/logika/videoAudio.js": {
    buatKanalAudioVideo: () => ({
      mulai: () => ({ stream: null, catatan: [] }), putarLangkah: async () => true, hentikan() {},
    }),
  },
  "src/halaman/PapanAnalisis/logika/videoEncoder.js": encoder,
}, { "lucide-react": { Download: () => null, Square: () => null, Video: () => null } });
const PanelVideo = muat("src/halaman/PapanAnalisis/komponen/video/PanelVideo.jsx").default;
const riwayat = riwayatDariPgn("1. e4 e5 *");
const props = {
  riwayat, headers: { White: "Alice", Black: "Bob" }, indeks: 1,
  label: (key) => `analisa.papanAnalisis.${key}`, labelPenilaian: (key) => `analisa.penilaian.${key}`,
};

function renderPanel(overrides = {}) {
  let view;
  act(() => {
    view = TestRenderer.create(React.createElement(PanelVideo, { ...props, ...overrides }), {
      createNodeMock: (element) => element.type === "canvas" ? {} : null,
    });
  });
  return view;
}

function pemicuDropdown(view, kunci) {
  return view.root.findAllByType("button").find((node) => (
    node.props["aria-label"] === kunci && node.props["aria-haspopup"] === "listbox"
  ));
}

function teks(node) {
  return node.children.map((anak) => typeof anak === "object" ? teks(anak) : String(anak)).join("");
}

function bukaDropdown(view, kunci) {
  const pemicu = pemicuDropdown(view, kunci);
  assert.ok(pemicu, `dropdown ${kunci} harus tersedia`);
  act(() => pemicu.props.onClick());
  const daftar = view.root.findAllByType("ul").find((node) => node.props["aria-label"] === kunci);
  assert.ok(daftar, `listbox ${kunci} harus terbuka`);
  return daftar.findAll((node) => node.props.role === "option");
}

function tutupDropdown(view, kunci) {
  act(() => pemicuDropdown(view, kunci).props.onClick());
}

function denganDocument(t) {
  const lama = globalThis.document;
  globalThis.document = {
    createElement: () => ({}), body: { appendChild() {} },
    addEventListener() {}, removeEventListener() {},
  };
  t.after(() => {
    if (lama === undefined) delete globalThis.document;
    else globalThis.document = lama;
  });
}

test("rail menempatkan Video tepat setelah Report dengan gaya strip yang sama", () => {
  const source = readFileSync(new URL("../src/halaman/PapanAnalisis/PanelAnalisis.jsx", import.meta.url), "utf8");
  assert.match(source, /items=\{\["engine", "report", "video", "setting"\]\}/);
  assert.match(source, /sub === "video"/);
  assert.match(source, /const stripTombol/);
});

test("panel Video memiliki lima grup, 15 toggle, dan seluruh pilihan output", (t) => {
  denganDocument(t);
  const view = renderPanel({ daftarTemaPapan: [
    { kunci: "satu", label: "Tema Satu" }, { kunci: "dua", label: "Tema Dua" },
  ] });
  t.after(() => act(() => view.unmount()));
  assert.equal(view.root.findAllByProps({ "data-uji": "panel-video" }).length, 1);
  assert.equal(view.root.findAll((node) => node.props.role === "switch").length, 15);
  const prefiks = "analisa.papanAnalisis.";
  const kasus = [
    ["setBidak", DAFTAR_SET_BIDAK.map((item) => item.nama)],
    ["temaPapan", ["Tema Satu", "Tema Dua"]],
    ["temaAntarmuka", ["gelap", "terang", "otomatis"].map((kunci) => `${prefiks}${kunci}`)],
    ["resolusi", ["1:1 · 720 × 720", "1:1 · 1080 × 1080", "9:16 · 720 × 1280", "16:9 · 1280 × 720"]],
    ["fps", ["24 FPS", "30 FPS", "60 FPS"]],
    ["kecepatanPermainan", ["0.75×", "1×", "1.5×", "2×"]],
    ["durasiLangkah", ["0.7", "0.5", "0.3"].map((nilai) => `${nilai} ${prefiks}detik`)],
  ];
  for (const [kunci, expected] of kasus) {
    const opsi = bukaDropdown(view, `${prefiks}${kunci}`);
    assert.deepEqual(opsi.map(teks), expected, kunci);
    tutupDropdown(view, `${prefiks}${kunci}`);
  }
  const toggle = view.root.findAll((node) => node.props.role === "switch")[0];
  const sebelum = toggle.props["aria-checked"];
  act(() => toggle.props.onClick());
  assert.notEqual(view.root.findAll((node) => node.props.role === "switch")[0].props["aria-checked"], sebelum);
});

test("opsi video mempunyai scroll container agar penjelasan tidak menimpah aksi bawah", (t) => {
  denganDocument(t);
  const view = renderPanel();
  t.after(() => act(() => view.unmount()));
  assert.match(view.root.findByType("fieldset").props.className, /overflow-y-auto/);
});

test("tema antarmuka memakai dropdown ringkas dan tetap dapat diubah", (t) => {
  denganDocument(t);
  const view = renderPanel();
  t.after(() => act(() => view.unmount()));
  const kunci = "analisa.papanAnalisis.temaAntarmuka";
  const pemicu = () => view.root.findAllByType("button").find((node) => (
    node.props["aria-label"] === kunci && node.props["aria-haspopup"] === "listbox"
  ));
  assert.equal(pemicu().props["aria-expanded"], false);
  assert.equal(pemicu().findByType("span").children.join(""), "analisa.papanAnalisis.gelap");
  act(() => pemicu().props.onClick());
  const opsi = view.root.findAll((node) => node.props.role === "option");
  assert.equal(opsi.length, 3);
  assert.deepEqual(opsi.map((node) => node.props["aria-selected"]), [true, false, false]);
  act(() => opsi[1].props.onClick());
  assert.equal(pemicu().props["aria-expanded"], false);
  assert.equal(pemicu().findByType("span").children.join(""), "analisa.papanAnalisis.terang");
});

test("ekspor UI mengunduh otomatis berkas WebM dan menampilkan namanya", async (t) => {
  denganDocument(t);
  mode = "success";
  downloads.length = 0;
  const view = renderPanel();
  t.after(() => act(() => view.unmount()));
  const tombol = view.root.findByProps({ "data-uji": "ekspor-video" });
  await act(async () => {
    tombol.props.onClick();
    await new Promise((resolve) => setTimeout(resolve, 0));
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  assert.equal(downloads.length, 1);
  assert.equal(downloads[0].nama, "maestro-chess.webm");
  const status = view.root.findByProps({ "data-uji": "status-video" });
  assert.match(JSON.stringify(status.children), /maestro-chess\.webm/);
});

test("rentang UI tetap berada dalam riwayat dan tidak terbalik", (t) => {
  denganDocument(t);
  const view = renderPanel();
  t.after(() => act(() => view.unmount()));
  const mulai = () => view.root.findByProps({ "aria-label": "analisa.papanAnalisis.langkahMulai" });
  const akhir = () => view.root.findByProps({ "aria-label": "analisa.papanAnalisis.langkahAkhir" });
  assert.equal(mulai().props.inputMode, "numeric");
  assert.match(mulai().props.className, /angka-input/);
  assert.match(mulai().parent.props.className, /w-full/);
  act(() => mulai().props.onChange({ target: { value: "99" } }));
  assert.equal(mulai().props.value, 2);
  assert.equal(akhir().props.value, 2);
  act(() => akhir().props.onChange({ target: { value: "-4" } }));
  assert.equal(akhir().props.value, 2);
  assert.ok(mulai().props.value <= akhir().props.value);
  const turun = view.root.findAllByType("button").find((node) => node.props["aria-label"] === "analisa.papanAnalisis.langkahMulai −");
  act(() => turun.props.onClick());
  assert.equal(mulai().props.value, 1);
  assert.ok(mulai().props.value <= akhir().props.value);
});

test("kegagalan encoder ditampilkan sebagai alert di UI", async (t) => {
  denganDocument(t);
  mode = "error";
  const view = renderPanel();
  t.after(() => act(() => view.unmount()));
  await act(async () => {
    view.root.findByProps({ "data-uji": "ekspor-video" }).props.onClick();
    await new Promise((resolve) => setTimeout(resolve, 0));
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  const alert = view.root.findByProps({ role: "alert" });
  assert.match(JSON.stringify(alert.children), /codec tidak tersedia/);
});

test("tombol batal menghentikan proses tanpa unduhan", async (t) => {
  denganDocument(t);
  mode = "cancel";
  downloads.length = 0;
  const view = renderPanel();
  t.after(() => act(() => view.unmount()));
  await act(async () => {
    view.root.findByProps({ "data-uji": "ekspor-video" }).props.onClick();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  const batal = view.root.findByProps({ "data-uji": "batal-video" });
  act(() => batal.props.onClick());
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); });
  assert.equal(downloads.length, 0);
  assert.match(JSON.stringify(view.root.findByProps({ "data-uji": "status-video" }).children), /statusDibatalkan/);
});
