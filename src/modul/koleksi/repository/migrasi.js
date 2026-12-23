/**
 * Substrat penyimpanan basis data Analisa (IndexedDB + cadangan localStorage).
 *
 * Bagian ini hanya memuat hal-hal yang berubah BERSAMA ketika bentuk
 * penyimpanan berubah: nama basis, versi skema, nama object store, daftar
 * indeks saat `onupgradeneeded`, koneksi singleton, serta jalur cadangan
 * memori + localStorage ketika IndexedDB tidak bisa dibuka.
 *
 * Sengaja tidak memuat satu pun query/CRUD partai — semuanya ada di
 * `./partai.js`. Modul ini adalah daun: ia tidak mengimpor modul database
 * lain, sehingga tidak ada siklus impor.
 *
 * Pemecahan dari `basisData.js` (Fase 1, murni pemisahan berkas): tidak ada
 * perubahan perilaku, nama store, versi basis, maupun bentuk data.
 */

import { bacaGenerasiAkun, bacaHapusTertunda, denganKunciAkun, kunciLintasTabTersedia, langgananPenghapusanAkun, penandaMilikAkun } from "../koordinasi.js";
import { bacaPenandaPemulihan, mulaiPenandaPemulihan, hapusPenandaPemulihan } from "../penandaPemulihan.js";
import { naikkanRevisi } from "./revisiBasis.js";
import { perbaikiTanggalImpor } from "../tanggal.js";

const NAMA_DB = "maestro_chess_database_v1";
/*
 * Versi 2 menambah indeks gabungan berakhiran `timestamp`
 * (`platformWaktu`, `usernameWaktu`, `kombinasiWaktu`). Tanpa indeks itu,
 * mengambil "halaman ke-N" berarti membaca SELURUH isi store lebih dulu —
 * ribuan partai berikut teks PGN-nya — lalu membuang 99% hasilnya. Dengan
 * indeks ini kursor bisa langsung melompat ke offset halaman dan hanya
 * membaca sebanyak baris yang ditampilkan.
 */
// Version 3 repairs dates of older PGN imports without changing their IDs.
// Version 4 adds the opt-in Variants migration journal; it never opens the legacy DB.
const VERSI_DB = 4;
const STORE_PARTAI = "partai";
const STORE_KOLEKSI = "koleksi";
const STORE_MIGRASI_VARIAN = "migrasiVarian";
const KOLEKSI_VARIAN = "variants:local";
const AWALAN_STORAGE = "maestro-analisa-db-";

/* --- Penyimpanan Fallback (Memori + localStorage) --- */
const memoriPartai = new Map();
const memoriKoleksi = new Map();
const memoriMigrasiVarian = new Map();
let masalahIndexedDB = false;
let pemulihanTertunda = false;
const pendengarPemulihan = new Set();
function setPemulihanTertunda(nilai) {
  if (pemulihanTertunda === nilai) return;
  pemulihanTertunda = nilai;
  for (const cb of pendengarPemulihan) { try { cb(); } catch { /* pendengar tidak mengubah hasil */ } }
}
export function statusPemulihan() {
  try {
    if (typeof window === "undefined" && typeof localStorage === "undefined") return pemulihanTertunda ? "tertunda" : "siap";
    return pemulihanTertunda || bacaPenandaPemulihan() !== "bersih" ? "tertunda" : "siap";
  } catch { return "tertunda"; }
}
export function langgananPemulihan(cb) {
  pendengarPemulihan.add(cb);
  const storage = () => cb();
  if (typeof window !== "undefined") window.addEventListener?.("storage", storage);
  return () => { pendengarPemulihan.delete(cb); if (typeof window !== "undefined") window.removeEventListener?.("storage", storage); };
}

function punyaIndexedDB() {
  try {
    return typeof window !== "undefined" && Boolean(window.indexedDB);
  } catch {
    masalahIndexedDB = true;
    return false;
  }
}

// Satu snapshot atomik mencegah koleksi dan partai berbeda versi ketika
// kuota habis di tengah penulisan. Kunci lama tetap dibaca untuk migrasi.
const KUNCI_SNAPSHOT = AWALAN_STORAGE + "snapshot-v2";
const KUNCI_KOLEKSI_LAMA = AWALAN_STORAGE + "koleksi";
const KUNCI_PARTAI_LAMA = AWALAN_STORAGE + "partai";
// Baseline menyimpan referensi yang sudah ada di snapshot. Perubahan lokal
// yang belum berhasil ditulis tetap dapat digabungkan saat tab lain menulis.
let dasarPartai = new Map();
let dasarKoleksi = new Map();
let dasarMigrasiVarian = new Map();
const generasiMemori = new Map();

