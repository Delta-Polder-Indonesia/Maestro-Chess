import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { TAMPILAN_ANALISA } from "../src/modul/sesi/analyzeKonteks.js";
import { bacaSesiTab, perbaruiTab, simpanSesiTab, tabBaru } from "../src/halaman/Analisa/tabKerja.js";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

/*
 * Kontrak layar "File" tahap desain: item bilah duduk persis di bawah Akun,
 * layar dipasang sebagai layar nav samping (bukan fitur Papan/tab), dan isinya
 * STATIS — tanpa penangan klik, input, atau sumber data nyata.
 */
const require = createRequire(import.meta.url);
const muat = buatPemuatJsx(
  {
    "src/lib/i18n.jsx": { useI18n: () => ({ t: (kunci) => kunci, bahasa: "id" }) },
    "src/halaman/File/file.css": {},
  },
  { "lucide-react": require("lucide-react") },
);
const LayarFile = muat("src/halaman/File/File.jsx").default;
const baca = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

function pasang() {
  let view;
  TestRenderer.act(() => { view = TestRenderer.create(React.createElement(LayarFile)); });
  return {
    view,
    elemen: (uji) => view.root.findAllByProps({ "data-uji": uji }),
    semua: (predikat) => view.root.findAll(predikat),
    kelas: (nama) => view.root.findAll((node) => typeof node.props.className === "string"
      && node.props.className.split(" ").includes(nama)),
    tombol: (uji) => view.root.findAllByProps({ "data-uji": uji })[0],
  };
}

test("item nav File dipasang tepat di bawah Akun dan menunjuk layar file", () => {
  const nav = baca("../src/halaman/Analisa/komponen/nav/nav.jsx");
  const blok = nav.slice(nav.indexOf("const menu = ["), nav.indexOf("const menuBawah"));
  const urutan = [...blok.matchAll(/kunci: "([a-z-]+)"/g)].map((cocok) => cocok[1]);
  assert.deepEqual(urutan, ["papan", "akun", "file", "database", "engine"]);
  assert.match(blok, /tampilan: TAMPILAN_ANALISA\.FILE/);
  assert.match(nav, /import \{ FileText, Settings \} from "lucide-react"/);
  assert.equal(TAMPILAN_ANALISA.FILE, "file");
});

test("File adalah layar nav samping: dipasang di area kerja dan tanpa bilah tab", () => {
  const area = baca("../src/halaman/Analisa/komponen/areaKerja.jsx");
  const daftar = area.slice(area.indexOf("const LAYAR_NAV_SAMPING"), area.indexOf("function tampilkanBilahTab"));
  assert.ok(daftar.includes("TAMPILAN_ANALISA.FILE"), "FILE ikut daftar layar nav samping");
  const aturanTab = area.slice(area.indexOf("function tampilkanBilahTab"), area.indexOf("\n}", area.indexOf("function tampilkanBilahTab")));
  assert.ok(!aturanTab.includes("TAMPILAN_ANALISA.FILE"), "File bukan fitur Papan: tidak punya bilah tab");
  assert.match(area, /const LayarFile = lazy\(\(\) => import\("\.\.\/\.\.\/File\/File\.jsx"\)\)/);
  assert.match(area, /layar === TAMPILAN_ANALISA\.FILE \? <LayarFile \/>/);
  // Sesi tab mencatat layar samping, jadi "file" harus ikut himpunan modul sesi.
  const tabKerja = baca("../src/modul/sesi/tabKerja.js");
  const set = tabKerja.slice(tabKerja.indexOf("const LAYAR_NAV_SAMPING"), tabKerja.indexOf("const LAYAR_PAPAN"));
  assert.match(set, /\["akun", "file", "database", "engine", "pengaturan", "bantuan"\]/);
});

