import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { runInThisContext } from "node:vm";
import React from "react";
import * as lucide from "lucide-react";
import TestRenderer from "react-test-renderer";
import ts from "typescript";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const pemuatAtribusi = buatPemuatJsx({}, { "lucide-react": lucide });
const bahasaAtribusi = pemuatAtribusi("src/app/attributions/BahasaAtribusi.tsx");
const RingkasanMIT = pemuatAtribusi("src/app/attributions/RingkasanLisensiMIT.jsx").default;
const TeksLisensiMIT = pemuatAtribusi("src/app/attributions/TeksLisensiMIT.jsx").default;
const railModule = pemuatAtribusi("src/app/attributions/RailAtribusi.tsx");

const nodeRequire = createRequire(import.meta.url);
const filename = new URL("../src/app/attributions/page.tsx", import.meta.url);
const compiled = ts.transpileModule(readFileSync(filename, "utf8"), {
  fileName: filename.pathname,
  compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const factory = runInThisContext(`(function (require, module, exports, process) {\n${compiled}\n})`);
const Link = ({ children, ...props }) => React.createElement("a", props, children);

function renderPage(basePath = "") {
  const pageModule = { exports: {} };
  let attributionStylesheetLoaded = false;
  factory((id) => {
    if (id === "next/link") return { default: Link };
    if (id === "./RingkasanLisensiMIT") return { default: RingkasanMIT };
    if (id === "./TeksLisensiMIT") return { default: TeksLisensiMIT };
    if (id === "./BahasaAtribusi") return bahasaAtribusi;
    if (id === "../../styles/ringkasan-lisensi-mit.css") { readFileSync(new URL(id, filename)); return {}; }
    if (id === "./RailAtribusi") return railModule;
    if (id === "../../styles/attributions.css") {
      // Node does not load CSS; still fail if the imported stylesheet is missing.
      readFileSync(new URL(id, filename));
      attributionStylesheetLoaded = true;
      return {};
    }
    if (id === "react/jsx-runtime") return nodeRequire(id);
    throw new Error(`Unexpected attribution dependency: ${id}`);
  }, pageModule, pageModule.exports, { env: { NEXT_PUBLIC_BASE_PATH: basePath } });
  assert.ok(attributionStylesheetLoaded, "the attribution page must import its attribution stylesheet");
  return {
    renderer: TestRenderer.create(React.createElement(pageModule.exports.default)),
    metadata: pageModule.exports.metadata,
  };
}

function lingkunganBahasa(awal) {
  const nama = ["localStorage", "window", "document"];
  const lama = nama.map((kunci) => Object.getOwnPropertyDescriptor(globalThis, kunci));
  const data = new Map(awal ? [["maestro-chess-bahasa", awal]] : []);
  const listener = new Set();
  const meta = { content: "", getAttribute(kunci) { return kunci === "content" ? this.content : null; }, setAttribute(kunci, nilai) { if (kunci === "content") this.content = nilai; } };
  const document = { title: "", documentElement: { lang: "id" }, querySelector: (selektor) => selektor === 'meta[name="description"]' ? meta : null };
  const localStorage = { getItem: (kunci) => data.get(kunci) ?? null, setItem: (kunci, nilai) => data.set(kunci, nilai) };
  const window = { addEventListener: (event, fungsi) => { if (event === "storage") listener.add(fungsi); }, removeEventListener: (event, fungsi) => { if (event === "storage") listener.delete(fungsi); } };
  for (const [kunci, nilai] of Object.entries({ localStorage, window, document })) Object.defineProperty(globalThis, kunci, { configurable: true, value: nilai });
  return {
    document, meta,
    ubah(nilai) {
      if (nilai === null) data.clear(); else localStorage.setItem("maestro-chess-bahasa", nilai);
      for (const fungsi of listener) fungsi({ key: nilai === null ? null : "maestro-chess-bahasa" });
    },
    pulihkan() {
      nama.forEach((kunci, indeks) => {
        if (lama[indeks]) Object.defineProperty(globalThis, kunci, lama[indeks]);
        else delete globalThis[kunci];
      });
    },
  };
}

function text(node) {
  if (typeof node === "string") return node;
  if (node.props?.["aria-hidden"] === "true" || node.props?.className?.split(/\s+/).includes("sr-only")) return "";
  return node.children.map(text).join("");
}

function teksMentah(node) {
  return typeof node === "string" ? node : node.children.map(teksMentah).join("");
}

function paragrafLisensi(isi) {
  return isi.trim().split(/\r?\n\s*\r?\n/).slice(1).map((bagian) => bagian.replace(/\s+/g, " ").trim());
}

const localPaths = [
  "licenses/maestro-chess-MIT.txt",
  "licenses/chessclub-MIT.txt",
  "licenses/brilliant-chess-MIT.txt",
  "licenses/chess-game-reviewer-MIT.txt",
  "engine/maia3/LICENSE-maia-chess-GPL-3.0.txt",
  "engine/maia3/LICENSE-onnxruntime-MIT.txt",
  "engine/maia3/README.md",
  "engine/source/COPYING.txt",
  "engine/source/maestro-fairy-build/LICENSE-open-chess",
  "engine/source/maestro-fairy-build/README.md",
  "engine/source/AUTHORS.txt",
  "engine/source/stockfish.js-efc5758a1cf72ec7644fa771a1f17fcbfdae410e-no-networks.tar.gz",
  "engine/source/stockfish.js-215df8c6a72847e306644d399733de18fb8e0d6c-source-only.tar.gz",
  "engine/source/stockfish.js-602fd7e1a571a2be71f242942db90483731f2a1f-source-only.tar.gz",
  "engine/source/stockfish.js-082eeba46b0c5f8f8065e5386750aa0ecfa2062c.tar.gz",
  "engine/source/stockfish.js-93c994592dcf3b4b21052ab925e9b534df9c0918.tar.gz",
  "engine/source/stockfish.js-0d5dd7944f88c817c07a26bc4fb1905d5f9c46d6.tar.gz",
  "engine/nn-5af11540bbfe.nnue",
  "engine/source/nn-9067e33176e8.nnue",
  "engine/source/nn-61e7af4bb97d.nnue",
  "licenses/lichess-AGPL-3.0.txt",
  "licenses/chess-openings-CC0.txt",
  "licenses/flag-icons-MIT.txt",
  "licenses/geist-OFL-1.1.txt",
  "licenses/archivo-OFL-1.1.txt",
  "licenses/ibm-plex-mono-OFL-1.1.txt",
];
const externalUrls = [
  "https://github.com/Delta-Polder-Indonesia/ChessClub",
  "https://github.com/Delta-Polder-Indonesia/Ekstensi-CSS-Viewer---periksa-salin-CSS",
  "https://github.com/Delta-Polder-Indonesia/Maestro-Chess",
  "https://github.com/Delta-Polder-Indonesia/developer-code",
  "https://upload.wikimedia.org/wikipedia/commons/9/90/National_emblem_of_Indonesia_Garuda_Pancasila.svg",
  "https://github.com/wdeloo/Brilliant-Chess",
  "https://github.com/SheyBoiCarti/ChessGameReviewer",
  "https://github.com/nmrugg/stockfish.js",
  "https://github.com/ianfab/Fairy-Stockfish",
  "https://github.com/jupiutrera/open-chess",
  "https://github.com/CSSLab/maia-platform-frontend/tree/0013cc8e6ec52c88f5b3d694781d4cc8427cb91a",
  "https://github.com/Psyyke/A.C.A.S/tree/aa2b26ac3b64bd98a8d24159381c4c590d88e2f1",
  "https://en.wikipedia.org/wiki/User:Cburnett",
  "https://creativecommons.org/licenses/by-sa/3.0/",
  "https://github.com/lichess-org/lila/tree/master/public/sound/standard",
  "https://github.com/lichess-org/lila/tree/master/public/sound",
  "https://github.com/franciscoBSalgueiro/en-croissant",
  "https://github.com/lichess-org/chess-openings",
  "https://database.lichess.org/#puzzles",
  "https://www.chess.com/daily-puzzle",
  "https://github.com/samuraitruong/chess.com-daily-puzzle",
  "https://github.com/lipis/flag-icons",
  "https://github.com/vercel/geist-font",
  "https://github.com/Omnibus-Type/Archivo",
  "https://github.com/IBM/plex",
  "https://github.com/codebucks27/Next.js-Developer-Portfolio-Starter-Code",
];

test("attributions are an article with a clear heading hierarchy and nine labelled cards", () => {
  const { renderer, metadata } = renderPage();
  assert.equal(metadata.title, "Atribusi dan Lisensi — Maestro Chess");
  assert.equal(text(renderer.root.findByType("h1")), "Atribusi dan Lisensi");
  // The root body is overflow-hidden. Keep this route as the viewport's own
  // scrolling area so in-page links cannot scroll the hidden body too.
  const main = renderer.root.findByType("main");
  assert.equal(main.props["data-base-path"], undefined);
  assert.match(main.props.className, /\bfixed\b/);
  assert.match(main.props.className, /\boverflow-y-auto\b/);
  assert.equal(main.props.style, undefined);
  const cards = renderer.root.findAllByType("article").filter((node) => node.props["aria-labelledby"]);
  const titles = ["Antarmuka & analisis", "Engine Stockfish", "Bendera & huruf", "Bidak catur", "Suara papan", "Buku pembukaan", "Teka-teki", "Maia 3", "Variants & Fairy-Stockfish"];
  assert.deepEqual(renderer.root.findAllByType("h2").map(text), ["Lisensi MIT", "Lisensi MIT", "Komponen utama", "Komponen & aset lainnya", "Kode sumber dan jaringan NNUE", "Catatan merek", "Pembaruan proyek"]);
  assert.deepEqual(renderer.root.findAllByType("h3").map(text), ["Izin", "Keterbatasan", "Ketentuan", ...titles, "Kode sumber Stockfish", "Jaringan NNUE"]);
  assert.equal(cards.length, titles.length);
  cards.forEach((card, index) => {
    const heading = card.findByProps({ id: card.props["aria-labelledby"] });
    assert.equal(heading.type, "h3");
    assert.equal(text(heading), titles[index]);
    assert.ok(card.findAllByType("a").length > 0, `${titles[index]} has attribution links`);
  });
  const section = renderer.root.findByProps({ id: "daftar-atribusi" });
  assert.equal(section.props["aria-label"], "Daftar komponen dan aset");
  const links = renderer.root.findAllByType("a");
  assert.ok(links.some((link) => link.props.href === "#konten-atribusi"));
  assert.ok(links.some((link) => link.props.href === "#daftar-atribusi"));
  assert.ok(links.some((link) => link.props.href === "/"));
  assert.deepEqual(renderer.root.findAllByType("nav").map((nav) => nav.props["aria-label"]), ["Indeks lembar", "Tautan footer"]);
  assert.equal(renderer.root.findAllByProps({ className: "atribusi-nav" }).length, 0);
  for (const link of links.filter((item) => item.props.href?.startsWith("#"))) {
    assert.equal(renderer.root.findAll((node) => typeof node.type === "string" && node.props.id === link.props.href.slice(1)).length, 1, link.props.href);
  }
  renderer.unmount();
});

test("section headers use sequential numbers and the same ruler design in Indonesian and English", () => {
  const { renderer } = renderPage();
  const headers = renderer.root.findAllByProps({ className: "atribusi-section-head" });
  assert.equal(headers.length, 4);
  assert.deepEqual(headers.map((header) => teksMentah(header.findAllByType("span")[0])), ["01 / INDEKS", "02 / LANJUTAN", "03 / SUMBER", "04 / MEREK"]);
  assert.deepEqual(headers.map((header) => text(header.findByType("h2"))), ["Komponen utama", "Komponen & aset lainnya", "Kode sumber dan jaringan NNUE", "Catatan merek"]);
  assert.ok(headers.every((header) => header.findByType("h2").props.className === "judul-halaman-artikel"));
  const merek = renderer.root.findByProps({ id: "catatan-merek" });
  assert.equal(merek.props["aria-labelledby"], "judul-catatan-merek");
  assert.equal(headers[3].parent, merek);
  assert.equal(headers[3].findByType("h2").props.id, merek.props["aria-labelledby"]);
  assert.equal(merek.findByProps({ className: "atribusi-merek-isi" }).findAllByType("p").length, 3);
  const css = readFileSync(new URL("../src/styles/attributions.css", import.meta.url), "utf8");
  assert.match(css, /\.atribusi-section-head::before\s*\{[^}]*position:\s*absolute;[^}]*top:\s*0;[^}]*height:\s*7px;[^}]*repeating-linear-gradient/);
  assert.match(css, /\.atribusi-section-head > span\s*\{[^}]*color:\s*var\(--color-akselen\)/);
  assert.match(css, /\.atribusi-section-head > span:not\(:first-child\)\s*\{[^}]*margin-left:\s*auto;[^}]*color:\s*var\(--color-muted\)/);
  assert.match(css, /@media \(min-width: 1024px\)\s*\{[\s\S]*?\.atribusi-item, \.atribusi-section-head, \.atribusi-merek-isi \{ padding-left: 40px; padding-right: 40px/);
  renderer.unmount();
});

