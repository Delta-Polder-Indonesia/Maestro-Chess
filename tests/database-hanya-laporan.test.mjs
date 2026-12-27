import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { createRequire } from "node:module";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

/*
 * Kontrak layar Database: ia adalah report analisa (akun Chess.com / Lichess.org
 * dan impor PGN). Penyimpanan tambahan yang pernah ditulis ke basis data yang
 * sama — riwayat main "Main Catur"/"Play Bots" dan koleksi "Variants" — tidak
 * boleh ikut muncul di daftar koleksi, filter, maupun statistik layar ini.
 * Riwayat itu tampil di layar File.
 */
const { act } = TestRenderer;
const require = createRequire(import.meta.url);
const flush = async () => { for (let i = 0; i < 8; i += 1) await new Promise((resolve) => setImmediate(resolve)); };
const kosong = () => null;

/* Panel Database membaca `document` untuk mengukur antarmuka; cukup stub. */
function browser() {
  const lamaDocument = globalThis.document;
  const lamaWindow = globalThis.window;
  globalThis.document = { querySelector: () => null };
  globalThis.window = { setTimeout, clearTimeout, matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }) };
  return () => {
    if (lamaDocument === undefined) delete globalThis.document; else globalThis.document = lamaDocument;
    if (lamaWindow === undefined) delete globalThis.window; else globalThis.window = lamaWindow;
  };
}

const KOLEKSI_LAPORAN = [
  { id: "chesscom:ana", platform: "chessCom", username: "ana", label: "ana Chess.com", jumlahPartai: 40 },
  { id: "impor:impor", platform: "impor", username: "impor", label: "PGN Import", jumlahPartai: 7 },
];
const KOLEKSI_TAMBAHAN = [
  { id: "main catur:", platform: "Main Catur", username: "", label: "Main Catur", jumlahPartai: 5 },
  { id: "play bots:", platform: "Play Bots", username: "", label: "Play Bots", jumlahPartai: 9 },
  { id: "variants:local", platform: "variants", username: "local", label: "Variants", jumlahPartai: 3 },
];

