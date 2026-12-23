import assert from "node:assert/strict";
import test from "node:test";
import {
  aktifkanTab, bacaSesiTab, hapusPilihanAkun, hapusTabLain, KUNCI_SESI_TAB, perbaruiTab,
  simpanSesiTab, tabBaru, tambahTab,
} from "../src/halaman/Analisa/tabKerja.js";
import { tangkapGalatDiuji } from "./bantuGalat.mjs";

function storageMemori() {
  const data = new Map();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  };
}

test("each tab remembers its board destination across features and session recovery", () => {
  const storage = storageMemori();
  let sesi = { daftar: [tabBaru("tab:1")], aktifId: "tab:1" };
  assert.equal(sesi.daftar[0].tampilanPapan, "papan");
  sesi = perbaruiTab(sesi, "tab:1", { tampilan: "bermain", laporanId: "laporan:1" });
  sesi = perbaruiTab(sesi, "tab:1", { tampilan: "pengaturan" });
  assert.equal(sesi.daftar[0].tampilanPapan, "bermain");
  sesi = tambahTab(sesi, tabBaru("tab:2"));
  sesi = perbaruiTab(sesi, "tab:2", { tampilan: "database" });
  assert.equal(sesi.daftar[1].tampilanPapan, "papan");
  simpanSesiTab(storage, sesi);
  assert.deepEqual(bacaSesiTab(storage), sesi);
  sesi = perbaruiTab(sesi, "tab:1", { tampilan: "papan" });
  sesi = perbaruiTab(sesi, "tab:1", { tampilan: "pengaturan" });
  assert.equal(sesi.daftar[0].tampilanPapan, "papan", "a deliberate home screen must not resurrect its old report");

  // Sessions created by the older version have no board destination. A
  // feature with a saved report can still recover it; an explicit home stays home.
  storage.setItem(KUNCI_SESI_TAB, JSON.stringify({ versi: 1, aktifId: "tab:legacy", daftar: [
    { id: "tab:legacy", tampilan: "pengaturan", laporanId: "laporan:lama" },
    { id: "tab:home", tampilan: "papan", laporanId: "laporan:lain" },
    { id: "tab:empty", tampilan: "engine", tampilanPapan: "invalid" },
  ] }));
  assert.deepEqual(bacaSesiTab(storage).daftar.map((tab) => tab.tampilanPapan), ["bermain", "papan", "papan"]);
});

test("lokasi Variants opsional, terisolasi per tab, dan bertahan melalui layar samping serta reload", () => {
  const storage = storageMemori();
  let sesi = { daftar: [tabBaru("tab:a"), tabBaru("tab:b")], aktifId: "tab:a" };
  assert.equal(Object.hasOwn(sesi.daftar[0], "lokasiVarian"), false);
  sesi = perbaruiTab(sesi, "tab:a", { tampilan: "variants", lokasiVarian: "/variants/gardner/play?vs=human&tc=none&resume=1" });
  sesi = perbaruiTab(sesi, "tab:b", { tampilan: "variants", lokasiVarian: "/review/id-b" });
  sesi = perbaruiTab(sesi, "tab:a", { tampilan: "pengaturan" });
  assert.equal(sesi.daftar[0].tampilan, "variants");
  assert.equal(sesi.daftar[0].layarSamping, "pengaturan");
  assert.equal(sesi.daftar[0].lokasiVarian, "/variants/gardner/play?vs=human&tc=none&resume=1");
  assert.equal(sesi.daftar[1].lokasiVarian, "/review/id-b");
  assert.equal(simpanSesiTab(storage, sesi), true);
  assert.deepEqual(bacaSesiTab(storage), sesi);
  assert.equal(perbaruiTab(sesi, "tab:a", { lokasiVarian: "/variants/gardner/play?vs=human&tc=none&resume=1" }), sesi);
  assert.equal(perbaruiTab(sesi, "tab:a", { lokasiVarian: "/database" }), sesi);
  sesi = perbaruiTab(sesi, "tab:a", { lokasiVarian: null });
  assert.equal(Object.hasOwn(sesi.daftar[0], "lokasiVarian"), false);
  assert.equal(sesi.daftar[1].lokasiVarian, "/review/id-b");
  storage.setItem(KUNCI_SESI_TAB, JSON.stringify({ versi: 1, aktifId: "tab:a", daftar: [{ id: "tab:a", tampilan: "variants", lokasiVarian: "/other" }] }));
  assert.equal(Object.hasOwn(bacaSesiTab(storage).daftar[0], "lokasiVarian"), false);
});