test("the footer keeps a single link back to the application", () => {
  for (const basePath of ["", "/Maestro-Chess"]) {
    const { renderer } = renderPage(basePath);
    const links = renderer.root.findAllByType("a");
    const homeLinks = links.filter((link) => link.props.href === "/");
    assert.deepEqual(homeLinks.filter((link) => link.props.className !== "atribusi-rail-logo").map(text), ["Beranda"]);
    assert.equal(renderer.root.findByProps({ "aria-label": "Tautan footer" }).findAllByType("a").filter((link) => link.props.href === "/").length, 1);
    assert.ok(!links.some((link) => ["Maestro Chess — Beranda", "Kembali ke Maestro Chess"].includes(link.props["aria-label"])));
    assert.ok(!text(renderer.root).includes("Kembali ke aplikasi"));
    renderer.unmount();
  }
});

test("the header uses the local Garuda emblem and the editorial image appears only in the bottom banner", () => {
  for (const basePath of ["", "/Maestro-Chess"]) {
    const { renderer } = renderPage(basePath);
    assert.equal(renderer.root.findByType("main").props["data-base-path"], basePath || undefined);
    const header = renderer.root.findByType("header");
    const kop = renderer.root.findByProps({ className: "atribusi-kop" });
    const images = renderer.root.findAllByType("img");
    assert.deepEqual(images.map((image) => image.props.src), [`${basePath}/images/garuda-pancasila.svg`, `${basePath}/images/atribusi-editorial.jpg`]);
    assert.equal(header.parent, kop);
    assert.equal(header.findByType("img"), images[0]);
    assert.equal(images[0].props.alt, "Lambang Garuda Pancasila");
    assert.equal(images[0].props.width, 100);
    assert.equal(images[0].props.height, 100);
    assert.equal(images[0].props.draggable, false);
    assert.deepEqual(header.children.map((node) => typeof node.type === "string" ? node.type : node.findByType("img").type), ["img", "p", "h1", "p"]);
    assert.equal(text(header.findByProps({ className: "atribusi-hero-proyek" })), "Maestro Chess");
    assert.equal(text(header.findByType("h1")), "Atribusi dan Lisensi");
    assert.equal(text(header.findByProps({ className: "atribusi-hero-meta" })), "Dokumen: MC/ATR/2026/01 · Pembaruan: 2026");
    assert.equal(header.findAllByType("nav").length, 0);
    assert.equal(renderer.root.findAllByProps({ "aria-label": "Bagian halaman" }).length, 0);
    assert.deepEqual(kop.children, [header]);
    assert.equal(renderer.root.findAllByProps({ className: "atribusi-pembuka" }).length, 0);
    assert.ok(!text(renderer.root).includes("Terima kasih kepada pembuat perangkat lunak dan aset yang digunakan dalam aplikasi analisa mandiri ini."));
    assert.equal(renderer.root.findAllByProps({ className: "atribusi-strip" }).length, 0);
    assert.equal(kop.parent.children[1], renderer.root.findByType(TeksLisensiMIT));
    assert.equal(kop.parent.children[2], renderer.root.findByType(RingkasanMIT));
    const banner = renderer.root.findByProps({ "aria-labelledby": "judul-pembaruan" });
    assert.equal(banner.findByType("img"), images[1]);
    assert.equal(images[1].props.alt, "");
    assert.equal(images[1].props["aria-hidden"], "true");
    assert.equal(images[1].props.loading, "lazy");
    const article = renderer.root.findByProps({ id: "konten-atribusi" });
    assert.ok(article.children.indexOf(renderer.root.findByProps({ id: "catatan-merek" })) < article.children.indexOf(banner));
    assert.equal(article.children.at(-1), banner);
    assert.equal(article.parent.children.at(-1), renderer.root.findByProps({ className: "atribusi-footer landing-garis" }));
    renderer.unmount();
  }
});