function validasiFallback(koleksi, partai, jurnal) {
  const berId = (item) => item && typeof item === "object" && !Array.isArray(item) && typeof item.id === "string" && item.id.trim();
  if (!Array.isArray(koleksi) || !Array.isArray(partai) ||
    !koleksi.every(berId) || !partai.every((p) => berId(p) && typeof p.koleksiId === "string" && p.koleksiId.trim()) ||
    (jurnal !== undefined && (!Array.isArray(jurnal) || !jurnal.every(berId)))) {
    throw new Error("Cadangan tidak valid");
  }
}

function bacaFallback(storage) {
  const mentah = storage.getItem(KUNCI_SNAPSHOT);
  const koleksiLama = storage.getItem(KUNCI_KOLEKSI_LAMA);
  const partaiLama = storage.getItem(KUNCI_PARTAI_LAMA);
  if (mentah !== null) {
    const snapshot = JSON.parse(mentah);
    validasiFallback(snapshot?.koleksi, snapshot?.partai, snapshot?.migrasiVarian);
    return { ...snapshot, ada: true, warisan: koleksiLama !== null || partaiLama !== null };
  }
  const koleksi = koleksiLama === null ? [] : JSON.parse(koleksiLama);
  const partai = partaiLama === null ? [] : JSON.parse(partaiLama);
  validasiFallback(koleksi, partai);
  return { koleksi, partai, ada: koleksiLama !== null || partaiLama !== null, warisan: koleksiLama !== null || partaiLama !== null };
}

function keadaanKoleksi(id) {
  if (id === KOLEKSI_VARIAN) return { tersedia: true, status: "aktif", versi: "0" };
  const i = String(id || "").indexOf(":");
  return i < 0 ? { tersedia: false } : bacaGenerasiAkun(id.slice(0, i), id.slice(i + 1));
}

function idLamaVarianFallback(row) {
  if (typeof row?.legacyId === "string" && row.legacyId.trim()) return row.legacyId;
  const awalan = "variant:open-chess:";
  if (!row?.fingerprint || typeof row?.id !== "string" || !row.id.startsWith(awalan)) return "";
  try { return decodeURIComponent(row.id.slice(awalan.length)); } catch { return ""; }
}

function jurnalTerhapusFallback(jurnal) {
  return Boolean(jurnal?.deleted || jurnal?.status === "terhapus");
}

function pemilikVarianFallback(row, id, jurnal) {
  if (!row?.variant || !id) return false;
  if (typeof row.legacyId === "string" && row.legacyId.trim()) return row.legacyId === id;
  return Boolean(row.fingerprint && jurnal?.legacyId === id && jurnal.targetId === row.id && jurnal.fingerprint === row.fingerprint);
}

function tombstoneVarianFallback(row, lama) {
  const id = idLamaVarianFallback(row);
  if (!row?.variant || !id || !pemilikVarianFallback(row, id, lama)) return null;
  return { ...(lama && typeof lama === "object" && !Array.isArray(lama) ? lama : {}), id, legacyId: id, targetId: row.id, ...(row.fingerprint ? { fingerprint: row.fingerprint } : {}), status: "terhapus", deleted: true, updatedAt: Date.now() };
}

/** Mutasi jurnal fallback; pemanggil menyertakannya dalam rollback snapshot. */
function tandaiTombstoneVarianFallback(row) {
  const lama = memoriMigrasiVarian.get(idLamaVarianFallback(row));
  const nilai = tombstoneVarianFallback(row, lama);
  if (!nilai) return () => {};
  memoriMigrasiVarian.set(nilai.id, nilai);
  return () => { if (lama) memoriMigrasiVarian.set(nilai.id, lama); else memoriMigrasiVarian.delete(nilai.id); };
}

/**
 * Gabungkan snapshot terkini dengan perubahan lokal yang belum tersimpan.
 * Hanya perbedaan terhadap baseline yang diterapkan kembali, sehingga partai
 * yang sudah dihapus tab lain tidak bangkit dari salinan memori lama.
 */