test("session keeps separate feature, report and draft pointers through tab operations", () => {
  const first = tabBaru("tab:1");
  const second = tabBaru("tab:2");
  let sesi = { daftar: [first], aktifId: first.id };
  sesi = perbaruiTab(sesi, first.id, { tampilan: "bermain", laporanId: "laporan:1", akun: { platform: "chessCom", username: "Alice" } });
  sesi = tambahTab(sesi, second);
  sesi = perbaruiTab(sesi, second.id, { tampilan: "impor", drafId: "draf:2", akun: { platform: "lichessOrg", username: "Bob" } });
  sesi = aktifkanTab(sesi, first.id);
  assert.deepEqual(sesi.daftar, [
    { id: "tab:1", tampilan: "bermain", tampilanPapan: "bermain", layarSamping: null, laporanId: "laporan:1", drafId: null, modeTekaTeki: "review", akun: { platform: "chessCom", username: "Alice" } },
    { id: "tab:2", tampilan: "impor", tampilanPapan: "impor", layarSamping: null, laporanId: null, drafId: "draf:2", modeTekaTeki: "review", akun: { platform: "lichessOrg", username: "Bob" } },
  ]);
  assert.equal(sesi.aktifId, first.id);

  const storage = storageMemori();
  assert.equal(simpanSesiTab(storage, sesi), true);
  assert.deepEqual(bacaSesiTab(storage), sesi);
  assert.equal(storage.getItem(KUNCI_SESI_TAB).includes("snapshot"), false);
  assert.equal(storage.getItem(KUNCI_SESI_TAB).includes("pgn"), false);
  assert.equal(hapusTabLain(sesi, first.id), sesi); // active tab cannot be removed as an inactive tab
  sesi = hapusTabLain(sesi, second.id);
  assert.deepEqual(sesi.daftar.map((tab) => tab.id), [first.id]);
  sesi = tambahTab(sesi, tabBaru("tab:3"), first.id);
  assert.deepEqual(sesi.daftar.map((tab) => tab.id), ["tab:3"]);
  assert.equal(sesi.aktifId, "tab:3");
});

test("damaged or blocked session storage does not break a fresh workspace", (t) => {
  const galat = tangkapGalatDiuji(t, [
    "Gagal membaca sesi tab Analisa:",
    "Gagal menyimpan sesi tab Analisa:",
  ]);
  const storage = storageMemori();
  storage.setItem(KUNCI_SESI_TAB, "not JSON");
  assert.equal(bacaSesiTab(storage), null);
  storage.setItem(KUNCI_SESI_TAB, JSON.stringify({ versi: 2, daftar: [], aktifId: "tab:1" }));
  assert.equal(bacaSesiTab(storage), null);
  storage.setItem(KUNCI_SESI_TAB, JSON.stringify({
    versi: 1,
    aktifId: "tab:1",
    daftar: [
      { id: "tab:1", tampilan: "database", laporanId: 8, drafId: "draf:1", pgn: "private" },
      { id: "tab:1", tampilan: "akun" },
      { id: "tab:2", tampilan: "unknown" },
    ],
  }));
  assert.deepEqual(bacaSesiTab(storage), {
    aktifId: "tab:1",
    daftar: [
      // Sesi yang menyimpan layar nav samping dipulihkan sebagai tab Papan.
      { id: "tab:1", tampilan: "papan", tampilanPapan: "papan", layarSamping: "database", laporanId: null, drafId: "draf:1", modeTekaTeki: "review", akun: { platform: "chessCom", username: "" } },
      // Layar tak dikenal tidak membuang tab; tab itu kembali ke Papan.
      { id: "tab:2", tampilan: "papan", tampilanPapan: "papan", layarSamping: null, laporanId: null, drafId: null, modeTekaTeki: "review", akun: { platform: "chessCom", username: "" } },
    ],
  });
  const terblokir = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); } };
  assert.equal(bacaSesiTab(terblokir), null);
  assert.equal(simpanSesiTab(terblokir, { daftar: [tabBaru("tab:1")], aktifId: "tab:1" }), false);
  assert.equal(simpanSesiTab(null, { daftar: [tabBaru("tab:1")], aktifId: "tab:1" }), false);
  assert.equal(galat.length, 3);
  assert.deepEqual(galat.map(([pesan]) => pesan), [
    "Gagal membaca sesi tab Analisa:",
    "Gagal membaca sesi tab Analisa:",
    "Gagal menyimpan sesi tab Analisa:",
  ]);
});