test("teks lisensi MIT mandiri ditampilkan tepat di bawah kop tanpa mengubah sumber lisensi", () => {
  const { renderer } = renderPage();
  const panel = renderer.root.findByProps({ className: "atribusi-teks-lisensi" });
  const judul = panel.findByType("h2");
  assert.equal(panel.props["aria-labelledby"], judul.props.id);
  assert.equal(judul.props.id, "judul-teks-lisensi-mit");
  assert.equal(text(judul), "Lisensi MIT");
  assert.deepEqual(panel.findAllByType("p").map(text), [
    "Hak cipta (c) 2026 Delta Polder Indonesia",
    'Dengan ini diberikan izin, tanpa biaya, kepada siapa pun yang memperoleh salinan perangkat lunak ini dan file dokumentasi terkait ("Perangkat Lunak"), untuk menggunakan Perangkat Lunak tanpa batasan, termasuk namun tidak terbatas pada hak untuk menggunakan, menyalin, memodifikasi, menggabungkan, menerbitkan, mendistribusikan, mensublisensikan, dan/atau menjual salinan Perangkat Lunak, dan untuk mengizinkan orang-orang yang menerima Perangkat Lunak untuk melakukannya, dengan tunduk pada ketentuan berikut:',
    "Pemberitahuan hak cipta di atas dan pemberitahuan izin ini harus disertakan dalam semua salinan atau bagian substansial dari Perangkat Lunak.",
    'PERANGKAT LUNAK INI DISEDIAKAN "SEBAGAIMANA ADANYA", TANPA GARANSI APA PUN, BAIK TERSURAT MAUPUN TERSIRAT, TERMASUK NAMUN TIDAK TERBATAS PADA GARANSI KELAYAKAN DAGANG, KESESUAIAN UNTUK TUJUAN TERTENTU, DAN TIDAK ADANYA PELANGGARAN HAK CIPTA. DALAM KEADAAN APA PUN, PENULIS ATAU PEMEGANG HAK CIPTA TIDAK BERTANGGUNG JAWAB ATAS KLAIM, KERUSAKAN, ATAU TANGGUNG JAWAB LAINNYA, BAIK DALAM TINDAKAN KONTRAK, PERBUATAN MELANGGAR HUKUM, ATAU LAINNYA, YANG TIMBUL DARI ATAU SEHUBUNGAN DENGAN PERANGKAT LUNAK ATAU PENGGUNAAN ATAU TRANSAKSI LAINNYA DALAM PERANGKAT LUNAK TERSEBUT.',
  ]);
  assert.equal(panel.findAllByType("a").length, 0);
  assert.ok(panel.findAllByType("p").every((paragraf) => paragraf.props.className === "kartu-paragraf"));
  const css = readFileSync(new URL("../src/styles/attributions.css", import.meta.url), "utf8");
  const aturanTeks = css.match(/\.atribusi-teks-lisensi\s*\{([^}]+)\}/)?.[1];
  assert.ok(aturanTeks);
  assert.match(aturanTeks, /width:\s*100%/);
  assert.match(aturanTeks, /max-width:\s*1300px/);
  assert.match(aturanTeks, /height:\s*auto/);
  assert.match(aturanTeks, /margin:\s*0 auto;/);
  assert.match(aturanTeks, /padding:\s*0 24px 24px/);
  assert.match(aturanTeks, /border-bottom:\s*1px solid var\(--garis\)/);
  assert.doesNotMatch(aturanTeks, /font-family|font-size|line-height|color:/);
  assert.doesNotMatch(css, /\.atribusi-teks-lisensi\s*\{[^}]*margin-bottom:\s*(?:24|32)px/);
  assert.doesNotMatch(css, /\.atribusi-teks-lisensi p/);
  assert.match(css, /\.atribusi \.kartu-paragraf\s*\{[^}]*font-size:\s*15px;\s*line-height:\s*1\.65/);
  assert.match(css, /\.atribusi \.kartu-paragraf \+ \.kartu-paragraf\s*\{[^}]*margin-top:\s*12px/);
  renderer.unmount();
});