function sinkronkanFallback() {
  try {
    if (typeof localStorage === "undefined") return false;
    const data = bacaFallback(localStorage);
    const diskPartai = new Map(data.partai.filter((p) => p?.id).map((p) => [p.id, perbaikiTanggalImpor(p)]));
    const diskKoleksi = new Map(data.koleksi.filter((k) => k?.id).map((k) => [k.id, k]));
    const diskJurnal = new Map((data.migrasiVarian ?? []).map((j) => [j.id, j]));
    const ids = new Set([
      ...generasiMemori.keys(), ...memoriKoleksi.keys(), ...diskKoleksi.keys(),
      ...[...memoriPartai.values(), ...diskPartai.values()].map((p) => p?.koleksiId).filter(Boolean),
    ]);
    const sahLokal = new Map();
    for (const id of ids) {
      const sekarang = keadaanKoleksi(id);
      const lama = generasiMemori.get(id);
      sahLokal.set(id, !sekarang.tersedia || (sekarang.status === "aktif" &&
        (lama === undefined || lama === sekarang.versi || (lama === null && sekarang.versi === "0"))));
      generasiMemori.set(id, sekarang.tersedia ? sekarang.versi : null);
    }

    function gabung(memori, dasar, disk, idKoleksi) {
      const lokal = new Map(memori);
      memori.clear();
      for (const [id, nilai] of disk) memori.set(id, nilai);
      for (const [id, nilai] of lokal) {
        const koleksiId = idKoleksi(nilai);
        if (sahLokal.get(koleksiId) === false) continue;
        if (!dasar.has(id) || dasar.get(id) !== nilai) memori.set(id, nilai);
      }
      for (const [id, nilai] of dasar) {
        if (!lokal.has(id) && sahLokal.get(idKoleksi(nilai)) !== false) memori.delete(id);
      }
    }
    gabung(memoriPartai, dasarPartai, diskPartai, (p) => p?.koleksiId);
    gabung(memoriKoleksi, dasarKoleksi, diskKoleksi, (k) => k?.id);
    for (const [id, lama] of dasarMigrasiVarian) {
      if (!diskJurnal.has(id) && memoriMigrasiVarian.get(id) === lama) memoriMigrasiVarian.delete(id);
    }
    for (const [id, nilai] of diskJurnal) {
      const lokal = memoriMigrasiVarian.get(id);
      if (jurnalTerhapusFallback(lokal) && !jurnalTerhapusFallback(nilai)) continue;
      if (jurnalTerhapusFallback(nilai) || !lokal || lokal === dasarMigrasiVarian.get(id) || (Number(nilai.updatedAt) || 0) > (Number(lokal.updatedAt) || 0)) memoriMigrasiVarian.set(id, nilai);
    }
    dasarPartai = diskPartai;
    dasarKoleksi = diskKoleksi;
    dasarMigrasiVarian = diskJurnal;
    return true;
  } catch {
    // Jangan menimpa cadangan yang gagal dibaca dengan data kosong.
    return false;
  }
}
sinkronkanFallback();
// Setelah penghapusan selesai, buang salinan fallback di memori tab lain
// juga, termasuk perubahan sementara yang belum sempat disimpan.
langgananPenghapusanAkun((status, penanda, versi) => {
  if (status !== "terhapus") return;
  // Event membawa penanda akun sehingga salinan sementara bisa dibersihkan
  // meski getter storage ditolak. Pakai ID koleksi juga untuk rekaman lama
  // yang tidak memiliki platform atau username terpisah.
  const keputusan = new Map();
  const perluDihapus = (id) => {
    if (keputusan.has(id)) return keputusan.get(id);
    const i = String(id || "").indexOf(":");
    let hapus = false;
    if (i >= 0 && penandaMilikAkun(id.slice(0, i), id.slice(i + 1), penanda)) {
      const sekarang = keadaanKoleksi(id);
      // Event dapat tiba setelah reaktivasi dan penulisan baru pada tab ini.
      hapus = !(sekarang.tersedia && sekarang.status === "aktif" && sekarang.versi !== versi && generasiMemori.get(id) === sekarang.versi);
    }
    keputusan.set(id, hapus);
    return hapus;
  };
  for (const [id, item] of memoriPartai) if (perluDihapus(item.koleksiId)) memoriPartai.delete(id);
  for (const [id] of memoriKoleksi) if (perluDihapus(id)) memoriKoleksi.delete(id);
  for (const [id, item] of dasarPartai) if (perluDihapus(item.koleksiId)) dasarPartai.delete(id);
  for (const [id] of dasarKoleksi) if (perluDihapus(id)) dasarKoleksi.delete(id);
  void denganKunciAkun(sinkronkanFallback).catch(() => {});
});

/** Simpan seluruh cadangan atau tidak sama sekali; tidak ada pemotongan 100 partai.
 * Pemanggil memegang lock yang sama dengan penghapusan dan pemulihan. */