test("sidebar screens never overwrite what a tab is working on", () => {
  let sesi = { daftar: [tabBaru("tab:1"), tabBaru("tab:2")], aktifId: "tab:1" };
  sesi = perbaruiTab(sesi, "tab:1", { tampilan: "teka-teki", modeTekaTeki: "rating" });
  sesi = perbaruiTab(sesi, "tab:2", { tampilan: "wawasan" });
  // Akun, Database, Engine, dan Pengaturan tampil di luar sistem tab.
  for (const layar of ["akun", "database", "engine", "pengaturan"]) {
    const berikut = perbaruiTab(sesi, "tab:1", { tampilan: layar });
    assert.equal(berikut.daftar[0].tampilan, "teka-teki", `${layar} tidak mengubah fitur tab`);
    assert.equal(berikut.daftar[0].tampilanPapan, "teka-teki");
    assert.equal(berikut.daftar[0].modeTekaTeki, "rating");
    assert.equal(berikut.daftar[0].layarSamping, layar, "layar samping hanya dicatat sebagai layar terlihat");
    assert.equal(berikut.daftar[1].tampilan, "wawasan", "tab lain tidak ikut berubah");
  }
  // Kembali ke area Papan menutup catatan layar samping.
  assert.equal(perbaruiTab(sesi, "tab:1", { tampilan: "teka-teki" }).daftar[0].layarSamping, null);
  // Fitur Papan tetap boleh berganti dan menjadi tujuan Papan baru.
  sesi = perbaruiTab(sesi, "tab:1", { tampilan: "impor" });
  assert.equal(sesi.daftar[0].tampilanPapan, "impor");

  // Sesi lama yang menyimpan layar nav samping kembali ke tujuan Papan tab,
  // bukan menjadi tab berjudul pengaturan dan bukan tab kosong.
  const storage = storageMemori();
  storage.setItem(KUNCI_SESI_TAB, JSON.stringify({ versi: 1, aktifId: "tab:laporan", daftar: [
    { id: "tab:laporan", tampilan: "pengaturan", tampilanPapan: "bermain", laporanId: "laporan:1" },
    { id: "tab:soal", tampilan: "database", tampilanPapan: "teka-teki", modeTekaTeki: "rating" },
    { id: "tab:tanpa-tujuan", tampilan: "akun" },
  ] }));
  const pulih = bacaSesiTab(storage);
  assert.deepEqual(pulih.daftar.map((tab) => tab.tampilan), ["bermain", "teka-teki", "papan"]);
  assert.deepEqual(pulih.daftar.map((tab) => tab.tampilanPapan), ["bermain", "teka-teki", "papan"]);
  assert.deepEqual(pulih.daftar.map((tab) => tab.layarSamping), ["pengaturan", "database", "akun"]);
  assert.equal(pulih.daftar[0].laporanId, "laporan:1");
  assert.equal(pulih.daftar[1].modeTekaTeki, "rating");
});

test("an unknown saved screen keeps its tab and returns it to Papan instead of dropping it", () => {
  const storage = storageMemori();
  // Skenario TAB-16: sesi lama menyimpan layar yang tidak dikenal aplikasi ini.
  // Satu entri rusak tidak boleh mengurangi jumlah tab pengguna.
  storage.setItem(KUNCI_SESI_TAB, JSON.stringify({ versi: 1, aktifId: "tab:aneh", daftar: [
    { id: "tab:aneh", tampilan: "layar-masa-depan", laporanId: "laporan:1", drafId: "draf:1" },
    { id: "tab:normal", tampilan: "impor", drafId: "draf:2" },
    { id: "tab:aneh-2", tampilan: 42 },
  ] }));
  const pulih = bacaSesiTab(storage);
  assert.deepEqual(pulih.daftar.map((tab) => tab.id), ["tab:aneh", "tab:normal", "tab:aneh-2"]);
  assert.deepEqual(pulih.daftar.map((tab) => tab.tampilan), ["papan", "impor", "papan"]);
  assert.equal(pulih.aktifId, "tab:aneh");
  // Kembali ke Papan, bukan ke laporan: layar fitur yang hilang tidak boleh
  // memaksa tab membuka sesuatu yang tidak diminta.
  assert.equal(pulih.daftar[0].tampilanPapan, "papan");
  // Penunjuk yang masih sah tidak ikut dibuang, jadi draf/laporan tidak hilang.
  assert.equal(pulih.daftar[0].laporanId, "laporan:1");
  assert.equal(pulih.daftar[0].drafId, "draf:1");
  assert.equal(pulih.daftar[1].drafId, "draf:2");
  assert.equal(pulih.daftar[2].laporanId, null);
});

