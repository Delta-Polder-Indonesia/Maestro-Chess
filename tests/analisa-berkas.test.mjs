/*
 * Layar Berkas — mengadopsi perilaku file-nav En Croissant: pohon
 * folder-buka-tutup (klik baris = buka + pilih, chevron = hanya ekspans),
 * pencarian pada nama berkas dengan folder induk ikut terbuka, pil
 * kategori menyisakan folder beranak cocok, urut folder-dulu-lalu-nama,
 * seret-pindah antar folder, pilihan yang hilang dibersihkan, dan hapus
 * lewat konfirmasi (tombol + tombol Delete). Pratinjau papan/daftar langkah
 * tetap diuji. Semua perubahan lewat interaksi nyata (klik, ketik, seret).
 */
import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { analisa as indonesia } from "../src/lib/terjemahan/id/analisa.js";
import { analisa as english } from "../src/lib/terjemahan/en/analisa.js";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const { act } = TestRenderer;

/** Terjemahan ala i18n: ambil kunci bertitik dari blok `analisa`, isi {param}. */
function buatTerjemah(kamus) {
  return (kunci, params) => {
    let nilai = kunci.split(".").reduce((huruf, bagian) => huruf?.[bagian], { analisa: kamus });
    if (typeof nilai !== "string") return kunci;
    if (params) {
      for (const [kunciParam, nilaiParam] of Object.entries(params)) {
        nilai = nilai.replaceAll(`{${kunciParam}}`, String(nilaiParam));
      }
    }
    return nilai;
  };
}