function simpanFallbackKeStorage({ ubahAtomik } = {}) {
  if (statusPemulihan() !== "siap") return false;
  let batalkan = null;
  // Tandai juga data yang hanya berada di memori saat storage tidak dapat
  // dibaca, supaya tidak dipulihkan setelah generasi akun berubah.
  for (const id of new Set([...memoriKoleksi.keys(), ...[...memoriPartai.values()].map((p) => p?.koleksiId).filter(Boolean)])) {
    if (!generasiMemori.has(id)) {
      const keadaan = keadaanKoleksi(id);
      generasiMemori.set(id, keadaan.tersedia ? keadaan.versi : null);
    }
  }
  try {
    // Tanpa Web Locks dua tab dapat saling menimpa snapshot. Dalam peramban
    // seperti itu simpan hanya di memori dan laporkan sebagai sementara.
    if (typeof window !== "undefined" && typeof document !== "undefined" && !kunciLintasTabTersedia()) return false;
    if (!sinkronkanFallback() || typeof localStorage === "undefined") return false;
    // Mutasi atomik disiapkan setelah sinkronisasi, sehingga rollback
    // mengembalikan referensi baseline yang benar dan tidak menandai data
    // lama sebagai perubahan lokal baru.
    if (ubahAtomik) {
      batalkan = ubahAtomik();
      if (!batalkan) return true;
    }
    const storage = localStorage;
    storage.setItem(KUNCI_SNAPSHOT, JSON.stringify({
      koleksi: Array.from(memoriKoleksi.values()),
      partai: Array.from(memoriPartai.values()),
      ...(memoriMigrasiVarian.size ? { migrasiVarian: Array.from(memoriMigrasiVarian.values()) } : {}),
    }));
    batalkan = null; // Snapshot sudah tersimpan; jangan rollback sesudahnya.
    dasarPartai = new Map(memoriPartai);
    dasarKoleksi = new Map(memoriKoleksi);
    dasarMigrasiVarian = new Map(memoriMigrasiVarian);
    // Snapshot sudah lengkap sebelum kunci lama dihapus. Jika penghapusan
    // gagal, snapshot tetap valid; penghapusan akun akan mencoba lagi.
    try {
      storage.removeItem(KUNCI_KOLEKSI_LAMA);
      storage.removeItem(KUNCI_PARTAI_LAMA);
    } catch { /* kunci lama tidak boleh dianggap sudah dihapus */ }
    return true;
  } catch {
    batalkan?.();
    return false;
  }
}

/** Hapus cadangan akun juga saat IndexedDB aktif; jangan klaim sukses jika gagal. */
function hapusFallbackKoleksi(koleksiId) {
  try {
    if (typeof localStorage !== "undefined") {
      const storage = localStorage;
      const data = bacaFallback(storage);
      const koleksi = data.koleksi.filter((k) => k?.id !== koleksiId);
      const partai = data.partai.filter((p) => p?.koleksiId !== koleksiId);
      const diskJurnal = new Map((data.migrasiVarian ?? []).map((j) => [j.id, j]));
      const jurnal = new Map(diskJurnal);
      for (const [id, row] of memoriMigrasiVarian) {
        if (!jurnalTerhapusFallback(jurnal.get(id)) || jurnalTerhapusFallback(row)) jurnal.set(id, row);
      }
      if (koleksiId === KOLEKSI_VARIAN) {
        for (const row of [...data.partai, ...memoriPartai.values()]) {
          if (row?.koleksiId !== KOLEKSI_VARIAN) continue;
          const nilai = tombstoneVarianFallback(row, jurnal.get(idLamaVarianFallback(row)));
          if (nilai) jurnal.set(nilai.id, nilai);
        }
      }
      if (data.warisan || koleksi.length !== data.koleksi.length || partai.length !== data.partai.length || jurnal.size !== diskJurnal.size || [...jurnal].some(([id, row]) => JSON.stringify(row) !== JSON.stringify(diskJurnal.get(id)))) {
        storage.setItem(KUNCI_SNAPSHOT, JSON.stringify({ koleksi, partai, ...(jurnal.size ? { migrasiVarian: [...jurnal.values()] } : {}) }));
        storage.removeItem(KUNCI_KOLEKSI_LAMA);
        storage.removeItem(KUNCI_PARTAI_LAMA);
      }
      memoriMigrasiVarian.clear();
      for (const [id, row] of jurnal) memoriMigrasiVarian.set(id, row);
    }
    memoriKoleksi.delete(koleksiId);
    for (const [id, partai] of memoriPartai) {
      if (partai.koleksiId === koleksiId) memoriPartai.delete(id);
    }
    return true;
  } catch {
    return false;
  }
}

