/*
 * Layar Berkas — cek komposisi dua kolom, saringan kategori, navigasi langkah
 * pratinjau, folder baru yang terkelompok di atas, dan dialog edit berkas.
 * Semua perubahan state dilakukan lewat interaksi nyata (klik + ketik).
 */
import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { analisa as indonesia } from "../src/lib/terjemahan/id/analisa.js";
import { analisa as english } from "../src/lib/terjemahan/en/analisa.js";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const { act } = TestRenderer;

/** Terjemahan ala i18n: ambil kunci bertitik dari blok `analisa`, isi {n}. */
function buatTerjemah(kamus) {
  return (kunci, params) => {
    const nilai = kunci.split(".").reduce((huruf, bagian) => huruf?.[bagian], { analisa: kamus });
    if (typeof nilai !== "string") return kunci;
    return params && typeof params.n !== "undefined" ? nilai.replace("{n}", String(params.n)) : nilai;
  };
}

function muatBerkas(kamus) {
  const muat = buatPemuatJsx({
    "src/lib/i18n.jsx": {
      useI18n: () => ({ t: buatTerjemah(kamus), bahasa: kamus === english ? "en" : "id" }),
    },
    "src/components/ui/DialogFormulir.jsx": {
      default: ({ terbuka, judul, children }) => (terbuka
        ? React.createElement("section", { role: "dialog", "aria-label": judul, "data-uji": "berkas-modal-edit" }, children)
        : null),
    },
  });
  return muat("src/halaman/Berkas/Berkas.jsx").default;
}

function render(kamus = indonesia) {
  const Berkas = muatBerkas(kamus);
  let pohon;
  act(() => { pohon = TestRenderer.create(React.createElement(Berkas)); });
  return pohon;
}

const semua = (pohon, awalan) => pohon.root.findAll(
  (node) => typeof node.props["data-uji"] === "string" && node.props["data-uji"].startsWith(awalan),
);
const persis = (pohon, id) => pohon.root.findAll((node) => node.props["data-uji"] === id);
const teks = (node) => node.children
  .map((anak) => (typeof anak === "string" ? anak : teks(anak)))
  .join("");

test("Layar Berkas tampil dua kolom dengan saringan kategori dan daftar contoh", () => {
  const pohon = render();
  assert.equal(pohon.root.findAllByType("h1")[0].children.join(""), "Berkas");
  assert.equal(semua(pohon, "berkas-kategori-").length, 5);
  assert.equal(semua(pohon, "berkas-baris-").length, 5);
  assert.equal(semua(pohon, "berkas-baris-folder").length, 0);
  assert.equal(persis(pohon, "berkas-kosong").length, 1);
  assert.equal(persis(pohon, "berkas-pratinjau").length, 0);

  const inggris = render(english);
  assert.equal(inggris.root.findAllByType("h1")[0].children.join(""), "Files");
});

test("Pencarian dan pil kategori menyaring daftar berkas", () => {
  const pohon = render();
  const cari = persis(pohon, "berkas-cari")[0];

  act(() => { cari.props.onChange({ target: { value: "repertoar" } }); });
  assert.equal(semua(pohon, "berkas-baris-").length, 1);
  assert.match(teks(semua(pohon, "berkas-baris-")[0]), /Repertoar putih/);

  act(() => { cari.props.onChange({ target: { value: "" } }); });
  assert.equal(semua(pohon, "berkas-baris-").length, 5);

  const pil = persis(pohon, "berkas-kategori-puzzle")[0];
  act(() => { pil.props.onClick(); });
  assert.equal(persis(pohon, "berkas-kategori-puzzle")[0].props["aria-pressed"], true);
  assert.equal(semua(pohon, "berkas-baris-").length, 1);
  assert.match(teks(semua(pohon, "berkas-baris-")[0]), /Taktik harian/);

  act(() => { persis(pohon, "berkas-kategori-puzzle")[0].props.onClick(); });
  assert.equal(persis(pohon, "berkas-kategori-puzzle")[0].props["aria-pressed"], false);
  assert.equal(semua(pohon, "berkas-baris-").length, 5);
});

test("Folder baru menempel di atas daftar dan pratinjau folder tanpa jenis berkas", () => {
  const pohon = render();
  act(() => { persis(pohon, "folder-tambah")[0].props.onClick(); });

  const baris = semua(pohon, "berkas-baris-");
  assert.equal(baris.length, 6);
  assert.match(baris[0].props["data-uji"], /^berkas-baris-folder:/);
  assert.match(teks(baris[0]), /folder_baru_1/);

  assert.equal(persis(pohon, "berkas-pratinjau").length, 1);
  assert.match(teks(persis(pohon, "berkas-pratinjau-judul")[0]), /folder_baru_1/ );
  assert.match(teks(persis(pohon, "berkas-pratinjau-lencana")[0]), /Folder/);
  assert.equal(persis(pohon, "berkas-papan").length, 0);
  assert.match(teks(persis(pohon, "berkas-pratinjau")[0]), /belum berisi berkas/);

  // Dialog folder: hanya nama, tanpa pilihan jenis (folder bukan kategori).
  act(() => { persis(pohon, "berkas-edit")[0].props.onClick(); });
  assert.equal(persis(pohon, "berkas-modal-edit").length, 1);
  const tombolJenis = pohon.root.findAll(
    (node) => /^berkas-edit-(game|repertoire|tournament|puzzle|other)$/.test(node.props["data-uji"] ?? ""),
  );
  assert.equal(tombolJenis.length, 0);
});