function muatBerkas(kamus) {
  const muat = buatPemuatJsx({
    "src/lib/i18n.jsx": {
      useI18n: () => ({ t: buatTerjemah(kamus), bahasa: kamus === english ? "en" : "id" }),
    },
    "src/components/ui/DialogFormulir.jsx": {
      default: ({ terbuka, judul, children }) => (terbuka
        ? React.createElement("section", {
          role: "dialog",
          "aria-label": judul,
          "data-uji": judul.startsWith("Edit") ? "berkas-modal-edit" : "berkas-modal-hapus",
        }, children)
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
const klik = (pohon, id, acara = {}) => {
  act(() => { persis(pohon, id)[0].props.onClick({ stopPropagation() {}, ...acara }); });
};
const transferPalsu = () => ({ effectAllowed: "", dropEffect: "", setData() {}, getData() { return ""; } });

test("Layar Berkas: pohon tersusun folder dulu lalu berkas, saringan kategori, pratinjau kosong", () => {
  const pohon = render();
  assert.equal(pohon.root.findAllByType("h1")[0].children.join(""), "Berkas");
  assert.equal(semua(pohon, "berkas-kategori-").length, 5);

  const baris = semua(pohon, "berkas-baris-");
  assert.equal(baris.length, 5);
  // Urut: folder (Latihan, Turnamen) di atas berkas (C < R < T).
  assert.match(baris[0].props["data-uji"], /^berkas-baris-folder:latihan$/);
  assert.match(baris[1].props["data-uji"], /^berkas-baris-folder:turnamen$/);
  assert.match(baris[2].props["data-uji"], /^berkas-baris-berkas:catatan-lain$/);
  // Folder masih tertutup: anak tak dirender.
  assert.equal(semua(pohon, "berkas-baris-berkas:partai-latihan").length, 0);

  assert.equal(persis(pohon, "berkas-kosong").length, 1);
  assert.equal(persis(pohon, "berkas-pratinjau").length, 0);

  const inggris = render(english);
  assert.equal(inggris.root.findAllByType("h1")[0].children.join(""), "Files");
});

test("Pencarian pada nama berkas membawa folder induk; pil kategori menyisakan folder beranak", () => {
  const pohon = render();
  const cari = persis(pohon, "berkas-cari")[0];

  act(() => { cari.props.onChange({ target: { value: "repertoar" } }); });
  assert.equal(semua(pohon, "berkas-baris-").length, 1);
  assert.match(teks(semua(pohon, "berkas-baris-")[0]), /Repertoar putih/);

  // Nama folder tak dicari — yang cocok anaknya, folder induk ikut + terbuka.
  act(() => { cari.props.onChange({ target: { value: "latihan" } }); });
  const latihan = semua(pohon, "berkas-baris-");
  assert.equal(latihan.length, 2);
  assert.match(latihan[0].props["data-uji"], /^berkas-baris-folder:latihan$/);
  assert.match(teks(latihan[1]), /Partai latihan/);

  act(() => { cari.props.onChange({ target: { value: "" } }); });
  assert.equal(semua(pohon, "berkas-baris-").length, 5);

  const pil = persis(pohon, "berkas-kategori-tournament")[0];
  act(() => { pil.props.onClick(); });
  assert.equal(persis(pohon, "berkas-kategori-tournament")[0].props["aria-pressed"], true);
  const turnamen = semua(pohon, "berkas-baris-");
  assert.equal(turnamen.length, 2);
  assert.match(turnamen[0].props["data-uji"], /^berkas-baris-folder:turnamen$/);
  assert.match(teks(turnamen[1]), /Turnamen klub/);

  act(() => { persis(pohon, "berkas-kategori-tournament")[0].props.onClick(); });
  assert.equal(persis(pohon, "berkas-kategori-tournament")[0].props["aria-pressed"], false);
  assert.equal(semua(pohon, "berkas-baris-").length, 5);
});

test("Klik baris folder membuka + memilih; chevron hanya menutup tanpa mengganti pilihan", () => {
  const pohon = render();
  assert.equal(semua(pohon, "berkas-baris-berkas:partai-latihan").length, 0);

  klik(pohon, "berkas-baris-folder:latihan");
  assert.equal(persis(pohon, "berkas-pratinjau").length, 1);
  assert.match(teks(persis(pohon, "berkas-pratinjau-judul")[0]), /Latihan/);
  assert.match(teks(persis(pohon, "berkas-pratinjau-lencana")[0]), /Folder/);
  assert.match(teks(persis(pohon, "berkas-item")[0]), /1 item/);
  assert.equal(semua(pohon, "berkas-baris-berkas:partai-latihan").length, 1);

  // Chevron menutup: anak hilang, pilihan tetap.
  klik(pohon, "berkas-buka-folder:latihan");
  assert.equal(semua(pohon, "berkas-baris-berkas:partai-latihan").length, 0);
  assert.match(teks(persis(pohon, "berkas-pratinjau-judul")[0]), /Latihan/);

  klik(pohon, "berkas-buka-folder:latihan");
  assert.equal(semua(pohon, "berkas-baris-berkas:partai-latihan").length, 1);
});

test("Berkas baru masuk ke folder terpilih dan folder ikut terbuka", () => {
  const pohon = render();
  klik(pohon, "berkas-baris-folder:latihan"); // pilih + buka (awalnya tertutup)
  assert.equal(semua(pohon, "berkas-baris-berkas:partai-latihan").length, 1);

  klik(pohon, "berkas-tambah");
  const anak = semua(pohon, "berkas-baris-berkas:partai-latihan");
  assert.equal(anak.length, 1);
  const baru = semua(pohon, "berkas-baris-").find((node) => /^berkas-baris-berkas:baru-/.test(node.props["data-uji"]));
  assert.ok(baru, "berkas_baru_1 harus menjadi anak folder Latihan");
  assert.match(teks(baru), /berkas_baru_1/);
  // Top-level tetap 5; Latihan kini berisi 2 anak → 7 baris terender.
  assert.equal(semua(pohon, "berkas-baris-").length, 7);
  assert.match(teks(persis(pohon, "berkas-pratinjau-judul")[0]), /berkas_baru_1/);
  assert.match(teks(persis(pohon, "berkas-jumlah")[0]), /1 partai/);
  assert.equal(persis(pohon, "berkas-papan")[0].children.length, 64);
  assert.match(teks(persis(pohon, "berkas-langkah")[0]), /Belum ada langkah/);
});

test("Seret berkas ke folder lain memindahkan entri dan folder tujuan terbuka", () => {
  const pohon = render();
  const transfer = transferPalsu();
  const sumber = persis(pohon, "berkas-baris-berkas:catatan-lain")[0];

  act(() => { sumber.props.onDragStart({ dataTransfer: transfer }); });
  const tujuan = persis(pohon, "berkas-baris-folder:turnamen")[0];
  act(() => { tujuan.props.onDragOver({ dataTransfer: transfer, preventDefault() {}, stopPropagation() {} }); });
  assert.equal(tujuan.props["data-sorot"], "true", "folder tujuan tersorot saat diseret");

  act(() => { tujuan.props.onDrop({ dataTransfer: transfer, preventDefault() {}, stopPropagation() {} }); });
  // Anak yang pindah induk di-remount React — pegang instans barunya.
  const sumberSegar = persis(pohon, "berkas-baris-berkas:catatan-lain")[0];
  act(() => { sumberSegar.props.onDragEnd(); });

  // Catatan pindah ke dalam Turnamen (terbuka otomatis); tak ada duplikat.
  // Urut render: Latihan, Turnamen, [Catatan, Turnamen klub], Repertoar, Taktik.
  const baris = semua(pohon, "berkas-baris-");
  assert.equal(baris.length, 6); // 4 top-level + 2 anak Turnamen
  assert.equal(semua(pohon, "berkas-baris-berkas:catatan-lain").length, 1);
  assert.match(baris[2].props["data-uji"], /^berkas-baris-berkas:catatan-lain$/);
  assert.match(baris[3].props["data-uji"], /^berkas-baris-berkas:turnamen-klub$/);
  assert.match(baris[5].props["data-uji"], /^berkas-baris-berkas:taktik-harian$/);

  // Seret ke diri sendiri / tak ada tujuan = tak berubah.
  const sebelum = semua(pohon, "berkas-baris-").length;
  const diri = persis(pohon, "berkas-baris-folder:turnamen")[0];
  act(() => { diri.props.onDragStart({ dataTransfer: transfer }); });
  act(() => { diri.props.onDragOver({ dataTransfer: transfer, preventDefault() {}, stopPropagation() {} }); });
  assert.equal(diri.props["data-sorot"], undefined, "folder tak disorot untuk dirinya sendiri");
  act(() => { diri.props.onDragEnd(); });
  assert.equal(semua(pohon, "berkas-baris-").length, sebelum);
});

test("Hapus lewat tombol dan tombol Delete selalu lewat konfirmasi", () => {
  const pohon = render();
  klik(pohon, "berkas-baris-berkas:catatan-lain");
  klik(pohon, "berkas-hapus");

  assert.equal(persis(pohon, "berkas-modal-hapus").length, 1);
  assert.match(teks(persis(pohon, "berkas-modal-hapus")[0]), /Catatan lain/);
  assert.equal(semua(pohon, "berkas-baris-berkas:catatan-lain").length, 1);

  // Batal: aman, entri utuh.
  klik(pohon, "berkas-hapus-batal");
  assert.equal(persis(pohon, "berkas-modal-hapus").length, 0);
  assert.equal(semua(pohon, "berkas-baris-berkas:catatan-lain").length, 1);

  // Tombol Delete pada wadah layar membuka konfirmasi yang sama.
  const wadah = persis(pohon, "layar-berkas")[0];
  act(() => { wadah.props.onKeyDown({ key: "Delete", target: null, preventDefault() {} }); });
  assert.equal(persis(pohon, "berkas-modal-hapus").length, 1);

  klik(pohon, "berkas-hapus-konfirmasi");
  assert.equal(persis(pohon, "berkas-modal-hapus").length, 0);
  assert.equal(semua(pohon, "berkas-baris-berkas:catatan-lain").length, 0);
  // Pilihan yang hilang otomatis dibersihkan kembali ke pratinjau kosong.
  assert.equal(persis(pohon, "berkas-kosong").length, 1);
});

test("Folder baru menempel di akar, pratinjau hitung item, dialog tanpa jenis berkas", () => {
  const pohon = render();
  klik(pohon, "folder-tambah");

  const baris = semua(pohon, "berkas-baris-");
  assert.equal(baris.length, 6);
  assert.match(baris[0].props["data-uji"], /^berkas-baris-folder:/);
  assert.match(teks(baris[0]), /folder_baru_1/);

  assert.equal(persis(pohon, "berkas-pratinjau").length, 1);
  assert.match(teks(persis(pohon, "berkas-pratinjau-judul")[0]), /folder_baru_1/);
  assert.match(teks(persis(pohon, "berkas-item")[0]), /0 item/);
  assert.equal(persis(pohon, "berkas-papan").length, 0);

  klik(pohon, "berkas-edit");
  assert.equal(persis(pohon, "berkas-modal-edit").length, 1);
  const tombolJenis = pohon.root.findAll(
    (node) => /^berkas-edit-(game|repertoire|tournament|puzzle|other)$/.test(node.props["data-uji"] ?? ""),
  );
  assert.equal(tombolJenis.length, 0);
});

test("Memilih berkas: pratinjau papan 64 petak, daftar partai, navigasi langkah", () => {
  const pohon = render();
  klik(pohon, "berkas-baris-berkas:repertoar-putih");

  assert.match(teks(persis(pohon, "berkas-pratinjau-judul")[0]), /Repertoar putih/);
  assert.match(teks(persis(pohon, "berkas-pratinjau-lencana")[0]), /Repertoar/);
  assert.match(teks(persis(pohon, "berkas-jumlah")[0]), /2 partai/);
  assert.equal(semua(pohon, "berkas-partai-").length, 2);
  assert.equal(persis(pohon, "berkas-papan")[0].children.length, 64);

  const langkahAktif = () => pohon.root.findAll((node) => node.props["aria-current"] === "step");
  assert.equal(langkahAktif().length, 0);
  assert.equal(persis(pohon, "berkas-langkah-pertama")[0].props.disabled, true);

  klik(pohon, "berkas-langkah-berikutnya");
  assert.equal(teks(langkahAktif()[0]), "e4");
  klik(pohon, "berkas-langkah-berikutnya");
  assert.equal(teks(langkahAktif()[0]), "e5");
  klik(pohon, "berkas-langkah-terakhir");
  assert.equal(teks(langkahAktif()[0]), "Nf6");
  assert.equal(persis(pohon, "berkas-langkah-berikutnya")[0].props.disabled, true);
  klik(pohon, "berkas-langkah-pertama");
  assert.equal(langkahAktif().length, 0);

  // Ganti partai mereset ply ke posisi awal.
  act(() => { semua(pohon, "berkas-partai-")[1].props.onClick(); });
  assert.equal(langkahAktif().length, 0);
  assert.match(teks(semua(pohon, "berkas-partai-")[1]), /Italia/);
});

test("Dialog edit mengganti nama dan jenis berkas (anak folder ikut terlihat)", () => {
  const pohon = render();
  klik(pohon, "berkas-buka-folder:latihan"); // buka tanpa memilih
  klik(pohon, "berkas-baris-berkas:partai-latihan");

  klik(pohon, "berkas-edit");
  assert.equal(persis(pohon, "berkas-modal-edit").length, 1);
  assert.equal(persis(pohon, "berkas-edit-tournament")[0].props["aria-pressed"], false);

  act(() => { persis(pohon, "berkas-edit-nama")[0].props.onChange({ target: { value: "Partai malam" } }); });
  klik(pohon, "berkas-edit-tournament");
  act(() => { persis(pohon, "berkas-form-edit")[0].props.onSubmit({ preventDefault() {} }); });

  assert.equal(persis(pohon, "berkas-modal-edit").length, 0);
  assert.match(teks(persis(pohon, "berkas-pratinjau-judul")[0]), /Partai malam/);
  assert.match(teks(persis(pohon, "berkas-pratinjau-lencana")[0]), /Turnamen/);
  const baris = semua(pohon, "berkas-baris-berkas:partai-latihan");
  assert.equal(baris.length, 1);
  assert.match(teks(baris[0]), /Partai malam/);
});