/** Hapus snapshot juga saat pengguna mengosongkan seluruh basis data. */
function hapusSeluruhFallback() {
  try {
    const jurnal = new Map(memoriMigrasiVarian);
    if (typeof localStorage !== "undefined") {
      const data = bacaFallback(localStorage);
      for (const row of data.migrasiVarian ?? []) if (!jurnal.has(row.id) || (jurnalTerhapusFallback(row) && !jurnalTerhapusFallback(jurnal.get(row.id)))) jurnal.set(row.id, row);
      for (const row of data.partai) {
        const nilai = tombstoneVarianFallback(row, jurnal.get(idLamaVarianFallback(row)));
        if (nilai) jurnal.set(nilai.id, nilai);
      }
    }
    for (const row of memoriPartai.values()) {
      const nilai = tombstoneVarianFallback(row, jurnal.get(idLamaVarianFallback(row)));
      if (nilai) jurnal.set(nilai.id, nilai);
    }
    if (typeof localStorage !== "undefined") {
      const storage = localStorage;
      storage.removeItem(KUNCI_KOLEKSI_LAMA);
      storage.removeItem(KUNCI_PARTAI_LAMA);
      if (jurnal.size) storage.setItem(KUNCI_SNAPSHOT, JSON.stringify({ koleksi: [], partai: [], migrasiVarian: [...jurnal.values()] }));
      else storage.removeItem(KUNCI_SNAPSHOT);
    } else if (typeof window !== "undefined" && typeof document !== "undefined") {
      return false;
    }
    memoriPartai.clear();
    memoriKoleksi.clear();
    dasarPartai.clear();
    dasarKoleksi.clear();
    generasiMemori.clear();
    memoriMigrasiVarian.clear();
    for (const [id, row] of jurnal) memoriMigrasiVarian.set(id, row);
    dasarMigrasiVarian = new Map(memoriMigrasiVarian);
    return true;
  } catch {
    return false;
  }
}

/**
 * Saat IndexedDB pulih, gabungkan cadangan ke basis sebelum ia dipakai lagi.
 * Jangan menimpa baris IndexedDB yang lebih baru. Snapshot dihapus hanya
 * setelah transaksi selesai dan hanya bila tidak diubah tab lain selama itu.
 */
