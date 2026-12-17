// Kontrak layar Berkas: render alat + chip + pohon + panel kanan, pilih
// berkas → kartu (nama tanpa .pgn, lencana jenis, daftar partai, pratinjau),
// buka partai ke papan (onAnalisa), pencarian/filter, alur buat berkas &
// folder dengan galat, serta klik kanan → Hapus + konfirmasi. Perilaku
// diadopsi dari Files En Croissant (GPL-3.0); kode ditulis ulang untuk repo
// ini. IndexedDB memakai fake-indexeddb (satu DB proses, nama kasus unik).
import "fake-indexeddb/auto";
import test, { after } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";
import { berkas as berkasId } from "../src/lib/terjemahan/id/berkas.js";
import { berkas as berkasEn } from "../src/lib/terjemahan/en/berkas.js";
import {
  buatBerkas,
  buatFolder,
  tutupBerkasDb,
} from "../src/halaman/Berkas/logika/penyimpananBerkas.js";

const { act } = TestRenderer;
after(async () => {
  await tutupBerkasDb();
});

function t(kunci, ganti = {}) {
  let teks = kunci.split(".").reduce((n, b) => n?.[b], { berkas: berkasId }) ?? kunci;
  for (const [k, v] of Object.entries(ganti)) teks = teks.replaceAll(`{${k}}`, String(v));
  return teks;
}

const muat = buatPemuatJsx(
  {
    "src/lib/i18n.jsx": { useI18n: () => ({ t, bahasa: "id" }) },
    "src/components/ui/index.js": {
      PanelLayar: ({ judul, headerKanan, children }) =>
        React.createElement(
          "section",
          null,
          React.createElement("h1", null, judul),
          headerKanan,
          children,
        ),
    },
    "src/components/ui/DialogKonfirmasi.jsx": {
      default: ({
        terbuka,
        judul,
        paragraf,
        labelBatal,
        labelAksi,
        onAksi,
        onTerbuka,
        dataUjiAksi,
      }) =>
        terbuka
          ? React.createElement(
              "div",
              { "data-uji": "uji-konfirmasi" },
              React.createElement("p", null, judul),
              ...(paragraf ?? []).map((teks, i) =>
                React.createElement("p", { key: i }, teks),
              ),
              React.createElement(
                "button",
                { "data-uji": "uji-batal", onClick: () => onTerbuka(false) },
                labelBatal,
              ),
              React.createElement(
                "button",
                { "data-uji": dataUjiAksi, onClick: onAksi },
                labelAksi,
              ),
            )
          : null,
    },
    "src/components/ui/DialogFormulir.jsx": {
      default: ({ terbuka, judul, labelTutup, onTerbuka, children }) =>
        terbuka
          ? React.createElement(
              "div",
              { "data-uji": "uji-formulir" },
              React.createElement("p", null, judul),
              children,
              React.createElement(
                "button",
                { "data-uji": "uji-tutup", onClick: () => onTerbuka(false) },
                labelTutup,
              ),
            )
          : null,
    },
    "src/components/ui/Notifikasi.jsx": {
      default: ({ pesan, aktif }) =>
        aktif && pesan
          ? React.createElement("p", { "data-uji": "berkas-notifikasi" }, pesan.teks)
          : null,
    },
    "src/components/ui/tooltip.jsx": {
      TooltipLabel: ({ children }) => children,
      Tooltip: ({ children }) => children,
      TooltipTrigger: ({ children }) => children,
      TooltipContent: () => null,
      TooltipProvider: ({ children }) => children,
    },
  },
  {},
);

const Berkas = muat("src/halaman/Berkas/Berkas.jsx").default;

const PGN_DUA = `[White "Alpha"]
[Black "Beta"]
[Event "Turnamen A"]
[Result "1-0"]

1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7# 1-0

[White "Gamma"]
[Black "Delta"]
[Event "Turnamen B"]
[Result "0-1"]

1. d4 d5 0-1
`;

const istirahat = () => new Promise((resolve) => setTimeout(resolve, 25));

async function pasang(onAnalisa = () => false) {
  let view;
  await act(async () => {
    view = TestRenderer.create(React.createElement(Berkas, { aktif: true, onAnalisa }));
    await istirahat();
  });
  return view;
}