test("Memilih berkas membuka pratinjau: papan 64 petak, daftar partai, dan navigasi langkah", () => {
  const pohon = render();
  act(() => { persis(pohon, "berkas-baris-berkas:repertoar-putih")[0].props.onClick(); });

  assert.match(teks(persis(pohon, "berkas-pratinjau-judul")[0]), /Repertoar putih/);
  assert.match(teks(persis(pohon, "berkas-pratinjau-lencana")[0]), /Repertoar/);
  assert.match(teks(persis(pohon, "berkas-jumlah")[0]), /2 partai/);
  assert.equal(semua(pohon, "berkas-partai-").length, 2);
  assert.equal(persis(pohon, "berkas-papan")[0].children.length, 64);

  // Ply 0 = posisi awal: belum ada langkah aktif, tombol mundur nonaktif.
  const langkahAktif = () => pohon.root.findAll((node) => node.props["aria-current"] === "step");
  assert.equal(langkahAktif().length, 0);
  assert.equal(persis(pohon, "berkas-langkah-pertama")[0].props.disabled, true);
  assert.equal(persis(pohon, "berkas-langkah-berikutnya")[0].props.disabled, false);

  // Sekarang = posisi SETELAH langkah yang ditandai.
  act(() => { persis(pohon, "berkas-langkah-berikutnya")[0].props.onClick(); });
  assert.equal(teks(langkahAktif()[0]), "e4");

  act(() => { persis(pohon, "berkas-langkah-berikutnya")[0].props.onClick(); });
  assert.equal(teks(langkahAktif()[0]), "e5");

  act(() => { persis(pohon, "berkas-langkah-terakhir")[0].props.onClick(); });
  assert.equal(teks(langkahAktif()[0]), "Nf6");
  assert.equal(persis(pohon, "berkas-langkah-berikutnya")[0].props.disabled, true);

  act(() => { persis(pohon, "berkas-langkah-pertama")[0].props.onClick(); });
  assert.equal(langkahAktif().length, 0);
  assert.equal(persis(pohon, "berkas-langkah-pertama")[0].props.disabled, true);

  // Ganti partai mereset ply ke posisi awal.
  act(() => { semua(pohon, "berkas-partai-")[1].props.onClick(); });
  assert.equal(langkahAktif().length, 0);
  assert.match(teks(semua(pohon, "berkas-partai-")[1]), /Italia/);
});

test("Dialog edit mengganti nama dan jenis berkas", () => {
  const pohon = render();
  act(() => { persis(pohon, "berkas-baris-berkas:partai-latihan")[0].props.onClick(); });

  act(() => { persis(pohon, "berkas-edit")[0].props.onClick(); });
  assert.equal(persis(pohon, "berkas-modal-edit").length, 1);
  assert.equal(persis(pohon, "berkas-edit-tournament")[0].props["aria-pressed"], false);

  const nama = persis(pohon, "berkas-edit-nama")[0];
  act(() => { nama.props.onChange({ target: { value: "Partai malam" } }); });
  act(() => { persis(pohon, "berkas-edit-tournament")[0].props.onClick(); });
  act(() => { persis(pohon, "berkas-form-edit")[0].props.onSubmit({ preventDefault() {} }); });

  assert.equal(persis(pohon, "berkas-modal-edit").length, 0);
  assert.match(teks(persis(pohon, "berkas-pratinjau-judul")[0]), /Partai malam/);
  assert.match(teks(persis(pohon, "berkas-pratinjau-lencana")[0]), /Turnamen/);
  assert.match(teks(semua(pohon, "berkas-baris-").find((node) => node.props["data-uji"] === "berkas-baris-berkas:partai-latihan")), /Partai malam/);
});

test("Berkas baru langsung terpilih dengan satu partai kosong", () => {
  const pohon = render();
  act(() => { persis(pohon, "berkas-tambah")[0].props.onClick(); });

  const baris = semua(pohon, "berkas-baris-");
  assert.equal(baris.length, 6);
  assert.match(baris[5].props["data-uji"], /^berkas-baris-berkas:baru-/);
  assert.match(teks(baris[5]), /berkas_baru_1/);
  assert.match(teks(persis(pohon, "berkas-pratinjau-judul")[0]), /berkas_baru_1/);
  assert.match(teks(persis(pohon, "berkas-jumlah")[0]), /1 partai/);
  assert.equal(persis(pohon, "berkas-papan")[0].children.length, 64);
  assert.match(teks(persis(pohon, "berkas-langkah")[0]), /Belum ada langkah/);
});