function pulihkanFallbackKeIndexedDB(db, { fallbackTerbaca, sebelumSinkron }) {
  const dapatDipulihkan = (id) => {
    const keadaan = keadaanKoleksi(id);
    return keadaan.tersedia && keadaan.status === "aktif";
  };
  const identitas = new Set([...memoriKoleksi.keys(), ...[...memoriPartai.values()].map((p) => p.koleksiId)]);
  if ([...identitas].some((id) => !keadaanKoleksi(id).tersedia)) return Promise.resolve(false);
  const tersedia = [...memoriPartai.values()].filter((p) => dapatDipulihkan(p.koleksiId));
  const partai = tersedia.filter((p) => !jurnalTerhapusFallback(memoriMigrasiVarian.get(idLamaVarianFallback(p))));
  const koleksi = new Map([...memoriKoleksi].filter(([id]) => dapatDipulihkan(id)));
  const adaDitahan = tersedia.length !== memoriPartai.size || koleksi.size !== memoriKoleksi.size;
  let storage;
  let sebelum;
  const kunci = [KUNCI_SNAPSHOT, KUNCI_KOLEKSI_LAMA, KUNCI_PARTAI_LAMA];
  try {
    if (!fallbackTerbaca || typeof localStorage === "undefined") return Promise.resolve(false);
    storage = localStorage;
    sebelum = kunci.map((k) => storage.getItem(k));
    if (!sebelumSinkron || !sebelum.every((nilai, i) => nilai === sebelumSinkron[i])) return Promise.resolve(false);
    if (!partai.length && !koleksi.size && !adaDitahan && !memoriMigrasiVarian.size && sebelum.every((x) => x === null)) {
      if (bacaPenandaPemulihan() === "bersih") return Promise.resolve(true);
      if (typeof window !== "undefined" && typeof document !== "undefined" && !kunciLintasTabTersedia()) return Promise.resolve(false);
      const bersih = hapusPenandaPemulihan();
      if (bersih) naikkanRevisi();
      return Promise.resolve(bersih);
    }
    if (typeof window !== "undefined" && typeof document !== "undefined" && !kunciLintasTabTersedia()) return Promise.resolve(false);
    // Marker harus bertahan sebelum transaksi pertama, termasuk saat ada akun tertahan.
    if (!mulaiPenandaPemulihan()) return Promise.resolve(false);
  } catch { return Promise.resolve(false); }
  if (!partai.length && !koleksi.size && adaDitahan) return Promise.resolve(false);
  for (const p of partai) {
    if (p.koleksiId && !koleksi.has(p.koleksiId)) {
      koleksi.set(p.koleksiId, { id: p.koleksiId, platform: p.platform, username: p.username, label: p.username || p.koleksiId });
    }
  }

  return new Promise((resolve) => {
    let tx;
    let selesai = false;
    const akhiri = (ok) => {
      if (selesai) return;
      selesai = true;
      resolve(ok);
    };
    const gagal = () => {
      if (!tx) { akhiri(false); return; }
      try { tx.abort(); } catch { akhiri(false); }
    };
    try {
      const stores = [STORE_PARTAI, STORE_KOLEKSI];
      if (memoriMigrasiVarian.size && db.objectStoreNames.contains(STORE_MIGRASI_VARIAN)) stores.push(STORE_MIGRASI_VARIAN);
      tx = db.transaction(stores, "readwrite");
      tx.onerror = () => { /* tunggu abort sebelum melepas lock */ };
      tx.onabort = () => akhiri(false);
      const sPartai = tx.objectStore(STORE_PARTAI);
      const sKoleksi = tx.objectStore(STORE_KOLEKSI);
      const sJurnal = stores.includes(STORE_MIGRASI_VARIAN) ? tx.objectStore(STORE_MIGRASI_VARIAN) : null;
      tx.oncomplete = () => {
        try {
          if (adaDitahan || !kunci.every((k, i) => storage.getItem(k) === sebelum[i])) { akhiri("tertundaSetelahKomit"); return; }
          storage.removeItem(KUNCI_KOLEKSI_LAMA);
          storage.removeItem(KUNCI_PARTAI_LAMA);
          storage.removeItem(KUNCI_SNAPSHOT);
          // Jangan hilangkan penanda bila penyimpanan tidak benar-benar bersih.
          if (!kunci.every((k) => storage.getItem(k) === null)) { akhiri("tertundaSetelahKomit"); return; }
          memoriPartai.clear(); memoriKoleksi.clear(); dasarPartai.clear(); dasarKoleksi.clear(); generasiMemori.clear(); memoriMigrasiVarian.clear(); dasarMigrasiVarian.clear();
          const bersih = hapusPenandaPemulihan();
          if (bersih) naikkanRevisi();
          akhiri(bersih ? true : "tertundaSetelahKomit");
        } catch { akhiri("tertundaSetelahKomit"); }
      };

      if (sJurnal) for (const [id, cadangan] of memoriMigrasiVarian) {
        const req = sJurnal.get(id);
        req.onsuccess = () => {
          const lama = req.result;
          if (jurnalTerhapusFallback(lama)) return;
          if (jurnalTerhapusFallback(cadangan) && cadangan.targetId) {
            const target = sPartai.get(cadangan.targetId);
            target.onsuccess = () => {
              const row = target.result;
              if ((!cadangan.legacyId || cadangan.legacyId === id) && pemilikVarianFallback(row, id, cadangan)) sPartai.delete(cadangan.targetId);
            };
            target.onerror = gagal;
          }
          sJurnal.put({ ...lama, ...cadangan });
        };
        req.onerror = gagal;
      }

      function perbaruiKoleksi() {
        for (const [id, cadangan] of koleksi) {
          const reqCount = sPartai.index("koleksiWaktu").count(IDBKeyRange.bound([id, -Infinity], [id, Infinity]));
          reqCount.onsuccess = () => {
            try {
              const reqKol = sKoleksi.get(id);
              reqKol.onsuccess = () => {
                try {
                  const lama = reqKol.result;
                  const cadanganLebihBaru = (Number(cadangan.terakhirDisinkronkan) || 0) > (Number(lama?.terakhirDisinkronkan) || 0);
                  const data = cadanganLebihBaru ? { ...lama, ...cadangan } : { ...cadangan, ...lama };
                  sKoleksi.put({ ...data, id, jumlahPartai: reqCount.result });
                } catch { gagal(); }
              };
            } catch { gagal(); }
          };
        }
      }

      let tersisa = partai.length;
      if (!tersisa) perbaruiKoleksi();
      for (const p of partai) {
        const req = sPartai.get(p.id);
        req.onsuccess = () => {
          try {
            const lama = req.result;
            if (!lama || (Number(p.disimpanPada) || 0) > (Number(lama.disimpanPada) || 0)) {
              // Rekaman cadangan lama tanpa timestamp tidak akan masuk indeks
              // gabungan, jadi beri nilai numerik sebelum dipulihkan.
              const timestamp = Number(p.timestamp);
              sPartai.put({ ...p, timestamp: Number.isFinite(timestamp) ? timestamp : 0 });
            }
            if (--tersisa === 0) perbaruiKoleksi();
          } catch { gagal(); }
        };
      }
    } catch { gagal(); }
  });
}

/* Satu koneksi dipakai ulang dan operasi menunggu pemulihan fallback. */
let koneksiDB = null;
let janjiKoneksi = null;

function indexedDBGagalDibuka() {
  return masalahIndexedDB;
}

