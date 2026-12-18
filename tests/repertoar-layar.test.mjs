// Kontrak layar LatihanRepertoar (total rebuild gaya tab Train/Build panel
// praktik En Croissant, GPL-3.0: perilaku diadopsi; kode ditulis ulang):
// muat kosong → dialog buat baru, buat repertoar, papan + rel tab, alur
// latihan (mulai → benar → nilai → selesai; salah → notifikasi → maju →
// lanjut), dan tab Bangun (peringatan sebelum awal, preset, statistik,
// tandai awal). IndexedDB memakai fake-indexeddb satu DB per proses.
import "fake-indexeddb/auto";
import test, { after } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import TestRenderer from "react-test-renderer";
import * as tsFsrs from "ts-fsrs";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";
import { repertoar as repertoarId } from "../src/lib/terjemahan/id/repertoar.js";
import { FEN_AWAL } from "../src/halaman/LatihanRepertoar/logika/pohonRepertoar.js";
import { tutupRepertoarDb } from "../src/halaman/LatihanRepertoar/logika/penyimpananRepertoar.js";

const { act } = TestRenderer;
after(async () => {
  await tutupRepertoarDb();
});

/** Tutup lalu hapus DB agar tiap uji memulai dari penyimpanan kosong. */
async function resetDb() {
  await tutupRepertoarDb();
  await new Promise((resolve, reject) => {
    const permintaan = indexedDB.deleteDatabase("maestro_repertoar_v2");
    permintaan.onsuccess = resolve;
    permintaan.onerror = () => reject(permintaan.error);
    permintaan.onblocked = resolve;
  });
}

function t(kunci, ganti = {}) {
  let teks = kunci.split(".").reduce((n, b) => n?.[b], { repertoar: repertoarId }) ?? kunci;
  for (const [k, v] of Object.entries(ganti)) teks = teks.replaceAll(`{${k}}`, String(v));
  return teks;
}

/** Prop papan terakhir yang dimount (mock PapanLatihan menangkap props). */
let papan = null;

