import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import React from "react";
import TestRenderer from "react-test-renderer";
import { riwayatDariPgn } from "../src/halaman/PapanAnalisis/posisi.js";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const { act } = TestRenderer;
const downloads = [];
const opsiPratinjau = [];
let mode = "success";
const encoder = {
  pilihMimeVideo: () => "video/webm",
  ekstensiVideo: (mime) => String(mime).includes("mp4") ? "mp4" : "webm",
  namaBerkasVideo: () => "maestro-chess.webm",
  unduhVideo: (blob, nama, url) => { downloads.push({ blob, nama, url }); return true; },
  rekamVideo: async ({ signal }) => {
    if (mode === "error") throw new Error("codec tidak tersedia");
    if (mode === "cancel") {
      await new Promise((resolve) => signal.addEventListener("abort", resolve, { once: true }));
      return { cancelled: true };
    }
    const mp4 = mode === "mp4";
    const mimeType = mp4 ? "video/mp4" : "video/webm";
    const extension = mp4 ? "mp4" : "webm";
    return {
      blob: new Blob(["video"], { type: mimeType }), mimeType,
      extension, namaBerkas: `maestro-chess.${extension}`, frames: 1,
    };
  },
};
const muat = buatPemuatJsx({
  "src/modul/profil/index.js": { useKartuPemain: () => null },
  "src/halaman/PapanAnalisis/logika/videoRenderer.js": {
    gambarVideoFrame: async (args) => { opsiPratinjau.push(args.opsi); }, siapkanAsetVideo: async () => ({}),
  },
  "src/halaman/PapanAnalisis/logika/videoAudio.js": {
    buatKanalAudioVideo: () => ({
      mulai: () => ({ stream: null, catatan: [] }), putarLangkah: async () => true, hentikan() {},
    }),
  },
  "src/halaman/PapanAnalisis/logika/videoEncoder.js": encoder,
  "src/components/svg/index.js": { IkonSilangKecil: () => null, IkonVideoSorotan: () => null },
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

function denganObjectUrl(t) {
  const apiUrl = globalThis.URL;
  const createAsli = apiUrl.createObjectURL;
  const revokeAsli = apiUrl.revokeObjectURL;
  const direvoke = [];
  let nomor = 0;
  apiUrl.createObjectURL = () => `blob:video-${++nomor}`;
  apiUrl.revokeObjectURL = (url) => { direvoke.push(url); };
  t.after(() => {
    if (createAsli === undefined) delete apiUrl.createObjectURL;
    else apiUrl.createObjectURL = createAsli;
    if (revokeAsli === undefined) delete apiUrl.revokeObjectURL;
    else apiUrl.revokeObjectURL = revokeAsli;
  });
  return direvoke;
}

test("rail menempatkan Video tepat setelah Report dengan gaya strip yang sama", () => {
  const source = readFileSync(new URL("../src/halaman/PapanAnalisis/PanelAnalisis.jsx", import.meta.url), "utf8");
  assert.match(source, /items=\{\["engine", "report", "video", "setting"\]\}/);
  assert.match(source, /sub === "video"/);
  assert.match(source, /const stripTombol/);
});

test("panel Video hanya menampilkan pengaturan Output tanpa grup pemain atau audio", (t) => {
  denganDocument(t);
  const view = renderPanel();
  t.after(() => act(() => view.unmount()));
  assert.equal(view.root.findAllByProps({ "data-uji": "panel-video" }).length, 1);
  assert.equal(view.root.findAll((node) => node.props.role === "switch").length, 0);
  const prefiks = "analisa.papanAnalisis.";
  assert.deepEqual(view.root.findAllByType("h3").map(teks), [
    `${prefiks}videoPratinjau`, `${prefiks}output`,
  ]);
  const kasus = [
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
});

test("seluruh isi video memakai satu scroll tanpa scroll internal OUTPUT", (t) => {
  denganDocument(t);
  const view = renderPanel();
  t.after(() => act(() => view.unmount()));
  const panel = view.root.findByProps({ "data-uji": "panel-video" });
  const output = view.root.findByType("fieldset");
  assert.match(panel.props.className, /overflow-y-auto/);
  assert.doesNotMatch(output.props.className, /overflow-y-auto/);
  assert.doesNotMatch(output.props.className, /min-h-\[120px\]/);
  assert.doesNotMatch(output.props.className, /flex-1/);
  assert.match(output.props.className, /shrink-0/);
});

test("preferensi global dan grup pemain/audio tidak dirender sebagai kontrol mandiri", (t) => {
  denganDocument(t);
  const view = renderPanel();
  t.after(() => act(() => view.unmount()));
  const prefiks = "analisa.papanAnalisis.";
  for (const kunci of [
    "setBidak", "temaPapan", "temaAntarmuka", "hitamDiBawah", "highlightLangkah",
    "animasiBidak", "evaluationBar", "lencanaLangkah", "saranPanah", "panahBalasan",
    "suaraLangkah", "namaPemain", "avatarProfil", "gelar", "benderaNegara",
    "bidakDimakan", "narration", "musikLatar",
  ]) {
    assert.equal(pemicuDropdown(view, `${prefiks}${kunci}`), undefined, kunci);
    assert.equal(view.root.findAllByProps({ "aria-label": `${prefiks}${kunci}` }).length, 0, kunci);
  }
});

test("perubahan preferensi global langsung ikut ke opsi pratinjau dan ekspor", async (t) => {
  denganDocument(t);
  opsiPratinjau.length = 0;
  const preferensi = {
    highlightLangkah: true, animasiBidak: true, evaluationBar: true,
    lencanaLangkah: true, saranPanah: true, panahBalasan: true, audioLangkah: true,
  };
  const view = renderPanel({
    setBidak: "cburnett", temaPapan: 0, tema: "dark", orientasi: "w",
    preferensiVideo: preferensi,
  });
  t.after(() => act(() => view.unmount()));
  assert.equal(opsiPratinjau.at(-1)?.setBidak, "cburnett");
  assert.equal(opsiPratinjau.at(-1)?.hitamDiBawah, false);

  await act(async () => {
    view.update(React.createElement(PanelVideo, {
      ...props,
      setBidak: "set-baru", temaPapan: 1, tema: "light", orientasi: "b",
      preferensiVideo: {
        highlightLangkah: false, animasiBidak: false, evaluationBar: false,
        lencanaLangkah: false, saranPanah: false, panahBalasan: false, audioLangkah: false,
      },
    }));
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  const opsi = opsiPratinjau.at(-1);
  assert.equal(opsi?.setBidak, "set-baru");
  assert.equal(opsi?.temaPapan, 1);
  assert.equal(opsi?.tema, "light");
  assert.equal(opsi?.hitamDiBawah, true);
  for (const kunci of [
    "highlightLangkah", "animasiBidak", "evaluationBar", "lencanaLangkah",
    "saranPanah", "panahBalasan", "audioLangkah",
  ]) assert.equal(opsi?.[kunci], false, kunci);
});

test("ekspor menampilkan banner WebM tanpa unduhan otomatis dan melepaskan URL saat ditutup", async (t) => {
  denganDocument(t);
  const direvoke = denganObjectUrl(t);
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
  assert.equal(downloads.length, 0);
  const clip = view.root.findByProps({ "data-uji": "toast-clip-video" });
  assert.equal(clip.props.style.position, "fixed");
  assert.equal(clip.props.style.top, "16px");
  assert.equal(clip.props.style.right, "16px");
  assert.equal(clip.props.style.zIndex, 60);
  assert.equal(clip.props.style.pointerEvents, "none");
  const cssAnalisa = readFileSync(new URL("../src/halaman/Analisa/analisa.css", import.meta.url), "utf8");
  const aturanToast = cssAnalisa.match(/\.toast-clip\s*\{([^}]+)\}/);
  assert.ok(aturanToast);
  assert.match(aturanToast[1], /position:\s*fixed/);
  assert.match(aturanToast[1], /top:\s*16px/);
  assert.match(aturanToast[1], /right:\s*16px/);
  assert.match(aturanToast[1], /z-index:\s*60/);
  assert.match(aturanToast[1], /pointer-events:\s*none/);
  const banner = view.root.findByProps({ "data-uji": "banner-video-sorotan" });
  assert.equal(banner.props.style.pointerEvents, "auto");
  assert.match(teks(banner), /videoSorotan/);
  assert.match(teks(banner), /maestro-chess\.webm/);
  assert.match(teks(banner), /WEBM/);
  assert.equal(view.root.findAllByProps({ "data-uji": "lubang-film" }).length, 72);
  assert.equal(view.root.findAllByProps({ role: "checkbox" }).length, 0);
  const status = view.root.findByProps({ "data-uji": "status-video" });
  assert.match(JSON.stringify(status.children), /maestro-chess\.webm/);

  act(() => view.root.findByProps({ "data-uji": "unduh-banner-video" }).props.onClick());
  assert.equal(downloads.length, 1);
  assert.equal(downloads[0].nama, "maestro-chess.webm");
  assert.equal(downloads[0].url, "blob:video-1");
  act(() => view.root.findByProps({ "data-uji": "tutup-banner-video" }).props.onClick());
  assert.deepEqual(direvoke, ["blob:video-1"]);
  assert.equal(view.root.findAllByProps({ "data-uji": "banner-video-sorotan" }).length, 0);
});

test("banner memakai ekstensi MP4 aktual dan membersihkan URL pada ekspor baru serta unmount", async (t) => {
  denganDocument(t);
  const direvoke = denganObjectUrl(t);
  mode = "mp4";
  downloads.length = 0;
  const view = renderPanel();
  let unmounted = false;
  t.after(() => { if (!unmounted) act(() => view.unmount()); });
  const jalankanEkspor = async () => {
    await act(async () => {
      view.root.findByProps({ "data-uji": "ekspor-video" }).props.onClick();
      await new Promise((resolve) => setTimeout(resolve, 0));
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
  };
  await jalankanEkspor();
  assert.match(teks(view.root.findByProps({ "data-uji": "banner-video-sorotan" })), /MP4/);
  assert.equal(downloads.length, 0);
  act(() => view.root.findByProps({ "data-uji": "unduh-banner-video" }).props.onClick());
  assert.equal(downloads[0].nama, "maestro-chess.mp4");
  assert.equal(downloads[0].url, "blob:video-1");

  mode = "success";
  await jalankanEkspor();
  assert.deepEqual(direvoke, ["blob:video-1"]);
  assert.match(teks(view.root.findByProps({ "data-uji": "banner-video-sorotan" })), /WEBM/);
  assert.equal(downloads.length, 1);

  act(() => view.unmount());
  unmounted = true;
  assert.deepEqual(direvoke, ["blob:video-1", "blob:video-2"]);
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

test("grup Informasi Pemain dan Audio tidak menampilkan kontrol atau catatan", (t) => {
  denganDocument(t);
  const view = renderPanel({ preferensiVideo: { narration: true, musik: true } });
  t.after(() => act(() => view.unmount()));
  const paragraf = view.root.findAllByType("p").map(teks).join(" ");
  assert.doesNotMatch(paragraf, /audioHookBelumAktif|audioCatatan/);
  assert.equal(view.root.findAll((node) => node.props.role === "switch").length, 0);
  assert.ok(view.root.findAllByType("h3").some((node) => teks(node).endsWith("output")));
});