function bukaKoneksi() {
  if (koneksiDB) return Promise.resolve(koneksiDB);
  if (janjiKoneksi) return janjiKoneksi;
  const membuka = new Promise((resolve) => {
    let selesai = false;
    const timer = setTimeout(() => { masalahIndexedDB = true; akhiri(null); }, 8000);
    const akhiri = (hasil) => {
      if (selesai) {
        try { hasil?.close(); } catch { /* koneksi terlambat */ }
        return;
      }
      selesai = true;
      clearTimeout(timer);
      resolve(hasil);
    };
    try {
      const req = window.indexedDB.open(NAMA_DB, VERSI_DB);
      req.onerror = () => { masalahIndexedDB = true; akhiri(null); };
      req.onblocked = () => { masalahIndexedDB = true; akhiri(null); };
      req.onupgradeneeded = (e) => {
        if (selesai) { try { e.target.transaction.abort(); } catch { /* sudah selesai */ } return; }
        const db = e.target.result;
        let sPartai;
        if (!db.objectStoreNames.contains(STORE_PARTAI)) {
          sPartai = db.createObjectStore(STORE_PARTAI, { keyPath: "id" });
        } else {
          sPartai = e.target.transaction.objectStore(STORE_PARTAI);
        }
        const pastikanIndeks = (nama, jalur) => {
          if (!sPartai.indexNames.contains(nama)) sPartai.createIndex(nama, jalur, { unique: false });
        };
        pastikanIndeks("platform", "platform");
        pastikanIndeks("username", "username");
        pastikanIndeks("kombinasi", ["platform", "username"]);
        pastikanIndeks("timestamp", "timestamp");
        pastikanIndeks("platformWaktu", ["platform", "timestamp"]);
        pastikanIndeks("usernameWaktu", ["username", "timestamp"]);
        pastikanIndeks("kombinasiWaktu", ["platform", "username", "timestamp"]);
        pastikanIndeks("koleksiWaktu", ["koleksiId", "timestamp"]);
        if (!db.objectStoreNames.contains(STORE_KOLEKSI)) db.createObjectStore(STORE_KOLEKSI, { keyPath: "id" });
        if (!db.objectStoreNames.contains(STORE_MIGRASI_VARIAN)) db.createObjectStore(STORE_MIGRASI_VARIAN, { keyPath: "id" });
        if (e.oldVersion < 3) {
          // An upgrade transaction is atomic: no old import is partially
          // rewritten if the cursor/update fails or another tab blocks it.
          const reqPartai = sPartai.openCursor();
          reqPartai.onsuccess = () => {
            const cursor = reqPartai.result;
            if (!cursor) return;
            const lama = cursor.value;
            let baru = perbaikiTanggalImpor(lama);
            // Legacy records without a numeric timestamp are otherwise absent
            // from IndexedDB's time indexes, and disappear from whole-collection
            // queries. Zero explicitly means an unknown date.
            if (typeof baru.timestamp !== "number" || !Number.isFinite(baru.timestamp)) {
              const angka = Number(baru.timestamp);
              baru = { ...baru, timestamp: Number.isFinite(angka) ? angka : 0 };
            }
            if (baru !== lama) cursor.update(baru);
            cursor.continue();
          };
        }
      };
      req.onsuccess = (e) => {
        const db = e.target.result;
        if (selesai) { try { db.close(); } catch { /* terlambat */ } return; }
        db.onversionchange = () => {
          try { db.close(); } catch { /* abaikan */ }
          if (koneksiDB === db) koneksiDB = null;
        };
        db.onclose = () => { if (koneksiDB === db) koneksiDB = null; };
        koneksiDB = db;
        akhiri(db);
      };
    } catch {
      masalahIndexedDB = true;
      akhiri(null);
    }
  });
  janjiKoneksi = membuka;
  void membuka.then(() => { if (janjiKoneksi === membuka) janjiKoneksi = null; });
  return membuka;
}

/** Buka database dan pulihkan cadangan dalam lock yang sama dengan tulisan. */
async function bukaDB({ terkunci = false } = {}) {
  if (!terkunci) return denganKunciAkun(() => bukaDB({ terkunci: true }));
  let sebelumSinkron = null;
  try {
    if (typeof localStorage !== "undefined") sebelumSinkron = [KUNCI_SNAPSHOT, KUNCI_KOLEKSI_LAMA, KUNCI_PARTAI_LAMA].map((k) => localStorage.getItem(k));
  } catch { /* status tertunda, jangan pulihkan data yang tidak dapat dibandingkan */ }
  const fallbackTerbaca = sinkronkanFallback();
  const penanda = bacaPenandaPemulihan();
  if (!punyaIndexedDB()) {
    setPemulihanTertunda(pemulihanTertunda || (typeof window !== "undefined" && (penanda !== "bersih" || !fallbackTerbaca)));
    return null;
  }
  const db = await bukaKoneksi();
  if (!db) { setPemulihanTertunda(pemulihanTertunda || penanda !== "bersih" || !fallbackTerbaca); return null; }
  masalahIndexedDB = false;
  const pulih = await pulihkanFallbackKeIndexedDB(db, { fallbackTerbaca, sebelumSinkron });
  setPemulihanTertunda(pulih !== true);
  // Setelah commit, koneksi dapat dipakai membaca; kegagalan transaksi tetap
  // mempertahankan kontrak baca fallback. Keduanya tidak mengizinkan mutasi.
  return pulih === false ? null : db;
}