test("Teka-Teki mode belongs to the tab, so two tabs can open different modes and keep them across reload", () => {
  const storage = storageMemori();
  let sesi = { daftar: [tabBaru("tab:1"), tabBaru("tab:2")], aktifId: "tab:1" };
  assert.equal(sesi.daftar[0].modeTekaTeki, "review", "a new tab starts in the default mode");
  sesi = perbaruiTab(sesi, "tab:1", { tampilan: "teka-teki", modeTekaTeki: "rating" });
  sesi = perbaruiTab(sesi, "tab:2", { tampilan: "teka-teki", modeTekaTeki: "kilat" });
  assert.deepEqual(sesi.daftar.map((tab) => tab.modeTekaTeki), ["rating", "kilat"]);
  assert.deepEqual(sesi.daftar.map((tab) => tab.tampilan), ["teka-teki", "teka-teki"]);
  simpanSesiTab(storage, sesi);
  assert.deepEqual(bacaSesiTab(storage).daftar.map((tab) => tab.modeTekaTeki), ["rating", "kilat"]);

  // Mode asing tidak menghapus tab dan tidak mengubah layarnya.
  sesi = perbaruiTab(sesi, "tab:1", { modeTekaTeki: "tidak-ada" });
  assert.equal(sesi.daftar[0].modeTekaTeki, "review");
  assert.equal(sesi.daftar[0].tampilan, "teka-teki");
  assert.equal(sesi.daftar[1].modeTekaTeki, "kilat", "other tabs keep their own mode");
  // Menulis mode yang sama tidak membuat sesi baru.
  assert.equal(perbaruiTab(sesi, "tab:1", { modeTekaTeki: "review" }), sesi);

  // Sesi lama tanpa mode kembali ke mode bawaan, dan mode sah tetap dibaca.
  storage.setItem(KUNCI_SESI_TAB, JSON.stringify({ versi: 1, aktifId: "tab:lama", daftar: [
    { id: "tab:lama", tampilan: "teka-teki", modeTekaTeki: "kilat" },
    { id: "tab:tanpa-mode", tampilan: "teka-teki" },
    { id: "tab:mode-asing", tampilan: "teka-teki", modeTekaTeki: "mosi" },
  ] }));
  const pulih = bacaSesiTab(storage);
  assert.deepEqual(pulih.daftar.map((tab) => tab.modeTekaTeki), ["kilat", "review", "review"]);
  assert.deepEqual(pulih.daftar.map((tab) => tab.id), ["tab:lama", "tab:tanpa-mode", "tab:mode-asing"]);
});

test("account selection is per tab and deleting a shared account clears only matching selections", () => {
  let sesi = { daftar: [tabBaru("tab:1"), tabBaru("tab:2"), tabBaru("tab:3")], aktifId: "tab:1" };
  sesi = perbaruiTab(sesi, "tab:1", { akun: { platform: "chessCom", username: " Alice " } });
  sesi = perbaruiTab(sesi, "tab:2", { akun: { platform: "chessCom", username: "Bob" } });
  sesi = perbaruiTab(sesi, "tab:3", { akun: { platform: "lichessOrg", username: "alice" } });
  assert.equal(perbaruiTab(sesi, "tab:1", { akun: { platform: "chessCom", username: "Alice" } }), sesi);
  const berikut = hapusPilihanAkun(sesi, "chessCom", "ALICE", { platform: "chessCom", username: "Bob" });
  assert.deepEqual(berikut.daftar.map((tab) => tab.akun), [
    { platform: "chessCom", username: "Bob" },
    { platform: "chessCom", username: "Bob" },
    { platform: "lichessOrg", username: "alice" },
  ]);
  assert.equal(hapusPilihanAkun(berikut, "chessCom", "not-present"), berikut);
  const kosong = hapusPilihanAkun(berikut, "lichessOrg", "alice");
  assert.deepEqual(kosong.daftar[2].akun, { platform: "chessCom", username: "" });

  const storage = storageMemori();
  simpanSesiTab(storage, kosong);
  assert.deepEqual(bacaSesiTab(storage), kosong);
  storage.setItem(KUNCI_SESI_TAB, JSON.stringify({ versi: 1, aktifId: "tab:1", daftar: [
    { id: "tab:1", tampilan: "akun", akun: { platform: "invalid", username: "x".repeat(201) } },
  ] }));
  assert.deepEqual(bacaSesiTab(storage).daftar[0].akun, { platform: "chessCom", username: "" });
});