test("panel kiri menampung pencarian, aksi, filter, dan daftar berkas statis", (t) => {
  const layar = pasang();
  t.after(() => TestRenderer.act(() => layar.view.unmount()));

  const akar = layar.elemen("file-halaman")[0];
  assert.equal(akar.props.className, "file-layar");
  assert.equal(akar.props["aria-label"], "analisa.file.judul");
  assert.equal(layar.elemen("file-panel-berkas").length, 1);
  assert.equal(layar.elemen("file-panel-reperto").length, 1);

  const cari = layar.semua((node) => node.type === "input")[0];
  assert.equal(cari.props["aria-label"], "analisa.file.cari");
  assert.equal(cari.props.placeholder, "analisa.file.cari");
  // Statis: mengetik belum punya efek, jadi kolom ditandai readOnly.
  assert.equal(cari.props.readOnly, true);
  assert.equal(cari.props.onChange, undefined);

  assert.equal(layar.tombol("file-aksi-berkas").props["aria-label"], "analisa.file.berkasBaru");
  assert.equal(layar.tombol("file-aksi-folder").props["aria-label"], "analisa.file.folderBaru");

  const pill = layar.kelas("file-pill");
  assert.deepEqual(pill.map((node) => node.props["data-kategori"]),
    ["partai", "repertoar", "turnamen", "tekaTeki", "lainnya"]);
  assert.deepEqual(pill.map((node) => node.children.join("")), [
    "analisa.file.kategoriPartai", "analisa.file.kategoriRepertoar",
    "analisa.file.kategoriTurnamen", "analisa.file.kategoriTekaTeki",
    "analisa.file.kategoriLainnya",
  ]);
  assert.deepEqual(pill.map((node) => node.props["data-aktif"]), pill.map(() => undefined));
  assert.ok(pill.every((node) => node.props["aria-disabled"] === "true"));

  const baris = layar.kelas("file-baris");
  // Hanya "nanda" yang ditandai terpilih di mock; "a" tidak punya aria-current.
  assert.deepEqual(baris.map((node) => node.props["aria-current"]), [undefined, "true"]);
  assert.deepEqual(baris.map((node) => node.children.at(-1).children.join("")), ["a", "nanda"]);
});

test("panel kanan menampilkan judul repertoar, lencana, jumlah partai, dan baris partai", (t) => {
  const layar = pasang();
  t.after(() => TestRenderer.act(() => layar.view.unmount()));
  assert.equal(layar.tombol("file-reperto-judul").children.join(""), "nanda");
  assert.equal(layar.tombol("file-reperto-lencana").children.join(""), "analisa.file.repertoar");
  // Mock memakai "1 Games"; bahasa Inggris yang benar adalah "1 Game".
  assert.equal(layar.tombol("file-partai-jumlah").children.join(""), "analisa.file.satuPartai");
  assert.equal(layar.elemen("file-partai-daftar").length, 1);
  assert.deepEqual(layar.kelas("file-partai-baris").map((node) => node.children.map((span) => span.children.join("")).join(" ")), ["1 nanda"]);
  assert.equal(layar.tombol("file-aksi-analisis").props["aria-label"], "analisa.file.analisis");
  assert.equal(layar.tombol("file-aksi-ubah").props["aria-label"], "analisa.file.ubah");
});

test("papan statis memakai posisi awal, warna petak benar, dan aset set bawaan", (t) => {
  const layar = pasang();
  t.after(() => TestRenderer.act(() => layar.view.unmount()));
  const papan = layar.tombol("file-papan");
  assert.equal(papan.props.role, "img");
  assert.equal(papan.props["aria-label"], "analisa.file.papan");
  const kotak = layar.kelas("file-kotak");
  assert.equal(kotak.length, 64, "papan penuh 8×8");
  assert.deepEqual(kotak.slice(0, 3).map((node) => node.props.className),
    ["file-kotak terang", "file-kotak gelap", "file-kotak terang"]);
  assert.equal(kotak[8].props.className, "file-kotak gelap", "b8 gelap: selang-seling per baris bergeser");
  const bidak = layar.semua((node) => node.type === "img");
  assert.equal(bidak.length, 32, "posisi awal punya 32 bidak");
  assert.deepEqual(bidak.slice(0, 8).map((node) => node.props.src), [
    "/bidak/cburnett/bR.svg", "/bidak/cburnett/bN.svg", "/bidak/cburnett/bB.svg",
    "/bidak/cburnett/bQ.svg", "/bidak/cburnett/bK.svg", "/bidak/cburnett/bB.svg",
    "/bidak/cburnett/bN.svg", "/bidak/cburnett/bR.svg",
  ]);
  assert.deepEqual(bidak.slice(-8).map((node) => node.props.src), [
    "/bidak/cburnett/wR.svg", "/bidak/cburnett/wN.svg", "/bidak/cburnett/wB.svg",
    "/bidak/cburnett/wQ.svg", "/bidak/cburnett/wK.svg", "/bidak/cburnett/wB.svg",
    "/bidak/cburnett/wN.svg", "/bidak/cburnett/wR.svg",
  ]);
  assert.ok(bidak.every((node) => node.props.alt === "" && node.props.draggable === false), "bidak hiasan, bukan tautan");
});