const uji = (view, dataUji) => view.root.findByProps({ "data-uji": dataUji });
const ujiSemua = (view, dataUji) =>
  view.root.findAll((node) => node.props["data-uji"] === dataUji);
const barisPath = (view, path) =>
  view.root.findAll(
    (node) => node.props["data-uji"] === "berkas-baris" && node.props["data-path"] === path,
  );
const teksJSON = (view) => JSON.stringify(view.toJSON());

function kunciRata(obj, awalan = "") {
  const hasil = [];
  for (const [k, v] of Object.entries(obj)) {
    const path = awalan ? `${awalan}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) hasil.push(...kunciRata(v, path));
    else hasil.push(path);
  }
  return hasil.sort();
}

test("paritas kamus berkas id/en dan string kunci En Croissant", () => {
  assert.deepEqual(kunciRata(berkasId), kunciRata(berkasEn));
  // String En Croissant yang kita salin apa adanya.
  assert.equal(berkasEn.modal.buatJudul, "Create file");
  assert.equal(berkasEn.modal.folderJudul, "New folder");
  assert.equal(berkasEn.modal.editJudul, "Edit file");
  assert.equal(berkasEn.modal.namaWajib, "Name is required");
  assert.equal(berkasEn.modal.sudahAdaBerkas, "File already exists");
  assert.equal(berkasEn.modal.sudahAdaFolder, "A folder with this name already exists");
  assert.equal(berkasEn.modal.pgnPh, "Leave empty to start from scratch");
  assert.equal(berkasEn.kosong, "No file selected");
  assert.equal(berkasEn.bukaFolder, "Open folder in file explorer");
  assert.equal(berkasEn.hapus.takBisaBatal, "This action cannot be undone.");
  assert.equal(berkasEn.edit, "Edit Metadata");
});

test("render awal: judul, alat pencarian, dua tombol buat, lima chip, panel kosong", async () => {
  const view = await pasang();
  assert.equal(view.root.findByType("h1").children[0], "Berkas");
  const cariInput = uji(view, "berkas-cari");
  assert.equal(cariInput.props.placeholder, "Cari");
  assert.equal(cariInput.props.value, "");
  uji(view, "berkas-buat-file");
  uji(view, "berkas-buat-folder");
  for (const tipe of ["repertoire", "game", "tournament", "puzzle", "other"]) {
    assert.equal(uji(view, `berkas-filter-${tipe}`).props["aria-pressed"], false);
  }
  assert.ok(teksJSON(view).includes("Tidak ada berkas dipilih"));
  assert.equal(ujiSemua(view, "berkas-baris").length, 0);
  await act(async () => view.unmount());
});

test("pohon → pilih → kartu → buka partai (onAnalisa) + klik ganda", async () => {
  await buatFolder({ nama: "LayarTurnamen" });
  await buatBerkas({
    nama: "LayarFinal",
    induk: "/",
    pgn: PGN_DUA,
    metadata: { type: "game", tags: [] },
  });
  await buatBerkas({
    nama: "LayarLatihan",
    induk: "/LayarTurnamen",
    pgn: PGN_DUA,
    metadata: { type: "repertoire", tags: ["x"] },
  });

  const panggilan = [];
  const view = await pasang((partai) => {
    panggilan.push(partai);
    return false;
  });

  const barisFolder = barisPath(view, "/LayarTurnamen");
  assert.equal(barisFolder.length, 1);
  assert.equal(ujiSemua(view, "berkas-baris").length, 2, "folder kolaps: anaknya belum tampil");

  // Klik folder = rentangkan + pilih → panel folder tampil.
  await act(async () => barisFolder[0].props.onClick());
  assert.equal(ujiSemua(view, "berkas-baris").length, 3, "anak folder muncul setelah rentang");
  assert.ok(teksJSON(view).includes("LayarTurnamen"));
  assert.ok(teksJSON(view).includes("1 item"));

  // Pilih berkas → kartu.
  const barisFile = barisPath(view, "/LayarFinal.pgn");
  await act(async () => barisFile[0].props.onClick());
  const judul = view.root.findAllByType("h2").at(-1);
  assert.equal(judul.children[0], "LayarFinal", "nama tampil tanpa .pgn");
  assert.ok(teksJSON(view).includes("Partai"), "lencana jenis game");
  const partaiBaris = ujiSemua(view, "berkas-partai-baris");
  assert.equal(partaiBaris.length, 2);
  assert.ok(teksJSON(view).includes("Alpha - Beta"));
  assert.ok(teksJSON(view).includes("Gamma - Delta"));

  // Buka partai aktif (awal = partai pertama).
  await act(async () => uji(view, "berkas-buka").props.onClick());
  assert.equal(panggilan.at(-1).format, "pgn");
  assert.ok(panggilan.at(-1).string.includes("Alpha"));

  // Pilih partai kedua di daftar → buka membuka blok kedua.
  await act(async () => partaiBaris[1].props.onClick());
  assert.equal(ujiSemua(view, "berkas-partai-baris")[1].props["aria-current"], "true");
  await act(async () => uji(view, "berkas-buka").props.onClick());
  assert.ok(panggilan.at(-1).string.includes("Gamma"));

  // Klik ganda baris pohon = buka partai pertama.
  await act(async () => barisPath(view, "/LayarFinal.pgn")[0].props.onDoubleClick());
  assert.ok(panggilan.at(-1).string.includes("Alpha"));

  // Pratinjau & navigasi langkah ada.
  uji(view, "berkas-pratinjau");
  uji(view, "berkas-notasi");
  uji(view, "berkas-nav-akhir");
  await act(async () => view.unmount());
});

test("pencarian substring tanpa huruf besar-kecil, Escape membersihkan, chip menyaring", async () => {
  const view = await pasang();
  const cariInput = uji(view, "berkas-cari");

  await act(async () => cariInput.props.onChange({ target: { value: "Akhir" } }));
  assert.equal(ujiSemua(view, "berkas-baris").length, 0, "tidak ada nama 'Akhir'");
  await act(async () => cariInput.props.onChange({ target: { value: "final" } }));
  assert.equal(barisPath(view, "/LayarFinal.pgn").length, 1);
  assert.equal(barisPath(view, "/LayarTurnamen").length, 0, "folder tak cocok & anak terpangkas");

  await act(async () => cariInput.props.onChange({ target: { value: "zzz-tidak-ada" } }));
  assert.ok(teksJSON(view).includes("Tidak ada hasil"));

  // Escape membersihkan pencarian.
  await act(async () =>
    uji(view, "berkas-cari").props.onKeyDown({
      key: "Escape",
      ctrlKey: false,
      metaKey: false,
      currentTarget: { blur() {} },
    }),
  );
  assert.equal(uji(view, "berkas-cari").props.value, "");
  assert.equal(ujiSemua(view, "berkas-baris").length, 2);

  // Chip tipe: repertoire hanya menyisakan berkas repertoire (+ folder induk).
  await act(async () => uji(view, "berkas-filter-repertoire").props.onClick());
  assert.equal(barisPath(view, "/LayarTurnamen/LayarLatihan.pgn").length, 1);
  assert.equal(barisPath(view, "/LayarFinal.pgn").length, 0);
  assert.equal(barisPath(view, "/LayarTurnamen").length, 1, "folder induk tetap tampil");
  // Klik lagi → lepas.
  await act(async () => uji(view, "berkas-filter-repertoire").props.onClick());
  assert.equal(barisPath(view, "/LayarFinal.pgn").length, 1);
  await act(async () => view.unmount());
});

test("alur buat berkas: galat nama kosong, sukses terpilih, galat duplikat", async () => {
  const view = await pasang();

  await act(async () => uji(view, "berkas-buat-file").props.onClick());
  assert.ok(teksJSON(view).includes("Buat berkas"));
  const isiNama = () => uji(view, "berkas-nama");

  // Submit kosong → galat.
  await act(async () => {
    uji(view, "uji-formulir").findByType("form").props.onSubmit({ preventDefault() {} });
    await istirahat();
  });
  assert.equal(uji(view, "berkas-nama-galat").children[0], "Nama wajib diisi");

  // Isi nama → sukses, modal tertutup, kartu langsung tampil.
  await act(async () => isiNama().props.onChange({ target: { value: "UjiBuat" } }));
  await act(async () => {
    uji(view, "uji-formulir").findByType("form").props.onSubmit({ preventDefault() {} });
    await istirahat();
  });
  assert.equal(view.root.findAll((n) => n.props["data-uji"] === "uji-formulir").length, 0);
  assert.equal(barisPath(view, "/UjiBuat.pgn").length, 1);
  const judul = view.root.findAllByType("h2").at(-1);
  assert.equal(judul.children[0], "UjiBuat");

  // Duplikat → galat EC.
  await act(async () => uji(view, "berkas-buat-file").props.onClick());
  await act(async () => isiNama().props.onChange({ target: { value: "LayarFinal" } }));
  await act(async () => {
    uji(view, "uji-formulir").findByType("form").props.onSubmit({ preventDefault() {} });
    await istirahat();
  });
  assert.equal(
    uji(view, "berkas-nama-galat").children[0],
    "Berkas dengan nama ini sudah ada",
  );
  await act(async () => uji(view, "uji-tutup").props.onClick());

  // Buat folder baru → baris + panel folder saat diklik.
  await act(async () => uji(view, "berkas-buat-folder").props.onClick());
  await act(async () => isiNama().props.onChange({ target: { value: "UjiFolder" } }));
  await act(async () => {
    uji(view, "uji-formulir").findByType("form").props.onSubmit({ preventDefault() {} });
    await istirahat();
  });
  const barisFolder = barisPath(view, "/UjiFolder");
  assert.equal(barisFolder.length, 1);
  await act(async () => barisFolder[0].props.onClick());
  assert.ok(teksJSON(view).includes("0 item"));
  await act(async () => view.unmount());
});

test("klik kanan → menu Buka/Hapus, konfirmasi menghapus berkas", async () => {
  await buatBerkas({ nama: "LayarSampah", induk: "/", pgn: '[White "S"]\n[Black "T"]\n\n1. e4 *' });
  await buatBerkas({ nama: "LayarSelamat", induk: "/", pgn: '[White "S"]\n[Black "T"]\n\n1. d4 *' });
  const panggilan = [];
  const view = await pasang((partai) => {
    panggilan.push(partai);
    return false;
  });

  const barisSampah = barisPath(view, "/LayarSampah.pgn")[0];
  await act(async () =>
    barisSampah.props.onContextMenu({ clientX: 30, clientY: 40, preventDefault() {} }),
  );
  // Menu memuat Buka & Hapus; Buka langsung membuka tanpa memilih.
  uji(view, "berkas-menu-buka");
  await act(async () => uji(view, "berkas-menu-buka").props.onClick());
  assert.equal(panggilan.at(-1).format, "pgn");

  await act(async () =>
    barisPath(view, "/LayarSampah.pgn")[0].props.onContextMenu({
      clientX: 30,
      clientY: 40,
      preventDefault() {},
    }),
  );
  await act(async () => uji(view, "berkas-menu-hapus").props.onClick());
  uji(view, "uji-konfirmasi");
  const jsonKonfirmasi = teksJSON(view);
  assert.ok(jsonKonfirmasi.includes("Hapus berkas"));
  assert.ok(jsonKonfirmasi.includes("LayarSampah"));
  assert.ok(jsonKonfirmasi.includes("Tindakan ini tidak bisa dibatalkan."));

  // Batal dulu: berkas tetap ada.
  await act(async () => uji(view, "uji-batal").props.onClick());
  assert.equal(barisPath(view, "/LayarSampah.pgn").length, 1);

  // Konfirmasi: berkas hilang, panel kembali kosong.
  await act(async () =>
    barisPath(view, "/LayarSampah.pgn")[0].props.onContextMenu({
      clientX: 30,
      clientY: 40,
      preventDefault() {},
    }),
  );
  await act(async () => uji(view, "berkas-menu-hapus").props.onClick());
  await act(async () => {
    uji(view, "berkas-hapus-konfirmasi").props.onClick();
    await istirahat();
  });
  assert.equal(barisPath(view, "/LayarSampah.pgn").length, 0);
  assert.equal(barisPath(view, "/LayarSelamat.pgn").length, 1);
  assert.ok(teksJSON(view).includes("Tidak ada berkas dipilih"));
  await act(async () => view.unmount());
});