const muat = buatPemuatJsx(
  {
    "src/lib/i18n.jsx": { useI18n: () => ({ t, bahasa: "id" }) },
    "src/components/ui/index.js": {
      PanelLayar: ({ children }) => React.createElement("section", null, children),
    },
    "src/components/ui/SelectDaftar.jsx": {
      default: ({ nilai, opsi, onPilih, dataUji }) =>
        React.createElement(
          "select",
          { "data-uji": dataUji, value: nilai, onChange: (e) => onPilih(e.target.value) },
          opsi.map((o) => React.createElement("option", { key: o.nilai, value: o.nilai }, o.label)),
        ),
    },
    "src/components/ui/Notifikasi.jsx": {
      default: ({ pesan, aktif }) =>
        aktif && pesan
          ? React.createElement("p", { "data-uji": "uji-notifikasi" }, pesan.teks)
          : null,
    },
    "src/components/ui/DialogFormulir.jsx": {
      default: ({ terbuka, judul, labelTutup, onTerbuka, children }) =>
        terbuka
          ? React.createElement(
              "div",
              { role: "dialog" },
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
    "src/components/ui/DialogKonfirmasi.jsx": {
      default: ({ terbuka, judul, deskripsi, labelBatal, labelAksi, onAksi, onTerbuka }) =>
        terbuka
          ? React.createElement(
              "div",
              { role: "dialog" },
              React.createElement("p", null, judul),
              React.createElement("p", null, deskripsi),
              React.createElement("button", { "data-uji": "uji-batal", onClick: () => onTerbuka(false) }, labelBatal),
              React.createElement("button", { "data-uji": "uji-konfirmasi-aksi", onClick: onAksi }, labelAksi),
            )
          : null,
    },
    "src/components/ui/tooltip.jsx": {
      TooltipLabel: ({ children }) => children,
      Tooltip: ({ children }) => children,
      TooltipTrigger: ({ children }) => children,
      TooltipContent: () => null,
      TooltipProvider: ({ children }) => children,
    },
    "src/halaman/LatihanRepertoar/komponen/PapanLatihan.jsx": {
      default: (props) => {
        papan = props;
        return React.createElement("div", { "data-uji": "uji-papan" });
      },
    },
  },
  { "ts-fsrs": tsFsrs },
);

const Layar = muat("src/halaman/LatihanRepertoar/LatihanRepertoar.jsx").default;

async function render() {
  let view;
  await act(async () => {
    view = TestRenderer.create(
      React.createElement(Layar, { aktif: true, onKembali() {}, onJelajah() {} }),
    );
  });
  await act(async () => {
    await new Promise((r) => setTimeout(r, 20));
  });
  return view;
}

/** Gabung seluruh teks render (bukan JSON Fiber). */
function teksNode(n) {
  if (n == null) return "";
  if (typeof n === "string" || typeof n === "number") return String(n);
  if (Array.isArray(n)) return n.map(teksNode).join("");
  // node toJSON menyimpan anak di field `children`; instance uji di props.
  if (n.children != null) return teksNode(n.children);
  if (n.props?.children != null) return teksNode(n.props.children);
  return "";
}
const isi = (view) => teksNode(view.toJSON());
const tombol = (view, label) =>
  view.root.findAllByType("button").find((b) => teksNode(b.props.children).includes(label));
const gerak = async (view, from, to) => {
  await act(async () => {
    papan.onLangkah({ from, to });
    await new Promise((r) => setTimeout(r, 5));
  });
};

test("muat tanpa data: dialog repertoar baru terbuka dan layar tidak pernah kosong", async () => {
  await resetDb();
  const view = await render();
  const teks = isi(view);
  assert.ok(view.root.findByProps({ "data-uji": "latihan-repertoar" }));
  assert.ok(teks.includes("Repertoar baru"), "judul dialog tampil");
  assert.equal(view.root.findAllByProps({ role: "dialog" }).length, 1);
  await act(async () => view.unmount());
});

test("buat repertoar: dialog tertutup, papan + panel tab terpasang", async () => {
  await resetDb();
  const view = await render();
  const form = view.root.findByProps({ "data-uji": "form-repertoar-baru" });
  const input = view.root.findAllByType("input").find((i) => i.props.type !== "radio");
  await act(async () => input.props.onChange({ target: { value: "  Repertoar Uji  " } }));
  const radio = view.root.findAllByType("input").find((i) => i.props.value === "b");
  await act(async () => radio.props.onChange());
  await act(async () => {
    await form.props.onSubmit({ preventDefault() {} });
    await new Promise((r) => setTimeout(r, 20));
  });
  assert.equal(view.root.findAllByProps({ role: "dialog" }).length, 0, "dialog tertutup setelah berhasil");
  const teks = isi(view);
  assert.ok(teks.includes("Repertoar Uji"), "nama muncul di pemilih");
  assert.ok(teks.includes("Tidak ada posisi"), "deck kosong → ajakan tab Bangun");
  assert.ok(teks.includes("Ke tab Bangun"), "tombol pindah ke tab Bangun");
  assert.ok(papan, "papan terpasang");
  assert.equal(papan.fen, FEN_AWAL);
  assert.equal(papan.pihak, "b", "orientasi = warna repertoar");
  assert.equal(papan.terkunci, false, "tab Latihan fase siap: papan bebas membangun");
  const select = view.root.findByProps({ "data-uji": "pilih-repertoar" });
  assert.equal(select.props.value.length > 0, true);
  await act(async () => view.unmount());
});

test("tab Bangun: preset membangun pohon + statistik, deck tetap kosong di luar awal", async () => {
  await resetDb();
  const view = await render();
  const form = view.root.findByProps({ "data-uji": "form-repertoar-baru" });
  const input = view.root.findAllByType("input").find((i) => i.props.type !== "radio");
  await act(async () => input.props.onChange({ target: { value: "Repertoar Preset" } }));
  await act(async () => {
    await form.props.onSubmit({ preventDefault() {} });
    await new Promise((r) => setTimeout(r, 20));
  });
  await act(async () => view.root.findByProps({ "data-uji": "tab-bangun" }).props.onClick());
  let teks = isi(view);
  assert.ok(teks.includes("Mulai cepat"), "kartu preset tampil di pohon kosong");
  assert.ok(teks.includes("Catalan"));
  const preset = tombol(view, "Catalan");
  await act(async () => preset.props.onClick());
  await act(async () => new Promise((r) => setTimeout(r, 20)));
  teks = isi(view);
  assert.ok(teks.includes("Total langkah"), "bilah statistik pohon tampil");
  assert.ok(!teks.includes("Mulai cepat"), "preset hilang setelah pohon terisi");
  assert.ok(!teks.includes("sebelum posisi Awal"), "awal = ujung preset → tanpa peringatan");
  assert.ok(teks.includes("Belum ada langkah di posisi ini"), "ujung jalur tanpa anak");
  assert.notEqual(papan.fen, FEN_AWAL, "papan maju mengikuti ujung preset");
  // Semua node preset berada di awalan `awal` → deck latihan kosong.
  await act(async () => view.root.findByProps({ "data-uji": "tab-latihan" }).props.onClick());
  teks = isi(view);
  assert.ok(teks.includes("Tidak ada posisi"));
  assert.ok(teks.includes("Ke tab Bangun"));
  await act(async () => view.unmount());
});

test("latihan: mulai → benar → nilai → maju; salah → notifikasi → maju → lanjut", async () => {
  await resetDb();
  const view = await render();
  // Buat repertoar (default PUTIH) lalu bangun garis legal sesuai giliran papan:
  // e4 e5 Nf3 Nf6 Bc4 → dua kartu putih (sesudah e5, sesudah Nf6).
  const form = view.root.findByProps({ "data-uji": "form-repertoar-baru" });
  const input = view.root.findAllByType("input").find((i) => i.props.type !== "radio");
  await act(async () => input.props.onChange({ target: { value: "Repertoar Alur" } }));
  await act(async () => {
    await form.props.onSubmit({ preventDefault() {} });
    await new Promise((r) => setTimeout(r, 20));
  });
  await act(async () => view.root.findByProps({ "data-uji": "tab-bangun" }).props.onClick());
  await gerak(view, "e2", "e4");
  await gerak(view, "e7", "e5");
  await gerak(view, "g1", "f3");
  await gerak(view, "g8", "f6");
  await gerak(view, "f1", "c4");
  let teks = isi(view);
  assert.ok(teks.includes("Total langkah: 5"), "pohon tumbuh 5 langkah");

  // Tab latihan: deck 2 kartu → Mulai latihan.
  await act(async () => view.root.findByProps({ "data-uji": "tab-latihan" }).props.onClick());
  teks = isi(view);
  assert.ok(teks.includes("Mulai latihan"), "kartu jatuh tempo tersedia");
  await act(async () => view.root.findByProps({ "data-uji": "mulai-latihan" }).props.onClick());
  teks = isi(view);
  assert.ok(teks.includes("Buat langkahmu di papan"), "fase menunggu");
  assert.equal(papan.terkunci, false, "menunggu: papan menerima jawaban");
  assert.notEqual(papan.fen, FEN_AWAL, "papan di posisi kartu pertama (sesudah e5)");

  // Jawaban benar: Nf3 → panel nilai 1-4, papan terkunci.
  await gerak(view, "g1", "f3");
  teks = isi(view);
  assert.ok(teks.includes("Seberapa sulit"), "panel nilai 1-4 tampil");
  assert.equal(papan.terkunci, true, "fase benar: papan terkunci");
  await act(async () => view.root.findByProps({ "data-uji": "nilai-baik" }).props.onClick());
  await act(async () => new Promise((r) => setTimeout(r, 20)));
  teks = isi(view);
  assert.ok(teks.includes("Buat langkahmu di papan"), "kartu kedua langsung menunggu");
  assert.ok(!teks.includes("Semua posisi sudah dilatih"), "satu kartu belum dilatih");

  // Jawaban salah: d4 (jawaban benar Bc4) → notifikasi + Lanjut, papan terkunci.
  const fenSebelumSalah = papan.fen;
  await gerak(view, "d2", "d4");
  teks = isi(view);
  assert.ok(teks.includes("Langkah benar adalah Bc4"), "notifikasi langkah benar");
  assert.ok(teks.includes("Lanjut"), "tombol Lanjut tampil");
  assert.equal(papan.terkunci, true, "fase salah: papan terkunci");
  // 500 ms kemudian papan maju ke langkah benar (goToNext EC).
  await act(async () => new Promise((r) => setTimeout(r, 600)));
  assert.notEqual(papan.fen, fenSebelumSalah, "papan maju ke langkah benar setelah 500 ms");
  await act(async () => view.root.findByProps({ "data-uji": "lanjut" }).props.onClick());
  await act(async () => new Promise((r) => setTimeout(r, 20)));
  teks = isi(view);
  assert.ok(teks.includes("Semua posisi sudah dilatih"), "tak ada kartu jatuh tempo → siap");
  assert.equal(papan.terkunci, false, "kembali siap");
  await act(async () => view.unmount());
});