function siapkan({ revisi = 0, galat = false } = {}) {
  const panggilan = { koleksi: [], ringkas: [], daftar: [], statistik: [] };
  const muat = buatPemuatJsx({
    "src/components/ui/index.js": { PanelLayar: ({ children }) => React.createElement(React.Fragment, null, children) },
    "src/components/ui/Notifikasi.jsx": { default: kosong },
    "src/components/koleksi/index.js": { StatusPemulihan: kosong },
    "src/components/svg/index.js": { Back: kosong, IkonJelajahi: kosong },
    "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => React.createElement(React.Fragment, null, children) },
    "src/lib/i18n.jsx": { useI18n: () => ({ t: (kunci) => kunci, bahasa: "id" }) },
    "src/lib/clipboard.js": { salinTeks: async () => true },
    "src/modul/koleksi/database.js": {
      bacaRevisiBasis: () => revisi,
      langgananRevisi: () => () => {},
      ambilSemuaKoleksi: async () => {
        if (galat) throw new Error("baca gagal");
        return [...KOLEKSI_LAPORAN, ...KOLEKSI_TAMBAHAN];
      },
      hitungStatistikBasisData: async (partai) => {
        panggilan.statistik.push((partai ?? []).map((baris) => baris.koleksiId));
        return { total: (partai ?? []).length };
      },
      ambilDaftarPartai: async (opsi) => {
        panggilan.daftar.push(opsi?.koleksiId ?? null);
        return { partai: [{ id: "p-1", koleksiId: "chesscom:ana", timestamp: 1_700_000_000_000 }] };
      },
      hitungStatistikKoleksiRingan: async (koleksiId) => {
        panggilan.ringkas.push(koleksiId);
        return { partai: 1 };
      },
      pastikanKoleksi: async () => null,
      ambilPartai: async () => { throw new Error("tidak diuji di sini"); },
      hapusKoleksi: async () => true,
      hapusPartai: async () => true,
      eksporPgnKoleksi: async () => "",
      bersihkanBasisData: async () => false,
    },
    "src/modul/koleksi/index.js": { cobaBacaDaftarAkun: () => ({ berhasil: true, daftar: [] }) },
    "src/halaman/Database/komponen/formatDatabase.js": { BARIS_PER_HALAMAN: 20 },
    "src/halaman/Database/komponen/toolbarTabel.jsx": {
      default: (props) => {
        panggilan.koleksi.push(["toolbar", props.koleksiList.map((item) => item.id)]);
        return kosong(props);
      },
    },
    "src/halaman/Database/komponen/kolomKoleksi.jsx": {
      default: (props) => {
        const daftar = (props.koleksiList ?? props.koleksi ?? props.daftar ?? []).map((item) => item?.id).filter(Boolean);
        if (daftar.length || props.koleksiList !== undefined) panggilan.koleksi.push(["kolom", daftar]);
        return kosong(props);
      },
    },
    "src/halaman/Database/komponen/panelRingkasanDatabase.jsx": { default: kosong },
    "src/halaman/Database/komponen/ToolbarJelajahi.jsx": { default: kosong },
    "src/halaman/Database/komponen/panelTabelData.jsx": { default: kosong },
    "src/halaman/Database/komponen/dialogDatabase.jsx": { default: kosong },
  }, { "lucide-react": require("lucide-react") });
  const Database = muat("src/halaman/Database/Database.jsx").default;
  return {
    Database,
    panggilan,
    pasang: async () => {
      let view;
      await act(async () => {
        view = TestRenderer.create(React.createElement(Database, { aktif: true, onAnalisa: () => {}, onTutup() {} }));
        await flush();
      });
      return view;
    },
  };
}

test("daftar koleksi Database hanya berisi koleksi report analisa", async (t) => {
  t.after(browser());
  const scene = siapkan();
  const view = await scene.pasang();
  await act(async () => { await flush(); });

  const idLaporan = KOLEKSI_LAPORAN.map((item) => item.id);
  const idTambahan = KOLEKSI_TAMBAHAN.map((item) => item.id);
  assert.ok(scene.panggilan.koleksi.length > 0, "toolbar/kolom koleksi menerima daftar");
  for (const [, daftar] of scene.panggilan.koleksi) {
    assert.deepEqual(daftar.filter((id) => idTambahan.includes(id)), [],
      "riwayat main / varian tidak masuk daftar koleksi Database");
    for (const id of daftar) assert.ok(idLaporan.includes(id), `hanya koleksi report: ${id}`);
  }
  assert.ok(scene.panggilan.koleksi.some(([, daftar]) => daftar.length === idLaporan.length),
    "kedua koleksi report tetap tampil (tidak kebablasan disaring)");
  act(() => view.unmount());
});

test("statistik per koleksi Database dihitung tanpa koleksi penyimpanan tambahan", async (t) => {
  t.after(browser());
  const scene = siapkan();
  const view = await scene.pasang();
  await act(async () => { await flush(); });
  const idTambahan = KOLEKSI_TAMBAHAN.map((item) => item.id);
  assert.ok(scene.panggilan.ringkas.length > 0, "Database memuat ringkasan per koleksi report");
  assert.deepEqual(scene.panggilan.ringkas.filter((id) => idTambahan.includes(id)), [],
    "ringkasan tidak dihitung untuk koleksi penyimpanan tambahan");
  assert.deepEqual(scene.panggilan.ringkas, KOLEKSI_LAPORAN.map((item) => item.id));
  // Halaman tabel partai pun tidak pernah diminta untuk koleksi penyimpanan.
  assert.deepEqual(scene.panggilan.daftar.filter((id) => id !== null && idTambahan.includes(id)), []);
  act(() => view.unmount());
});
