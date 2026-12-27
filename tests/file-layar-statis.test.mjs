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
 * layar dipasang sebagai layar nav samping (bukan fitur Papan/tab), dan panel
 * kanan punya DUA KEADAAN seperti mock — kosong tanpa berkas terpilih, rincian
 * saat berkas dipilih. Yang hidup hanya state lokal pratinjau: tanpa engine,
 * penyimpanan, atau sumber data nyata.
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
const dataStatis = muat("src/halaman/File/dataStatis.js");
const baca = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

const { BERKAS, KATEGORI_BERKAS, NOTASI, PARTAI_STATIS, PLY_AKHIR, PLY_AWAL, POSISI, REPETO_STATIS } = dataStatis;
const { SET_BAWAAN, urlBidak } = muat("src/components/chess/setBidak.js");

// Peta "petak -> src bidak" untuk satu posisi mock (baris 8→1, kolom a→h).
const NAMA_KOLOM = "abcdefgh";
const susunanDari = (posisi) => {
  const hasil = {};
  posisi.forEach((baris, i) => baris.forEach((kode, j) => {
    if (kode) hasil[`${NAMA_KOLOM[j]}${8 - i}`] = urlBidak(SET_BAWAAN, kode);
  }));
  return hasil;
};

function pasang() {
  let view;
  TestRenderer.act(() => { view = TestRenderer.create(React.createElement(LayarFile)); });
  const layar = {
    view,
    elemen: (uji) => view.root.findAllByProps({ "data-uji": uji }),
    semua: (predikat) => view.root.findAll(predikat),
    kelas: (nama) => view.root.findAll((node) => typeof node.props.className === "string"
      && node.props.className.split(" ").includes(nama)),
    tombol: (uji) => view.root.findAllByProps({ "data-uji": uji })[0],
    // Keadaan panel kanan berubah lewat klik, jadi setiap aksi dibungkus act().
    tekan: (uji) => {
      const node = layar.tombol(uji);
      assert.ok(node, `kontrol ${uji} harus ada`);
      TestRenderer.act(() => { node.props.onClick(); });
    },
    jumlahBidak: () => layar.semua((node) => node.type === "img").length,
    susunan: () => Object.fromEntries(layar
      .semua((node) => node.type === "img")
      .map((node) => [node.props["data-petak"], node.props.src])),
    baris: (id) => `file-baris-${id}`,
  };
  return layar;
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

test("keadaan kosong: tanpa berkas terpilih panel kanan hanya menampilkan pesan", (t) => {
  const layar = pasang();
  t.after(() => TestRenderer.act(() => layar.view.unmount()));

  const akar = layar.elemen("file-halaman")[0];
  assert.equal(akar.props.className, "file-layar");
  assert.equal(akar.props["aria-label"], "analisa.file.judul");
  assert.equal(layar.elemen("file-panel-berkas").length, 1);
  assert.equal(layar.elemen("file-panel-reperto").length, 1);

  assert.equal(layar.elemen("file-keadaan-kosong").length, 1, "default layar adalah keadaan kosong");
  assert.equal(layar.elemen("file-keadaan-rinci").length, 0, "rincian belum boleh tampil");
  assert.equal(layar.tombol("file-kosong-teks").children.join(""), "analisa.file.belumTerpilih");
  // Papan/notasi milik keadaan rinci, jadi belum ada satu pun saat kosong.
  assert.equal(layar.elemen("file-papan").length, 0);
  assert.equal(layar.elemen("file-nav").length, 0);
  assert.equal(layar.jumlahBidak(), 0);
});

test("panel kiri menampung pencarian, aksi, filter, dan daftar berkas", (t) => {
  const layar = pasang();
  t.after(() => TestRenderer.act(() => layar.view.unmount()));

  const cari = layar.semua((node) => node.type === "input")[0];
  assert.equal(cari.props["aria-label"], "analisa.file.cari");
  assert.equal(cari.props.placeholder, "analisa.file.cari");
  assert.equal(cari.props.type, "search");
  // Pencarian baru menyaring daftar lokal, jadi nilainya controlled.
  assert.equal(cari.props.value, "");
  assert.equal(typeof cari.props.onChange, "function");

  assert.equal(layar.tombol("file-aksi-berkas").props["aria-label"], "analisa.file.berkasBaru");
  assert.equal(layar.tombol("file-aksi-folder").props["aria-label"], "analisa.file.folderBaru");
  // Aksi kepala panel belum punya sistem di belakangnya.
  ["file-aksi-berkas", "file-aksi-folder"].forEach((uji) => {
    assert.equal(layar.tombol(uji).props["aria-disabled"], "true", `${uji} ditandai non-aktif`);
    assert.equal(layar.tombol(uji).props.onClick, undefined, `${uji} tidak boleh berpura-pura berfungsi`);
  });

  const pil = layar.kelas("file-pill");
  assert.deepEqual(pil.map((node) => node.props["data-kategori"]),
    KATEGORI_BERKAS.map((item) => item.kunci));
  assert.deepEqual(pil.map((node) => node.children.join("")),
    KATEGORI_BERKAS.map((item) => `analisa.file.kategori${item.kunci[0].toUpperCase()}${item.kunci.slice(1)}`));
  assert.deepEqual(pil.map((node) => node.props["aria-pressed"]), pil.map(() => false));

  const baris = layar.kelas("file-baris");
  assert.equal(baris.length, BERKAS.length);
  assert.deepEqual(baris.map((node) => node.props["aria-pressed"]), baris.map(() => false), "awal: tak ada berkas terpilih");
  assert.deepEqual(baris.map((node) => node.children.at(-1).children.join("")), BERKAS.map((item) => item.nama));
});

test("keadaan rinci: memilih berkas memunculkan judul, lencana, jumlah, dan baris partai", (t) => {
  const layar = pasang();
  t.after(() => TestRenderer.act(() => layar.view.unmount()));

  layar.tekan(layar.baris(BERKAS[1].id));

  assert.equal(layar.elemen("file-keadaan-rinci").length, 1, "berkas terpilih memunculkan rincian");
  assert.equal(layar.elemen("file-keadaan-kosong").length, 0, "keadaan kosong hilang saat rincian tampil");
  assert.equal(layar.tombol("file-rinci-judul").children.join(""), BERKAS[1].nama, "judul ikut berkas terpilih");
  assert.equal(layar.tombol("file-rinci-lencana").children.join(""), "analisa.file.repertoar");
  assert.equal(layar.tombol("file-rinci-lencana").children.join(""), `analisa.file.${REPETO_STATIS.lencana}`);
  // Mock Inggris menulis "1 Games"; bentuk yang benar secara tata bahasa "1 Game".
  assert.equal(layar.tombol("file-jumlah-partai").children.join(""), "analisa.file.satuPartai");
  assert.equal(layar.elemen("file-partai-daftar").length, 1);
  assert.deepEqual(
    layar.kelas("file-partai-baris").map((node) => node.children.map((span) => span.children.join("")).join(" ")),
    PARTAI_STATIS.map((partai) => `${partai.indeks} ${BERKAS[1].nama}`),
    "nama partai ikut berkas terpilih",
  );
  assert.equal(layar.tombol("file-aksi-analisis").props["aria-label"], "analisa.file.analisis");
  assert.equal(layar.tombol("file-aksi-ubah").props["aria-label"], "analisa.file.ubah");
  ["file-aksi-analisis", "file-aksi-ubah"].forEach((uji) => {
    assert.equal(layar.tombol(uji).props["aria-disabled"], "true");
    assert.equal(layar.tombol(uji).props.onClick, undefined);
  });
  assert.deepEqual(
    layar.kelas("file-baris").map((node) => node.props["aria-pressed"]),
    BERKAS.map((item) => item.id === BERKAS[1].id),
    "hanya baris terpilih yang ditandai",
  );

  // Klik lagi berkas yang sama -> batal pilihan -> keadaan kosong lagi.
  layar.tekan(layar.baris(BERKAS[1].id));
  assert.equal(layar.elemen("file-keadaan-kosong").length, 1, "menekan berkas aktif mengembalikan keadaan kosong");
  assert.equal(layar.elemen("file-keadaan-rinci").length, 0);
});

test("keadaan rinci: papan memakai posisi awal, petak berselang-seling, aset set bawaan", (t) => {
  const layar = pasang();
  t.after(() => TestRenderer.act(() => layar.view.unmount()));
  layar.tekan(layar.baris(BERKAS[0].id));

  const papan = layar.tombol("file-papan");
  assert.equal(papan.props.role, "img");
  assert.equal(papan.props["aria-label"], "analisa.file.papan");
  const kotak = layar.kelas("file-kotak");
  assert.equal(kotak.length, 64, "papan penuh 8×8");
  assert.deepEqual(kotak.slice(0, 3).map((node) => node.props.className),
    ["file-kotak terang", "file-kotak gelap", "file-kotak terang"]);
  assert.equal(kotak[8].props.className, "file-kotak gelap", "b8 gelap: selang-seling per baris bergeser");
  assert.equal(layar.kelas("terang").length, 32, "petak terang/gelap seimbang");

  const bidak = layar.semua((node) => node.type === "img");
  assert.equal(bidak.length, 32, "ply awal = posisi awal dengan 32 bidak");
  assert.deepEqual(layar.susunan(), susunanDari(POSISI[PLY_AWAL]), "papan merujuk POSISI[ply]");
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

test("notasi dan navigasi papan: klik memindahkan ply dan posisi bidak", (t) => {
  const layar = pasang();
  t.after(() => TestRenderer.act(() => layar.view.unmount()));
  layar.tekan(layar.baris(BERKAS[0].id));

  const notasi = layar.tombol("file-notasi");
  assert.equal(notasi.props["aria-label"], "analisa.file.notasi");
  assert.deepEqual(layar.kelas("file-notasi-nomor").map((node) => node.children.join("")), NOTASI.map((baris) => `${baris.nomor}.`));
  assert.deepEqual(layar.kelas("file-notasi-san").map((node) => node.children.join("")), NOTASI.flatMap((baris) => baris.ply.map((p) => p.san)));
  assert.deepEqual(layar.kelas("file-notasi-san").map((node) => node.props["aria-pressed"]), [false, false], "ply awal: belum ada langkah aktif");

  const nav = ["awal", "sebelum", "sesudah", "akhir"].map((kunci) => layar.tombol(`file-nav-${kunci}`));
  assert.equal(nav.length, 4);
  assert.deepEqual(nav.map((node) => node.props["aria-label"]), [
    "analisa.file.awal", "analisa.file.sebelum", "analisa.file.sesudah", "analisa.file.akhir",
  ]);
  assert.equal(layar.tombol("file-nav").props["aria-label"], "analisa.file.navigasi");

  layar.tekan("file-nav-sesudah");
  assert.deepEqual(layar.susunan(), susunanDari(POSISI[1]), "1.e4 memindahkan bidak e2 ke e4");
  assert.notDeepEqual(layar.susunan(), susunanDari(POSISI[0]), "tombol sesudah benar-benar mengubah papan");
  layar.tekan("file-langkah-2");
  assert.deepEqual(layar.susunan(), susunanDari(POSISI[2]), "1...e5 memakai posisi ply 2");
  assert.deepEqual(layar.kelas("file-notasi-san").map((node) => node.props["aria-pressed"]), [false, true]);
  assert.ok(layar.kelas("file-notasi-san").some((node) => node.props.className.includes("aktif")), "langkah aktif ditandai");

  // Batas rentang tidak boleh keluar dari mock.
  layar.tekan("file-nav-awal");
  assert.deepEqual(layar.susunan(), susunanDari(POSISI[PLY_AWAL]), "tombol awal mengunci di ply pertama");
  layar.tekan("file-nav-awal");
  assert.deepEqual(layar.susunan(), susunanDari(POSISI[PLY_AWAL]), "tekan ulang di batas aman");
  layar.tekan("file-nav-akhir");
  layar.tekan("file-nav-akhir");
  assert.deepEqual(layar.susunan(), susunanDari(POSISI[PLY_AKHIR]), "tombol akhir mengunci di ply terakhir");
  assert.equal(PLY_AWAL, 0);
  assert.equal(PLY_AKHIR, POSISI.length - 1);
});

test("pratinjau desain tidak menyentuh state global atau sumber data nyata", () => {
  const sumber = baca("../src/halaman/File/File.jsx");
  const impor = [...sumber.matchAll(/^import[\s\S]*?from "([^"]+)";/gm)].map((cocok) => cocok[1]);
  assert.deepEqual(
    impor.filter((jalur) => !jalur.startsWith("./") && !jalur.startsWith("../") && !jalur.endsWith(".css")),
    ["react", "lucide-react"],
    "File hanya boleh menarik ikon, react/i18n lokal, dan data mock-nya sendiri",
  );
  assert.ok(!/localStorage|sessionStorage|indexedDB|fetch\(|WebSocket/.test(sumber),
    "tahap desain: tanpa penyimpanan, jaringan, atau engine");
  const berbahaya = impor.filter((jalur) => /sesi|storage|penyimpanan|engine|basis[-_]?data|jaringan/i.test(jalur));
  assert.deepEqual(berbahaya, [], "File tidak boleh menarik modul sesi, penyimpanan, atau engine");
  const papanStatis = baca("../src/halaman/File/komponen/PapanStatis.jsx");
  assert.match(papanStatis, /urlBidak\(SET_BAWAAN, kode\)/, "bidak memakai aset set bawaan aplikasi");
});

test("data mock konsisten: ply, posisi, notasi, dan pil saling cocok", () => {
  assert.deepEqual([PLY_AWAL, PLY_AKHIR], [0, POSISI.length - 1]);
  assert.equal(POSISI.length, 3, "mock punya posisi awal, 1.e4, dan 1...e5");
  POSISI.forEach((posisi, indeks) => {
    assert.equal(posisi.length, 8, `posisi ${indeks} harus 8 baris`);
    posisi.forEach((baris) => assert.equal(baris.length, 8, `posisi ${indeks} harus 8 kolom`));
    assert.ok(Object.isFrozen(posisi), `posisi ${indeks} beku`);
  });
  assert.ok(Object.isFrozen(POSISI), "daftar posisi beku");
  POSISI.forEach((posisi) => assert.equal(posisi.flat().filter(Boolean).length, 32, "mock tidak ada capture"));
  assert.equal(POSISI[0][6][4], "P", "pawn putih mulai di e2");
  assert.equal(POSISI[0][4][4], null, "e4 masih kosong di posisi awal");
  assert.equal(POSISI[1][6][4], null, "1.e4 mengosongkan e2");
  assert.equal(POSISI[1][4][4], "P", "1.e4 menaruh bidak di e4");
  assert.equal(POSISI[2][1][4], null, "1...e5 mengosongkan e7");
  assert.equal(POSISI[2][3][4], "p", "1...e5 menaruh bidak hitam di e5");

  assert.deepEqual(NOTASI.flatMap((baris) => baris.ply.map((langkah) => langkah.ply)), [1, 2]);
  assert.deepEqual(NOTASI.flatMap((baris) => baris.ply.map((langkah) => langkah.san)), ["e4", "e5"]);

  const pil = KATEGORI_BERKAS.map((item) => item.kunci);
  assert.deepEqual(pil, ["partai", "repertoar", "turnamen", "tekaTeki", "lainnya"]);
  BERKAS.forEach((item) => assert.ok(pil.includes(item.kategori), `kategori ${item.kategori} harus ada sebagai pil`));
  assert.equal(REPETO_STATIS.lencana, "repertoar");
  assert.equal(PARTAI_STATIS.length, 1);
  assert.ok(Object.isFrozen(BERKAS) && Object.isFrozen(NOTASI) && Object.isFrozen(PARTAI_STATIS) && Object.isFrozen(REPETO_STATIS));
});

test("kunci terjemahan keadaan baru punya padanan Indonesia dan Inggris", () => {
  const id = muat("src/lib/terjemahan/id/analisa.js").analisa.file;
  const en = muat("src/lib/terjemahan/en/analisa.js").analisa.file;
  const pakai = () => [...baca("../src/halaman/File/File.jsx").matchAll(/label\("([a-zA-Z]+)"\)/g)].map((cocok) => cocok[1]);
  const kunciStatis = new Set([
    ...pakai(), "repertoar", "partai",
    ...KATEGORI_BERKAS.map((item) => `kategori${item.kunci[0].toUpperCase()}${item.kunci.slice(1)}`),
  ]);
  const hilang = [...kunciStatis].filter((kunci) => id[kunci] === undefined || en[kunci] === undefined);
  assert.deepEqual(hilang, [], "setiap kunci yang dipakai harus ada di kedua katalog");
  assert.deepEqual(Object.keys(id).sort(), Object.keys(en).sort(), "paritas jumlah kunci id/en");
  assert.equal(typeof en.belumTerpilih, "string");
  assert.notEqual(id.satuPartai, id.jumlahPartai, "bentuk tunggal dan jamak dibedakan");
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

  // Token mock edisi dua keadaan.
  assert.match(css, /\.file-layar \{[\s\S]*--file-bg: #18191d/);
  assert.match(css, /--file-panel: #1a1b1e/);
  assert.match(css, /--file-aksen: #228be6/);
  assert.match(css, /--file-aksen-lencana: #1971c2/);
  assert.match(css, /--file-kotak-terang: #dee3e6/);
  assert.match(css, /--file-kotak-gelap: #8ca2ad/);
  assert.match(css, /\.file-layar \.file-kosong-ikon \{[^}]*width: 64px/);
  assert.match(css, /\.file-layar \.file-bawah \{[^}]*height: 295px/);
  assert.match(css, /\.file-layar \.file-papan \{[\s\S]*?aspect-ratio: 1 \/ 1/);
  assert.match(css, /@media \(max-width: 768px\)/);
  assert.doesNotMatch(css, /(^|\n)\s*(html|body|:root)\s*\{/, "tanpa aturan global");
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