test("notasi dan kontrol navigasi ada tetapi sengaja belum punya perilaku", (t) => {
  const layar = pasang();
  t.after(() => TestRenderer.act(() => layar.view.unmount()));
  const notasi = layar.tombol("file-notasi");
  assert.equal(notasi.props["aria-label"], "analisa.file.notasi");
  assert.deepEqual(layar.kelas("file-notasi-ply").map((node) => node.children.join("")), ["e4", "e5"]);
  assert.deepEqual(layar.kelas("file-notasi-nomor").map((node) => node.children.join("")), ["1."]);

  const nav = ["awal", "sebelum", "sesudah", "akhir"].map((kunci) => layar.tombol(`file-nav-${kunci}`));
  assert.equal(nav.length, 4);
  assert.deepEqual(nav.map((node) => node.props["aria-label"]), [
    "analisa.file.awal", "analisa.file.sebelum", "analisa.file.sesudah", "analisa.file.akhir",
  ]);
  assert.equal(layar.tombol("file-nav").props["aria-label"], "analisa.file.navigasi");
  // "Statis" = tidak ada logika setengah jadi: tak satu pun kontrol punya onClick.
  const kontrol = layar.semua((node) => node.type === "button");
  assert.ok(kontrol.length > 0);
  assert.deepEqual(kontrol.filter((node) => node.props.onClick !== undefined).map((node) => node.props["data-uji"] ?? "?"), []);
  assert.ok(kontrol.every((node) => node.props["aria-disabled"] === "true"), "kontrol ditandai non-aktif");
});

test("style File di-scope di bawah .file-layar sehingga tidak bocor ke layar lain", () => {
  const css = baca("../src/halaman/File/file.css");
  const selektor = [...css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{/g)]
    .flatMap((cocok) => cocok[1].split(","))
    .map((potong) => potong.trim())
    .filter((potong) => Boolean(potong) && !potong.startsWith("@") && !potong.includes("}"));
  assert.ok(selektor.length > 20, "berkas gaya punya aturan untuk diperiksa");
  const lepas = selektor.filter((s) => !s.startsWith(".file-layar"));
  assert.deepEqual(lepas, [], "semua aturan harus berada di bawah .file-layar");
  assert.match(css, /\.file-layar \{[\s\S]*--file-bg: #141519/);
  assert.match(css, /@media \(max-width: 900px\)/);
  assert.match(css, /@media \(max-width: 560px\)/);
});

test("File dicatat sebagai layar samping: tab tidak berubah identitas dan pulih setelah muat ulang", () => {
  const data = new Map();
  const storage = {
    getItem: (kunci) => data.get(kunci) ?? null,
    setItem: (kunci, nilai) => data.set(kunci, nilai),
  };
  let sesi = { daftar: [tabBaru("tab:1")], aktifId: "tab:1" };
  sesi = perbaruiTab(sesi, "tab:1", { tampilan: "teka-teki" });
  sesi = perbaruiTab(sesi, "tab:1", { tampilan: "file" });
  // Membuka File tidak boleh menghapus pekerjaan tab (sama seperti Akun/Database).
  assert.equal(sesi.daftar[0].tampilan, "teka-teki", "File bukan identitas tab");
  assert.equal(sesi.daftar[0].layarSamping, "file");
  simpanSesiTab(storage, sesi);
  const pulih = bacaSesiTab(storage);
  assert.equal(pulih.daftar[0].tampilan, "teka-teki");
  assert.equal(pulih.daftar[0].layarSamping, "file", "layar File tetap terlihat setelah muat ulang");
  // Kembali ke layar Papan menutup catatan layar samping.
  assert.equal(perbaruiTab(sesi, "tab:1", { tampilan: "papan" }).daftar[0].layarSamping, null);
});