test("attributions use the same preference key as the application without importing its dictionaries", () => {
  const aplikasi = readFileSync(new URL("../src/lib/i18n.jsx", import.meta.url), "utf8");
  const preferensi = pemuatAtribusi("src/lib/bahasaAplikasi.js");
  assert.equal(preferensi.KUNCI_BAHASA, "maestro-chess-bahasa");
  assert.ok(aplikasi.includes(`const KUNCI_BAHASA = "${preferensi.KUNCI_BAHASA}"`));
  const provider = readFileSync(new URL("../src/app/attributions/BahasaAtribusi.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(provider, /i18n\.jsx|terjemahan/);
});

test("attributions follow the shared English preference, update metadata and switch back to Indonesian", () => {
  const lingkungan = lingkunganBahasa("en");
  let renderer;
  try {
    TestRenderer.act(() => { ({ renderer } = renderPage("/Maestro-Chess")); });
    assert.equal(text(renderer.root.findByType("h1")), "Attributions and Licenses");
    assert.equal(text(renderer.root.findByProps({ className: "atribusi-hero-meta" })), "Document: MC/ATR/2026/01 · Updated: 2026");
    assert.equal(renderer.root.findByType("header").findByType("img").props.alt, "Garuda Pancasila emblem");
    assert.deepEqual(renderer.root.findAllByType("nav").map((nav) => nav.props["aria-label"]), ["Page index", "Footer links"]);
    assert.equal(renderer.root.findByProps({ className: "atribusi-rail-logo" }).props.title, "Back to home");
    assert.equal(renderer.root.findAllByType("section").find((section) => section.props.id === "daftar-atribusi").props["aria-label"], "List of components and assets");
    assert.equal(text(renderer.root.findByProps({ id: "judul-antarmuka" })), "Interface & analysis");
    assert.equal(text(renderer.root.findByProps({ id: "judul-bendera" })), "Flags & fonts");
    assert.equal(text(renderer.root.findByProps({ id: "judul-sumber-stockfish" })), "Source code and NNUE networks");
    assert.deepEqual(renderer.root.findAllByProps({ className: "atribusi-section-head" }).map((header) => teksMentah(header.findAllByType("span")[0])), ["01 / INDEX", "02 / CONTINUED", "03 / SOURCES", "04 / TRADEMARKS"]);
    assert.equal(text(renderer.root.findByProps({ id: "judul-catatan-merek" })), "Trademark notices");
    assert.equal(text(renderer.root.findByProps({ id: "judul-pembaruan" })), "Project updates");
    assert.equal(text(renderer.root.findByProps({ className: "atribusi-pembaruan-pesan mt-3" })), "Open license; credit to the original creators must be included when copying or modifying this code.");
    assert.ok(text(renderer.root).includes("Each component remains subject to its own license."));
    for (const indonesia of ["Komponen utama", "Bendera & huruf", "Dikembangkan oleh", "Catatan merek", "Pembaruan proyek"]) assert.ok(!text(renderer.root).includes(indonesia), indonesia);
    assert.ok(renderer.root.findAllByType("a").filter((link) => link.props.target === "_blank").every((link) => text(link.findByProps({ className: "sr-only" }).children[0]) === " (opens in a new tab)"));
    const sumber = renderer.root.findAllByType("a").find((link) => link.props.href?.endsWith(".tar.gz"));
    assert.equal(sumber.props["aria-label"], "Stockfish source code 16");
    assert.equal(lingkungan.document.documentElement.lang, "en");
    assert.equal(lingkungan.document.title, "Attributions and Licenses — Maestro Chess");
    assert.equal(lingkungan.meta.content, "Attributions, licenses, and source code for the software and assets used by Maestro Chess.");

    const panel = renderer.root.findByProps({ className: "atribusi-teks-lisensi" });
    assert.equal(text(panel.findByType("h2")), "MIT License");
    const sumberLisensi = readFileSync(new URL("../LICENSE", import.meta.url), "utf8");
    const lisensi = paragrafLisensi(sumberLisensi);
    // Git can check out text with CRLF on Windows; do not add trailing spaces to paragraphs.
    assert.deepEqual(paragrafLisensi(sumberLisensi.replace(/\r?\n/g, "\r\n")), lisensi);
    assert.deepEqual(panel.findAllByType("p").map(text), lisensi);
    const ringkasan = renderer.root.findByProps({ className: "ringkasan-mit" });
    assert.deepEqual(ringkasan.findAllByType("h3").map(text), ["Permissions", "Limitations", "Conditions"]);
    assert.equal(ringkasan.findByType("a").props.href, "/Maestro-Chess/licenses/maestro-chess-MIT.txt");
    assert.equal(text(ringkasan.findByType("a")), "Read the full MIT License");

    TestRenderer.act(() => lingkungan.ubah("id"));
    assert.equal(text(renderer.root.findByType("h1")), "Atribusi dan Lisensi");
    assert.equal(text(panel.findByType("h2")), "Lisensi MIT");
    assert.equal(lingkungan.document.documentElement.lang, "id");
    assert.equal(lingkungan.document.title, "Atribusi dan Lisensi — Maestro Chess");
  } finally {
    if (renderer) TestRenderer.act(() => renderer.unmount());
    lingkungan.pulihkan();
  }
});

test("the letterhead blends into the page without a card and the three shortcut buttons are removed", () => {
  const css = readFileSync(new URL("../src/styles/attributions.css", import.meta.url), "utf8");
  const rule = (selector) => {
    const match = css.match(new RegExp(`${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\{([^}]+)\\}`));
    assert.ok(match, selector);
    return match[1];
  };
  const kop = rule(".atribusi-kop");
  const hero = rule(".atribusi-kop .atribusi-hero");
  const lambang = rule(".atribusi-kop .atribusi-hero-lambang");
  assert.match(kop, /--kop-tinta:\s*#1c1b18/);
  assert.match(kop, /--kop-aksen:\s*#8b2626/);
  assert.match(kop, /--kop-serif:\s*Georgia,\s*"Times New Roman",\s*Times,\s*serif/);
  assert.match(kop, /--kop-mono:\s*"IBM Plex Mono"/);
  assert.match(kop, /font-family:\s*var\(--kop-serif\)/);
  assert.match(kop, /max-width:\s*800px/);
  assert.match(kop, /margin:\s*32px auto/);
  assert.match(kop, /padding:\s*48px 56px 32px/);
  assert.match(kop, /background:\s*transparent/);
  assert.match(kop, /border:\s*0\s*;/);
  assert.doesNotMatch(kop, /box-shadow|border-radius/);
  assert.match(hero, /text-align:\s*center/);
  assert.match(hero, /border-bottom:\s*3px solid var\(--kop-tegas\)/);
  assert.match(rule(".atribusi-kop .atribusi-hero::after"), /bottom:\s*-6px/);
  assert.match(lambang, /width:\s*100px/);
  assert.match(lambang, /height:\s*100px/);
  assert.match(lambang, /padding:\s*0\s*;/);
  assert.match(lambang, /border:\s*0\s*;/);
  assert.match(lambang, /object-fit:\s*contain/);
  assert.match(lambang, /user-select:\s*none/);
  assert.match(lambang, /-webkit-user-select:\s*none/);
  assert.match(lambang, /-webkit-user-drag:\s*none/);
  assert.match(lambang, /-webkit-touch-callout:\s*none/);
  assert.match(rule(".atribusi-kop .atribusi-hero-proyek"), /font-weight:\s*700/);
  assert.match(rule(".atribusi-kop .atribusi-hero-proyek"), /text-transform:\s*uppercase/);
  assert.match(rule(".atribusi-kop .judul-halaman-atas"), /font-size:\s*28px/);
  assert.match(rule(".atribusi-kop .judul-halaman-atas"), /font-weight:\s*400/);
  assert.match(rule(".atribusi-kop .judul-halaman-atas"), /text-transform:\s*uppercase/);
  assert.match(rule(".atribusi-kop .atribusi-hero-meta"), /font:\s*12px\/1\.65 var\(--kop-mono\)/);
  assert.doesNotMatch(css, /\.atribusi-pembuka/);
  assert.match(css, /@media \(max-width: 640px\)\s*\{\s*\.atribusi-kop \{[^}]*padding:\s*28px 20px 24px/);
  assert.match(css, /@media \(max-width: 360px\)\s*\{\s*\.atribusi-kop \.atribusi-hero-meta/);
  assert.doesNotMatch(css, /\.atribusi-nav|\.atribusi-hero-akses|\.atribusi-hero-label|\.atribusi-hero-image|\.atribusi-kicker|\.atribusi-hero-copy/);
});

test("the original grid, MIT panel, cards, rail, footer and banner styles remain outside the letterhead", () => {
  const css = readFileSync(new URL("../src/styles/attributions.css", import.meta.url), "utf8");
  const mit = readFileSync(new URL("../src/styles/ringkasan-lisensi-mit.css", import.meta.url), "utf8");
  const rule = (source, selector) => {
    const match = source.match(new RegExp(`${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\{([^}]+)\\}`));
    assert.ok(match, selector);
    return match[1];
  };
  const page = rule(css, ".atribusi");
  assert.match(page, /--color-heading:\s*#14130f/);
  assert.match(page, /--color-body:\s*#46433a/);
  assert.match(page, /--color-akselen:\s*#d8380f/);
  assert.match(page, /font-family:\s*Archivo/);
  assert.match(page, /background-color:\s*#efeae0/);
  assert.match(page, /background-image:\s*linear-gradient/);
  assert.match(page, /background-size:\s*28px 28px/);
  assert.doesNotMatch(page, /--kop-|Georgia|#f7f4ec|#8b2626/);
  assert.doesNotMatch(rule(css, ".atribusi-lembar"), /max-width|padding|background/);
  const noise = rule(css, ".atribusi::before");
  assert.match(noise, /position:\s*fixed/);
  assert.match(noise, /pointer-events:\s*none/);
  assert.match(noise, /opacity:\s*\.075/);
  assert.match(noise, /mix-blend-mode:\s*multiply/);
  assert.match(noise, /background-image:\s*url\("\/images\/noise\.svg"\)/);
  assert.match(rule(css, ".atribusi[data-base-path]::before"), /background-image:\s*url\("\.\.\/\.\.\/public\/images\/noise\.svg"\)/);
  assert.doesNotMatch(css, /data:image\/svg\+xml/);
  assert.doesNotMatch(css, /\.atribusi-strip/);
  assert.match(rule(css, ".atribusi-item"), /display:\s*grid/);
  assert.match(rule(css, ".atribusi-item-content"), /display:\s*grid/);
  assert.match(css, /@media \(min-width: 768px\)\s*\{\s*\.atribusi-item \{[^}]*grid-template-columns:\s*92px minmax\(0, 1fr\)/);
  assert.match(css, /@media \(min-width: 1024px\)\s*\{\s*\.atribusi-lembar \{ margin-left:\s*56px/);
  assert.match(rule(css, ".atribusi-rail"), /display:\s*none/);
  assert.match(css, /\.atribusi-rail \{[^}]*width:\s*56px/);
  assert.doesNotMatch(rule(css, ".atribusi-merek"), /padding/);
  assert.match(rule(css, ".atribusi-merek-isi"), /padding:\s*24px 24px 36px/);
  assert.match(rule(css, ".atribusi-footer"), /padding:\s*40px 24px 60px/);
  assert.match(rule(css, ".atribusi-footer > section"), /background:\s*#e6e0d3/);
  assert.match(rule(css, ".atribusi-pembaruan"), /background-color:\s*#14130f/);
  assert.match(rule(mit, ".atribusi .ringkasan-mit"), /grid-template-columns:\s*minmax\(0, 1fr\) minmax\(0, 1fr\)/);
  assert.match(rule(mit, ".atribusi .ringkasan-mit-rincian"), /grid-template-columns:\s*repeat\(3, minmax\(0, 1fr\)\)/);
  assert.match(mit, /@media \(max-width: 1100px\)/);
  assert.match(mit, /@media \(max-width: 600px\)/);
});

test("the attribution noise is a local SVG with the original monochrome fractal filter", () => {
  const svg = readFileSync(new URL("../public/images/noise.svg", import.meta.url), "utf8");
  assert.match(svg, /<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="160" height="160">/);
  assert.match(svg, /<filter id="n">/);
  assert.match(svg, /<feTurbulence type="fractalNoise" baseFrequency="0\.9" numOctaves="2" stitchTiles="stitch"\s*\/>/);
  assert.match(svg, /<feColorMatrix type="saturate" values="0"\s*\/>/);
  assert.match(svg, /<rect width="160" height="160" filter="url\(#n\)"\s*\/>/);
  assert.doesNotMatch(svg, /<!DOCTYPE|foreignObject|<script|<image|data:/i);
});

test("the bundled Garuda artwork is local, valid and credited without editor metadata", () => {
  const svg = readFileSync(new URL("../public/images/garuda-pancasila.svg", import.meta.url), "utf8");
  assert.match(svg, /<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="288 0 553\.9 595\.3"/);
  assert.match(svg, /<path /);
  assert.doesNotMatch(svg, /<!DOCTYPE|foreignObject|adobe|<script|<image/i);
  const notices = readFileSync(new URL("../ATTRIBUTIONS", import.meta.url), "utf8");
  assert.ok(notices.includes("public/images/garuda-pancasila.svg"));
  assert.ok(notices.includes("https://github.com/Delta-Polder-Indonesia/developer-code"));
  assert.ok(notices.includes("20c3b0e372bab11328072c0e5df727ceab7a9ab7"));
  assert.ok(notices.includes("https://upload.wikimedia.org/wikipedia/commons/9/90/National_emblem_of_Indonesia_Garuda_Pancasila.svg"));
  assert.ok(existsSync(new URL("../public/images/atribusi-editorial.jpg", import.meta.url)));
});

test("all attribution, license, source and NNUE links survive both static-export base paths", () => {
  for (const basePath of ["", "/Maestro-Chess"]) {
    const { renderer } = renderPage(basePath);
    const links = renderer.root.findAllByType("a");
    const local = links.filter((link) => link.props.href?.startsWith(`${basePath}/licenses/`) || link.props.href?.startsWith(`${basePath}/engine/`));
    assert.deepEqual([...new Set(local.map((link) => link.props.href))].sort(), localPaths.map((path) => `${basePath}/${path}`).sort());
    for (const link of local) {
      assert.equal(link.props.target, undefined, link.props.href);
      if (link.props.href.endsWith(".tar.gz")) {
        const namaSumber = link.props.href.includes("fairy-stockfish") ? "Fairy-Stockfish" : "Stockfish";
        assert.match(link.props["aria-label"], new RegExp(`^Kode sumber ${namaSumber} `));
      }
      if (link.props.href.endsWith(".nnue")) assert.match(link.props["aria-label"], /^Jaringan NNUE /);
    }
    const external = links.filter((link) => link.props.href?.startsWith("https://"));
    assert.deepEqual([...new Set(external.map((link) => link.props.href))].sort(), [...externalUrls].sort());
    for (const link of external) {
      assert.equal(link.props.target, "_blank");
      assert.match(link.props.rel, /\bnoopener\b/);
      assert.match(link.props.rel, /\bnoreferrer\b/);
      assert.ok(link.findAll((node) => node.props.className === "sr-only" && text(node.children[0]).includes("terbuka di tab baru")).length, link.props.href);
    }
    renderer.unmount();
  }
});

test("all local attribution resources exist in public", () => {
  for (const path of localPaths) {
    assert.ok(existsSync(new URL(`../public/${path}`, import.meta.url)), path);
  }
});

test("the bundled fonts retain their full upstream licenses", () => {
  const notices = readFileSync(new URL("../ATTRIBUTIONS", import.meta.url), "utf8");
  for (const [name, packageName] of [["archivo", "archivo"], ["ibm-plex-mono", "ibm-plex-mono"]]) {
    const bundled = readFileSync(new URL(`../public/licenses/${name}-OFL-1.1.txt`, import.meta.url), "utf8");
    const upstream = readFileSync(nodeRequire.resolve(`@fontsource/${packageName}/LICENSE`), "utf8");
    assert.equal(bundled.replace(/\r\n/g, "\n"), upstream.replace(/\r\n/g, "\n"));
    assert.ok(notices.includes(`public/licenses/${name}-OFL-1.1.txt`));
  }
});

test("Variants attribution points to the feature rack and preserves the GPL origin", () => {
  const { renderer } = renderPage();
  const card = renderer.root.findByProps({ id: "fairy-stockfish" });
  const content = text(card).replace(/\s+/g, " ");
  assert.match(content, /open-chess \(GPL-3\.0-or-later\)/);
  assert.match(content, /src\/halaman\/Variants/);
  assert.doesNotMatch(content, /src\/maestro/);
  renderer.unmount();
});

test("copyright, license, engine and trademark notices remain visible", () => {
  const { renderer } = renderPage();
  const content = text(renderer.root).replace(/\s+/g, " ");
  for (const notice of [
    "© 2025–2026 Delta-Polder-Indonesia",
    "© 2025 Delo",
    "f8a21282b2a8e8a44257fba20d4b40f9b9678c38",
    "pemenuhan kewajiban GPL untuk tiap distribusi masih perlu dipastikan",
    "© 2026 Chess Game Reviewer contributors",
    "dilisensikan GPL-3.0",
    "memakai satu utas dan berjalan lokal di peramban",
    "Stockfish 18 Lite (JS 18.0.8) memakai WASM yang sama dengan Stockfish 18 Lite bawaan, dengan pemuat JavaScript berbeda",
    "Salin jaringan yang sesuai ke direktori src/ sumber jika membangun ulang engine",
    "Desain bidak oleh Cburnett",
    "CC BY-SA 3.0",
    "Beberapa nama berkas menggunakan suara yang sama",
    "CC0 1.0",
    "© 2013 Panayiotis Lipiridis",
    "Archivo oleh The Archivo Project Authors",
    "IBM Plex Mono oleh IBM Corp.",
    "© 2020, SIL OFL 1.1",
    "© 2017, SIL OFL 1.1",
    "Nama dan logo Chess.com serta Lichess merupakan merek pemiliknya masing-masing",
  ]) assert.ok(content.includes(notice), notice);
  renderer.unmount();
});


test("ringkasan MIT terpisah mendahului komponen dan menyertakan cakupan serta lisensi lengkap", () => {
  for (const basePath of ["", "/maestro"]) {
    const { renderer } = renderPage(basePath);
    const panel = renderer.root.findByProps({ "aria-labelledby": "judul-lisensi-mit" });
    const isi = text(panel);
    for (const label of ["Lisensi MIT", "Penggunaan komersial", "Modifikasi", "Distribusi", "Penggunaan pribadi", "Tanpa tanggung jawab", "Tanpa garansi", "hak cipta", "pihak ketiga"]) assert.ok(isi.includes(label), label);
    assert.equal(panel.findByType("a").props.href, `${basePath}/licenses/maestro-chess-MIT.txt`);
    const html = JSON.stringify(renderer.toJSON());
    assert.ok(html.indexOf('judul-lisensi-mit') < html.indexOf('"id":"daftar-atribusi"'));
    renderer.unmount();
  }
  assert.equal(readFileSync(new URL("../public/licenses/maestro-chess-MIT.txt", import.meta.url), "utf8"), readFileSync(new URL("../LICENSE", import.meta.url), "utf8"));
});

test("ikon lisensi MIT berada di tengah blok subjudul dan judul", () => {
  const { renderer } = renderPage();
  const judul = renderer.root.findByProps({ className: "ringkasan-mit-judul" });
  assert.equal(judul.findByType("svg").props.width, 32);
  assert.equal(judul.findByType("svg").props.height, 32);
  assert.equal(judul.findByType("p").props.className, "ringkasan-mit-subjudul");
  assert.equal(judul.findByType("h2").props.id, "judul-lisensi-mit");
  const css = readFileSync(new URL("../src/styles/ringkasan-lisensi-mit.css", import.meta.url), "utf8");
  const aturan = css.match(/\.atribusi \.ringkasan-mit-judul\s*\{([^}]+)\}/)?.[1];
  const ikon = css.match(/\.atribusi \.ringkasan-mit-judul > svg\s*\{([^}]+)\}/)?.[1];
  assert.ok(aturan && ikon);
  assert.match(aturan, /align-items:\s*center/);
  assert.match(ikon, /flex-shrink:\s*0/);
  assert.match(ikon, /margin-top:\s*0\s*;/);
  renderer.unmount();
});


test("panel pembaruan menampilkan pesan kredit tanpa tautan berulang", () => {
  const { renderer } = renderPage();
  const panel = renderer.root.findByProps({ "aria-labelledby": "judul-pembaruan" });
  assert.equal(text(panel.findByType("h2")), "Pembaruan proyek");
  const pesan = panel.findByProps({ className: "atribusi-pembaruan-pesan mt-3" });
  assert.equal(text(pesan), "Lisensi terbuka dengan kredit pembuat asli wajib dicantumkan saat menyalin atau mengubah kode ini.");
  assert.equal(panel.findAllByType("a").length, 0);
  assert.ok(!text(panel).includes("Tanpa langganan email"));
  renderer.unmount();
});


test("footer tidak mengulang dokumen lisensi dan tujuan navigasi dengan label berbeda", () => {
  const { renderer } = renderPage();
  const footer = renderer.root.findByProps({ "aria-label": "Tautan footer" });
  const tautan = footer.findAllByType("a");
  const tujuan = tautan.map((a) => a.props.href);
  assert.equal(new Set(tujuan).size, tujuan.length);
  assert.ok(!tujuan.some((href) => href.includes("/licenses/")));
  assert.ok(!tujuan.includes("#konten-atribusi"));
  // Satu dokumen CC0 boleh dirujuk oleh dua dataset berbeda; bukan duplikasi pesan.
  const kartu = renderer.root.findAllByType("article").filter((a) => a.props["aria-labelledby"]);
  for (const bagian of kartu) {
    const dokumen = bagian.findAllByType("a").filter((a) => a.props.href?.startsWith("/licenses/"));
    assert.equal(new Set(dokumen.map((a) => a.props.href)).size, dokumen.length);
  }
  renderer.unmount();
});


test("logo rail keluar ke beranda pada tab yang sama dan mengikuti base path", () => {
  for (const basePath of ["", "/Maestro-Chess"]) {
    const { renderer } = renderPage(basePath);
    const logo = renderer.root.findByProps({ className: "atribusi-rail-logo" });
    assert.equal(logo.props.href, `${basePath}/`);
    assert.equal(logo.props["aria-label"], "Kembali ke beranda");
    assert.equal(logo.props.target, undefined);
    assert.equal(logo.props.onClick, undefined);
    assert.equal(logo.findByType("svg").props["aria-hidden"], "true");
    renderer.unmount();
  }
});
