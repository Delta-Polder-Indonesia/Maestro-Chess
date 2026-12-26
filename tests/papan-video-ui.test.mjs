import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import React from "react";
import TestRenderer from "react-test-renderer";
import { riwayatDariPgn } from "../src/halaman/PapanAnalisis/posisi.js";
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

function renderPanel() {
  let view;
  act(() => {
    view = TestRenderer.create(React.createElement(PanelVideo, props), {
      createNodeMock: (element) => element.type === "canvas" ? {} : null,
    });
  });
  return view;
}

function denganDocument(t) {
  const lama = globalThis.document;
  globalThis.document = { createElement: () => ({}), body: { appendChild() {} } };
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
  const view = renderPanel();
  t.after(() => act(() => view.unmount()));
  assert.equal(view.root.findAllByProps({ "data-uji": "panel-video" }).length, 1);
  assert.equal(view.root.findAll((node) => node.props.role === "switch").length, 15);
  const resolusi = view.root.findByProps({ "aria-label": "analisa.papanAnalisis.resolusi" });
  assert.deepEqual(resolusi.findAllByType("option").map((node) => node.props.value), ["720x720", "1080x1080", "720x1280", "1280x720"]);
  assert.deepEqual(view.root.findByProps({ "aria-label": "analisa.papanAnalisis.fps" }).findAllByType("option").map((node) => node.props.value), [24, 30, 60]);
  const toggle = view.root.findAll((node) => node.props.role === "switch")[0];
  const sebelum = toggle.props["aria-checked"];
  act(() => toggle.props.onClick());
  assert.notEqual(view.root.findAll((node) => node.props.role === "switch")[0].props["aria-checked"], sebelum);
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
  act(() => mulai().props.onChange({ target: { value: "99" } }));
  assert.equal(mulai().props.value, 2);
  assert.equal(akhir().props.value, 2);
  act(() => akhir().props.onChange({ target: { value: "-4" } }));
  assert.equal(akhir().props.value, 2);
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