/** Pemanggil wajib memegang lock. Null berarti fallback hanya bila siap. */
async function bukaDBMutasi() {
  const db = await bukaDB({ terkunci: true });
  return { db, siap: statusPemulihan() === "siap" };
}
/** Khusus jurnal, dipanggil dengan lock: tidak memberikan koneksi ke pemanggil. */
async function hapusKoleksiJurnal(platform, username) {
  const plat = String(platform || "").trim();
  const nama = String(username || "").trim().toLowerCase();
  const jurnal = bacaHapusTertunda();
  if (!plat || !nama || !jurnal.berhasil || !jurnal.daftar.some((a) => a.platform === plat && a.username.trim().toLowerCase() === nama)) return false;
  const generasi = bacaGenerasiAkun(plat, nama);
  if (!generasi.tersedia || generasi.status !== "menghapus" || !sinkronkanFallback()) return false;
  const db = await bukaDB({ terkunci: true }) || (punyaIndexedDB() ? await bukaKoneksi() : null);
  if (!db && (statusPemulihan() !== "siap" || indexedDBGagalDibuka())) return false;
  const id = `${plat}:${nama}`;
  if (!db) {
    const bersih = hapusFallbackKoleksi(id);
    if (bersih) naikkanRevisi();
    return bersih;
  }
  return new Promise((resolve) => {
    let tx;
    try {
      tx = db.transaction([STORE_PARTAI, STORE_KOLEKSI], "readwrite");
      tx.onabort = () => resolve(false);
      tx.onerror = () => { /* tunggu abort */ };
      tx.objectStore(STORE_KOLEKSI).delete(id);
      const req = tx.objectStore(STORE_PARTAI).openCursor();
      req.onsuccess = () => {
        try {
          const cursor = req.result;
          if (!cursor) return;
          if (cursor.value?.koleksiId === id) cursor.delete();
          cursor.continue();
        } catch { try { tx.abort(); } catch { /* sudah batal */ } }
      };
      req.onerror = () => { try { tx.abort(); } catch { /* sudah batal */ } };
      tx.oncomplete = () => { const bersih = hapusFallbackKoleksi(id); naikkanRevisi(); resolve(bersih); };
    } catch {
      if (!tx) resolve(false);
      else { try { tx.abort(); } catch { resolve(false); } }
    }
  });
}
/** Jalankan langkah jurnal dan pembersihan akun dengan satu lock yang sama. */
export async function denganJurnalPenghapusan(platform, username, aksi) {
  return denganKunciAkun(async () => {
    let aktif = true;
    let berjalan = null;
    const hapus = () => {
      if (!aktif) return Promise.resolve(false);
      if (!berjalan) berjalan = hapusKoleksiJurnal(platform, username);
      return berjalan;
    };
    try { return await aksi(hapus); }
    finally {
      aktif = false;
      if (berjalan) await berjalan;
    }
  }, { wajib: true });
}
export async function cobaPemulihan() {
  return denganKunciAkun(async () => { await bukaDB({ terkunci: true }); return statusPemulihan(); });
}

/** Buat ID deterministik untuk satu partai agar tidak terjadi duplikasi. */

/*
 * Permukaan internal modul ini. Hanya nama-nama di bawah yang boleh dipakai
 * modul database lain; `NAMA_DB`, `VERSI_DB`, `AWALAN_STORAGE`,
 * `punyaIndexedDB`, dan `muatFallbackDariStorage` sengaja tetap privat.
 */
export {
  STORE_PARTAI,
  STORE_KOLEKSI,
  STORE_MIGRASI_VARIAN,
  KOLEKSI_VARIAN,
  memoriPartai,
  memoriKoleksi,
  memoriMigrasiVarian,
  tandaiTombstoneVarianFallback,
  simpanFallbackKeStorage,
  sinkronkanFallback,
  hapusFallbackKoleksi,
  hapusSeluruhFallback,
  indexedDBGagalDibuka,
  bukaDB,
  bukaDBMutasi,
};
