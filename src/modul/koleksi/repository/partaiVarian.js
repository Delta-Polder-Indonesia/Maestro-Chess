/**
 * Partai Variants: penyimpanan native Maestro dan impor opt-in dari Dexie.
 *
 * Modul ini tidak mengimpor Dexie, chess.js, katalog TS, atau UI. Pembacaan
 * warisan memakai IndexedDB read-only; tidak pernah membuat/menghapus basis
 * `open-chess`. PGN varian tidak divalidasi dengan aturan catur standar.
 */
import { hashPgn } from "../../../lib/pgnRingan.js";
import { pastikanTidakDibatalkan } from "../../../lib/pembatalan.js";
import { denganKunciAkun } from "../koordinasi.js";
import { tanggalDariHeaderPgn } from "../tanggal.js";
import {
  KOLEKSI_VARIAN, STORE_KOLEKSI, STORE_MIGRASI_VARIAN, STORE_PARTAI,
  bukaDB, bukaDBMutasi, memoriKoleksi, memoriPartai, memoriMigrasiVarian, simpanFallbackKeStorage,
} from "./migrasi.js";
import { naikkanRevisi } from "./revisiBasis.js";

export { KOLEKSI_VARIAN };
export const AWALAN_ID_VARIAN_LAMA = "variant:open-chess:";
export const ID_STATUS_MIGRASI_VARIAN = "migrasi:status";
const NAMA_DB_LAMA = "open-chess";

// Semua nama engine di katalog sama dengan ID, kecuali 3-check. Menyimpan
// tabel kecil ini di daun JS juga memungkinkan migrasi/pratinjau tanpa
// mengimpor katalog TS (yang bergantung pada aturan/bot dan bundler).
const VARIAN = new Map([
  ["gardner", "gardner"], ["losalamos", "losalamos"], ["microchess", "microchess"], ["petty", "petty"],
  ["capablanca", "capablanca"], ["amazon", "amazon"], ["almost", "almost"], ["knightmate", "knightmate"],
  ["horde", "horde"], ["maharajah", "maharajah"], ["peasant", "peasant"], ["weak", "weak"], ["brigade", "brigade"],
  ["kingofthehill", "kingofthehill"], ["threecheck", "3check"], ["atomic", "atomic"], ["antichess", "antichess"], ["racingkings", "racingkings"],
]);
const ALIAS = new Map([["3check", "threecheck"], ["threecheck", "threecheck"], ["kingofthehill", "kingofthehill"]]);

const teks = (nilai) => typeof nilai === "string" ? nilai.trim() : "";
const idMentah = (nilai) => typeof nilai === "string" && nilai.trim() ? nilai : "";
const angka = (nilai) => {
  if (nilai === "" || nilai == null) return undefined;
  const n = Number(nilai);
  return Number.isFinite(n) ? n : undefined;
};
const waktu = (nilai) => {
  const n = angka(nilai);
  return n !== undefined && n >= 0 && n <= 8640000000000000 ? n : undefined;
};
const salin = (nilai) => {
  if (Array.isArray(nilai)) return nilai.map(salin);
  if (nilai && typeof nilai === "object") return Object.fromEntries(Object.entries(nilai).map(([k, v]) => [k, salin(v)]));
  return nilai;
};

function idVarian(nilai) {
  const mentah = teks(typeof nilai === "object" ? nilai?.id : nilai).toLowerCase();
  if (VARIAN.has(mentah)) return mentah;
  if (ALIAS.has(mentah)) return ALIAS.get(mentah);
  const ringkas = mentah.replace(/[^a-z0-9]/g, "");
  return ALIAS.get(ringkas) ?? (VARIAN.has(ringkas) ? ringkas : "");
}

export function idPartaiVarianLama(id) {
  const lama = idMentah(id);
  if (!lama) return "";
  return lama.startsWith(AWALAN_ID_VARIAN_LAMA) ? lama : `${AWALAN_ID_VARIAN_LAMA}${encodeURIComponent(lama)}`;
}

export function idLamaPartaiVarian(id) {
  const nilai = idMentah(id);
  if (!nilai.startsWith(AWALAN_ID_VARIAN_LAMA)) return "";
  try { return decodeURIComponent(nilai.slice(AWALAN_ID_VARIAN_LAMA.length)); } catch { return ""; }
}

function headerPgn(pgn) {
  const hasil = {};
  if (typeof pgn !== "string") return hasil;
  for (const cocok of pgn.matchAll(/^\s*\[([A-Za-z0-9_]+)\s+"((?:[^"\\]|\\.)*)"\s*\]/gm)) {
    if (!Object.hasOwn(hasil, cocok[1])) hasil[cocok[1]] = cocok[2].replace(/\\(.)/g, "$1");
  }
  return hasil;
}

function papanFen(fen) {
  if (typeof fen !== "string") return null;
  const bagian = fen.trim().split(/\s+/);
  if (bagian.length < 6 || !["w", "b"].includes(bagian[1])) return null;
  const baris = bagian[0].replace(/\[.*\]$/, "").split("/");
  if (baris.length < 1 || baris.length > 12) return null;
  const lebar = baris.map((rank) => {
    if (!rank || !/^(?:[1-9]\d*|[A-Za-z])+$/.test(rank)) return 0;
    let total = 0;
    for (const token of rank.match(/\d+|[A-Za-z]/g) ?? []) total += /\d/.test(token) ? Number(token) : 1;
    return total;
  });
  if (!lebar[0] || lebar[0] > 12 || lebar.some((n) => n !== lebar[0])) return null;
  if (bagian[2] !== "-" && !/^[A-Za-z]+$/.test(bagian[2])) return null;
  if (bagian[3] !== "-" && !/^[a-l](?:[1-9]|1[0-2])$/.test(bagian[3])) return null;
  if (bagian.length > 6 && !/^\d+\+\d+$/.test(bagian[4])) return null;
  if (!/^\d+$/.test(bagian[bagian.length - 2]) || !/^[1-9]\d*$/.test(bagian[bagian.length - 1])) return null;
  return { width: lebar[0], height: baris.length };
}

function uciSah(uci, board) {
  if (typeof uci !== "string") return false;
  const m = /^([a-l])(\d{1,2})([a-l])(\d{1,2})([a-z])?$/.exec(uci);
  if (!m || (m[1] === m[3] && m[2] === m[4])) return false;
  return [m[1], m[3]].every((f) => f.charCodeAt(0) - 97 < board.width) &&
    [m[2], m[4]].every((r) => Number(r) >= 1 && Number(r) <= board.height);
}

function hasilVarian(nilai) {
  const mentah = teks(nilai);
  if (mentah === "1-0" || mentah === "white") return { result: "white", resultPgn: "1-0" };
  if (mentah === "0-1" || mentah === "black") return { result: "black", resultPgn: "0-1" };
  if (mentah === "1/2-1/2" || mentah === "½-½" || mentah === "draw") return { result: "draw", resultPgn: "1/2-1/2" };
  return { result: "unknown", resultPgn: mentah === "*" || mentah === "unknown" || !mentah ? "*" : mentah };
}

function kelasWaktu(timeControl) {
  if (typeof timeControl !== "string") return "unknown";
  const m = /^(\d+)(?:\+\d+)?$/.exec(timeControl.trim());
  if (!m) return "unknown";
  const detik = Number(m[1]);
  return detik < 180 ? "bullet" : detik < 600 ? "blitz" : detik < 1800 ? "rapid" : "classical";
}

/** Validasi dan normalisasi satu partai varian tanpa chess.js. */
export function normalisasiPartaiVarian(p, { id, legacyId, disimpanPada } = {}) {
  const data = p && typeof p === "object" ? p : {};
  const idBaris = idMentah(id ?? data.id);
  if (!idBaris) return { galat: "id" };
  const idKatalog = idVarian(data.variant);
  if (!idKatalog) return { galat: "varian" };
  const source = data.source ?? (legacyId ? undefined : "local");
  if (source !== "bot" && source !== "local") return { galat: "sumber" };
  const pgn = typeof data.pgn === "string" ? data.pgn : "";
  if (!pgn.trim()) return { galat: "pgn" };
  const headers = headerPgn(pgn);
  const startFen = typeof data.startFen === "string" ? data.startFen : (headers.FEN || "");
  const board = papanFen(startFen);
  if (!board) return { galat: "fen" };
  if (headers.FEN && headers.FEN.trim() !== startFen.trim()) return { galat: "fenPgn" };
  if (headers.Variant && idVarian(headers.Variant) && idVarian(headers.Variant) !== idKatalog) return { galat: "varianPgn" };
  const moves = data.variantMoves ?? data.moves;
  if (!Array.isArray(moves)) return { galat: "langkah" };
  if (moves.some((uci) => !uciSah(uci, board))) return { galat: "uci" };
  const sans = data.variantSans ?? data.sans;
  if (sans !== undefined && (!Array.isArray(sans) || sans.some((san) => typeof san !== "string"))) return { galat: "san" };
  const hasil = hasilVarian(data.result ?? headers.Result);
  const tanggalHeader = tanggalDariHeaderPgn(headers);
  const timestamp = waktu(data.timestamp) ?? waktu(data.date) ?? tanggalHeader.timestamp;
  const tanggalPgn = typeof data.tanggalPgn === "string" ? data.tanggalPgn : tanggalHeader.tanggalPgn;
  const variantInput = typeof data.variant === "object" ? data.variant : {};
  const engine = teks(variantInput.engine) || teks(data.variantEngine) || (headers.Variant && idVarian(headers.Variant) === idKatalog ? headers.Variant : "") || VARIAN.get(idKatalog);
  const name = teks(variantInput.name) || teks(data.variantName) || teks(headers.Variant) || engine;
  const timeControl = teks(data.timeControl) || undefined;
  const userColor = data.userColor === "w" || data.userColor === "b" ? data.userColor : undefined;
  const row = {
    id: idBaris,
    koleksiId: KOLEKSI_VARIAN,
    platform: "variants",
    username: "local",
    source,
    pgn,
    whiteName: teks(data.whiteName ?? data.white),
    blackName: teks(data.blackName ?? data.black),
    whiteElo: angka(data.whiteElo) ?? 0,
    blackElo: angka(data.blackElo) ?? 0,
    result: hasil.result,
    resultPgn: hasil.resultPgn,
    timestamp,
    tanggalPgn,
    updatedAt: waktu(data.updatedAt) ?? (legacyId ? 0 : Date.now()),
    disimpanPada: waktu(disimpanPada) ?? waktu(data.disimpanPada) ?? Date.now(),
    timeClass: teks(data.timeClass) || kelasWaktu(timeControl),
    event: teks(data.event) || teks(headers.Event),
    site: teks(data.site) || teks(headers.Site),
    url: teks(data.url),
    ukuranPgn: pgn.length,
    variant: { id: idKatalog, engine, name, board },
    startFen,
    variantMoves: [...moves],
    ...(sans !== undefined ? { variantSans: [...sans] } : {}),
    plyCount: moves.length,
    ...(timeControl ? { timeControl } : {}),
    ...(userColor ? { userColor } : {}),
    ...(teks(data.botId) ? { botId: teks(data.botId) } : {}),
    ...(teks(data.termination) || teks(headers.Termination) ? { termination: teks(data.termination) || teks(headers.Termination) } : {}),
    ...(teks(data.externalId) ? { externalId: teks(data.externalId) } : {}),
    ...(data.review && typeof data.review === "object" ? { review: salin(data.review) } : {}),
    ...(idMentah(legacyId ?? data.legacyId) ? { legacyId: idMentah(legacyId ?? data.legacyId) } : {}),
    ...(teks(data.fingerprint) ? { fingerprint: teks(data.fingerprint) } : {}),
  };
  return { partai: row };
}

/** Bentuk GameRow lama untuk Variants/review; ID native tetap kanonis. */
export function partaiVarianKeGameRow(p) {
  if (!p?.variant || p.deleted) return undefined;
  const variant = idVarian(p.variant) || (typeof p.variant === "object" ? p.variant.id : p.variant);
  const moves = p.variantMoves ?? p.moves;
  if (!variant || !Array.isArray(moves)) return undefined;
  const hasil = p.resultPgn || hasilVarian(p.result).resultPgn;
  return {
    id: p.id, source: p.source, pgn: p.pgn,
    white: p.whiteName ?? p.white ?? "", black: p.blackName ?? p.black ?? "",
    ...(p.whiteElo ? { whiteElo: p.whiteElo } : {}),
    ...(p.blackElo ? { blackElo: p.blackElo } : {}),
    result: hasil, date: waktu(p.timestamp) ?? waktu(p.date) ?? 0, updatedAt: waktu(p.updatedAt) ?? 0,
    ...(p.userColor ? { userColor: p.userColor } : {}),
    ...(p.botId ? { botId: p.botId } : {}),
    ...(p.timeControl ? { timeControl: p.timeControl } : {}),
    ...(p.termination ? { termination: p.termination } : {}),
    ...(p.externalId ? { externalId: p.externalId } : {}),
    ...(p.legacyId ? { legacyId: p.legacyId } : {}),
    ...(p.fingerprint ? { fingerprint: p.fingerprint } : {}),
    variant, moves: [...moves], startFen: p.startFen || headerPgn(p.pgn).FEN || "",
    ...(Array.isArray(p.variantSans ?? p.sans) ? { sans: [...(p.variantSans ?? p.sans)] } : {}),
    ...(p.review ? { review: salin(p.review) } : {}),
  };
}

function koleksiVarian(lama, jumlah, sekarang) {
  return {
    ...lama,
    id: KOLEKSI_VARIAN, platform: "variants", username: "local", label: "Variants",
    jumlahPartai: jumlah, terakhirDisinkronkan: sekarang, dibuatPada: lama?.dibuatPada || sekarang,
  };
}

function transaksi(db, stores, aksi, signal) {
  return new Promise((resolve, reject) => {
    let tx;
    let hasil;
    let selesai = false;
    const akhiri = (error) => {
      if (selesai) return;
      selesai = true;
      signal?.removeEventListener?.("abort", batalkan);
      if (error) reject(error); else resolve(hasil);
    };
    const batalkan = () => { try { tx?.abort(); } catch { /* sudah selesai */ } };
    const gagal = (error) => { try { tx?.abort(); } catch { akhiri(error ?? new Error("Transaksi Variants gagal")); } };
    try {
      pastikanTidakDibatalkan(signal);
      tx = db.transaction(stores, "readwrite");
      tx.oncomplete = () => akhiri();
      tx.onabort = () => akhiri(signal?.aborted ? new DOMException("Dibatalkan", "AbortError") : tx.error ?? new Error("Transaksi Variants dibatalkan"));
      tx.onerror = () => { /* onabort menutup transaksi dan melepas lock */ };
      signal?.addEventListener?.("abort", batalkan, { once: true });
      if (signal?.aborted) { batalkan(); return; }
      const nilai = aksi(tx, (v) => { hasil = v; }, gagal);
      if (nilai && typeof nilai.catch === "function") nilai.catch(gagal);
    } catch (error) {
      if (!tx) akhiri(error); else gagal(error);
    }
  });
}

function baca(store, id) {
  return new Promise((resolve, reject) => {
    const req = store.get(id);
    req.onsuccess = () => resolve(req.result ?? null);
    req.onerror = () => reject(req.error ?? new Error("Gagal membaca Variants"));
  });
}

function hitungKoleksi(store) {
  return new Promise((resolve, reject) => {
    const req = store.index("koleksiWaktu").count(IDBKeyRange.bound([KOLEKSI_VARIAN, -Infinity], [KOLEKSI_VARIAN, Infinity]));
    req.onsuccess = () => resolve(req.result || 0);
    req.onerror = () => reject(req.error ?? new Error("Gagal menghitung Variants"));
  });
}

function tulisKoleksi(storePartai, storeKoleksi, sekarang) {
  return hitungKoleksi(storePartai).then((jumlah) => baca(storeKoleksi, KOLEKSI_VARIAN).then((lama) => {
    storeKoleksi.put(koleksiVarian(lama, jumlah, sekarang));
  }));
}

/** Simpan partai varian baru; fallback memori saja selalu gagal. */
export async function simpanPartaiVarian(input, { signal } = {}) {
  return denganKunciAkun(async () => {
    pastikanTidakDibatalkan(signal);
    const normal = normalisasiPartaiVarian(input);
    if (normal.galat) throw new Error(`Partai Variants tidak valid: ${normal.galat}`);
    const row = normal.partai;
    const { db, siap } = await bukaDBMutasi();
    if (!siap) throw new Error("Pemulihan basis data Variants tertunda");
    pastikanTidakDibatalkan(signal);
    if (!db) {
      let tersimpan = false;
      const ditulis = simpanFallbackKeStorage({ ubahAtomik: () => {
        const lama = memoriPartai.get(row.id);
        const kol = memoriKoleksi.get(KOLEKSI_VARIAN);
        if (lama && lama.variant && lama.legacyId && !row.legacyId) return null;
        memoriPartai.set(row.id, row);
        memoriKoleksi.set(KOLEKSI_VARIAN, koleksiVarian(kol, [...memoriPartai.values()].filter((p) => p.koleksiId === KOLEKSI_VARIAN).length, Date.now()));
        tersimpan = true;
        return () => {
          if (lama) memoriPartai.set(row.id, lama); else memoriPartai.delete(row.id);
          if (kol) memoriKoleksi.set(KOLEKSI_VARIAN, kol); else memoriKoleksi.delete(KOLEKSI_VARIAN);
        };
      } });
      // simpanFallbackKeStorage could return true without a mutation (conflict).
      const permanen = ditulis && tersimpan && memoriPartai.get(row.id) === row && (typeof localStorage !== "undefined") && (() => {
        try {
          const disk = JSON.parse(localStorage.getItem("maestro-analisa-db-snapshot-v2"))?.partai?.find((p) => p.id === row.id);
          return disk && sidikPartaiVarian(disk) === sidikPartaiVarian(row);
        } catch { return false; }
      })();
      if (!permanen) throw new Error("Penyimpanan Variants gagal; slot live dipertahankan");
      naikkanRevisi();
      return partaiVarianKeGameRow(row);
    }
    const sekarang = Date.now();
    const hasil = await transaksi(db, [STORE_PARTAI, STORE_KOLEKSI], (tx, set, gagal) => {
      const partai = tx.objectStore(STORE_PARTAI);
      const koleksi = tx.objectStore(STORE_KOLEKSI);
      baca(partai, row.id).then(async (lama) => {
        if (lama && (!lama.variant || (lama.legacyId && !row.legacyId))) throw new Error("ID partai Variants bertabrakan");
        const tersimpan = lama?.disimpanPada ? { ...row, disimpanPada: lama.disimpanPada } : row;
        partai.put(tersimpan);
        await tulisKoleksi(partai, koleksi, sekarang);
        set(partaiVarianKeGameRow(tersimpan));
      }).catch(gagal);
    }, signal);
    naikkanRevisi();
    return hasil;
  }, { signal });
}

/** Baca hanya native (termasuk cadangan localStorage), lalu alias ID lama. */
export async function ambilPartaiVarianNative(id) {
  const mentah = idMentah(id);
  if (!mentah) return undefined;
  const db = await bukaDB();
  if (!db) {
    const lama = idLamaPartaiVarian(mentah) || mentah;
    if (memoriMigrasiVarian.get(lama)?.deleted) return undefined;
    const row = memoriPartai.get(mentah) ?? memoriPartai.get(idPartaiVarianLama(mentah));
    if (row?.legacyId && memoriMigrasiVarian.get(row.legacyId)?.deleted) return undefined;
    return row?.variant ? partaiVarianKeGameRow(row) : undefined;
  }
  const target = idPartaiVarianLama(mentah);
  return new Promise((resolve, reject) => {
    try {
      const tx = db.transaction([STORE_PARTAI, STORE_MIGRASI_VARIAN], "readonly");
      const partai = tx.objectStore(STORE_PARTAI);
      const jurnal = tx.objectStore(STORE_MIGRASI_VARIAN);
      const lama = idLamaPartaiVarian(mentah) || mentah;
      let hasil;
      const checkpoint = jurnal.get(lama);
      checkpoint.onsuccess = () => {
        const entri = checkpoint.result;
        if (entri?.deleted || entri?.status === "terhapus") return;
        const req = partai.get(mentah);
        req.onsuccess = () => {
          if (req.result?.variant && !req.result.deleted) { hasil = partaiVarianKeGameRow(req.result); return; }
          if (target !== mentah) {
            const alias = partai.get(target);
            alias.onsuccess = () => { if (alias.result?.variant && !alias.result.deleted) hasil = partaiVarianKeGameRow(alias.result); };
          }
          if (entri?.targetId && entri.targetId !== mentah && entri.targetId !== target) {
            const mapped = partai.get(entri.targetId);
            mapped.onsuccess = () => { if (mapped.result?.variant && !mapped.result.deleted) hasil = partaiVarianKeGameRow(mapped.result); };
          }
        };
      };
      tx.oncomplete = () => resolve(hasil);
      tx.onabort = () => reject(tx.error ?? new Error("Gagal membaca partai Variants"));
    } catch (error) { reject(error); }
  });
}

/** Tombstone native dipakai sebelum fallback Dexie, agar penghapusan tidak bangkit. */
export async function bacaJurnalMigrasiVarian(id) {
  const db = await bukaDB();
  if (!db) return id ? memoriMigrasiVarian.get(idMentah(id)) ?? null : [...memoriMigrasiVarian.values()];
  return new Promise((resolve, reject) => {
    try {
      const store = db.transaction([STORE_MIGRASI_VARIAN], "readonly").objectStore(STORE_MIGRASI_VARIAN);
      const req = id ? store.get(id) : store.getAll();
      req.onsuccess = () => resolve(req.result ?? (id ? null : []));
      req.onerror = () => reject(req.error ?? new Error("Gagal membaca jurnal Variants"));
    } catch (error) { reject(error); }
  });
}

export async function daftarPartaiVarianNative() {
  const db = await bukaDB();
  if (!db) return [...memoriPartai.values()].filter((p) => p.variant && !p.deleted && !memoriMigrasiVarian.get(p.legacyId || idLamaPartaiVarian(p.id))?.deleted).map(partaiVarianKeGameRow).filter(Boolean);
  return new Promise((resolve, reject) => {
    try {
      const tx = db.transaction([STORE_PARTAI], "readonly");
      const req = tx.objectStore(STORE_PARTAI).index("koleksiWaktu").openCursor(IDBKeyRange.bound([KOLEKSI_VARIAN, -Infinity], [KOLEKSI_VARIAN, Infinity]));
      const hasil = [];
      req.onsuccess = () => {
        const cursor = req.result;
        if (!cursor) return;
        const row = partaiVarianKeGameRow(cursor.value);
        if (row) hasil.push(row);
        cursor.continue();
      };
      tx.oncomplete = () => resolve(hasil);
      tx.onabort = () => reject(tx.error ?? new Error("Gagal membaca koleksi Variants"));
    } catch (error) { reject(error); }
  });
}

/** Review hanya bisa ditulis untuk baris native; fallback Dexie tetap read-only. */
export async function simpanReviewPartaiVarian(game, { signal } = {}) {
  const native = await ambilPartaiVarianNative(game?.id);
  if (!native) throw new Error("Partai Variants lama harus diimpor sebelum review disimpan");
  return denganKunciAkun(async () => {
    const { db, siap } = await bukaDBMutasi();
    if (!siap) throw new Error("Pemulihan basis data Variants tertunda");
    if (!db) {
      const lama = memoriPartai.get(native.id);
      if (!lama) throw new Error("Partai Variants tidak ditemukan");
      const baru = { ...lama, review: salin(game.review), updatedAt: Math.max(Date.now(), (waktu(lama.updatedAt) ?? 0) + 1, waktu(game.updatedAt) ?? 0) };
      const ok = simpanFallbackKeStorage({ ubahAtomik: () => {
        memoriPartai.set(native.id, baru);
        return () => memoriPartai.set(native.id, lama);
      } });
      if (!ok) throw new Error("Review Variants gagal disimpan");
      naikkanRevisi();
      return partaiVarianKeGameRow(baru);
    }
    const hasil = await transaksi(db, [STORE_PARTAI], (tx, set, gagal) => {
      const store = tx.objectStore(STORE_PARTAI);
      baca(store, native.id).then((lama) => {
        if (!lama?.variant) throw new Error("Partai Variants tidak ditemukan");
        const baru = { ...lama, review: salin(game.review), updatedAt: Math.max(Date.now(), (waktu(lama.updatedAt) ?? 0) + 1, waktu(game.updatedAt) ?? 0) };
        store.put(baru);
        set(partaiVarianKeGameRow(baru));
      }).catch(gagal);
    }, signal);
    naikkanRevisi();
    return hasil;
  }, { signal });
}

/** Buka basis lama tanpa membuatnya bila belum ada. Koneksi selalu ditutup. */
async function bacaLegacy(aksi) {
  const factory = typeof window !== "undefined" && window.indexedDB ? window.indexedDB : globalThis.indexedDB;
  if (!factory) return null;
  if (typeof factory.databases === "function") {
    const daftar = await factory.databases();
    if (!daftar.some((db) => db.name === NAMA_DB_LAMA)) return null;
  }
  const db = await new Promise((resolve, reject) => {
    let req;
    let baru = false;
    try { req = factory.open(NAMA_DB_LAMA); } catch (error) { reject(error); return; }
    req.onupgradeneeded = () => { baru = true; req.transaction.abort(); };
    req.onsuccess = () => { if (baru) { req.result.close(); resolve(null); } else resolve(req.result); };
    req.onerror = () => { if (baru) resolve(null); else reject(req.error ?? new Error("Basis Variants lama tidak dapat dibaca")); };
    req.onblocked = () => reject(new Error("Basis Variants lama diblokir"));
  });
  if (!db) return null;
  try {
    if (!db.objectStoreNames.contains("games")) return null;
    return await new Promise((resolve, reject) => {
      try {
        const tx = db.transaction(["games"], "readonly");
        const store = tx.objectStore("games");
        let hasil;
        const req = aksi(store);
        req.onsuccess = () => { hasil = req.result; };
        req.onerror = () => { try { tx.abort(); } catch { /* sudah batal */ } };
        tx.oncomplete = () => resolve(hasil ?? null);
        tx.onabort = () => reject(tx.error ?? req.error ?? new Error("Basis Variants lama gagal dibaca"));
      } catch (error) { reject(error); }
    });
  } finally { db.close(); }
}

export async function bacaPartaiVarianLama(id) {
  const lama = idLamaPartaiVarian(id) || idMentah(id);
  if (!lama) return undefined;
  const row = await bacaLegacy((store) => store.get(lama));
  return row?.variant && !row.deleted ? row : undefined;
}

export async function daftarPartaiVarianLama() {
  const rows = await bacaLegacy((store) => store.getAll());
  return Array.isArray(rows) ? rows.filter((row) => row?.variant && !row.deleted) : [];
}

/** ID native dahulu; fallback lama hanya baca, dan tombstone selalu menang. */
export async function ambilPartaiVarian(id) {
  const native = await ambilPartaiVarianNative(id);
  if (native) return native;
  const lama = idLamaPartaiVarian(id) || idMentah(id);
  const jurnal = lama ? await bacaJurnalMigrasiVarian(lama) : null;
  if (jurnal?.deleted || jurnal?.status === "terhapus") return undefined;
  const row = await bacaPartaiVarianLama(lama);
  return row ? partaiVarianKeGameRow(row) : undefined;
}

function urutkanJson(nilai) {
  if (Array.isArray(nilai)) return nilai.map(urutkanJson);
  if (nilai && typeof nilai === "object") return Object.fromEntries(Object.keys(nilai).sort().map((k) => [k, urutkanJson(nilai[k])]));
  return nilai;
}

export function sidikPartaiVarian(row) {
  return `v1:${hashPgn(JSON.stringify(urutkanJson(row)))}`;
}

function statusKandidat(jurnal, row) {
  if (jurnal?.deleted || jurnal?.status === "terhapus") return "terhapus";
  if (jurnal?.status === "selesai") return "sudah";
  if (jurnal?.status === "konflik") return "konflik";
  if (jurnal?.status === "gagal") return row?.fingerprint && row.fingerprint !== jurnal.fingerprint ? "siap" : "gagal";
  return "siap";
}

/** Pratinjau eksplisit; tidak menyalin atau mengubah basis lama/native. */
export async function pratinjauMigrasiVarian({ signal } = {}) {
  pastikanTidakDibatalkan(signal);
  const rows = await daftarPartaiVarianLama();
  pastikanTidakDibatalkan(signal);
  const jurnal = await bacaJurnalMigrasiVarian();
  const peta = new Map(jurnal.filter((j) => j.id !== ID_STATUS_MIGRASI_VARIAN).map((j) => [j.id, j]));
  return rows.map((row) => {
    const id = idMentah(row.id);
    const targetId = idPartaiVarianLama(id);
    const normal = normalisasiPartaiVarian(row, { id: targetId, legacyId: id });
    const fingerprint = sidikPartaiVarian(row);
    const status = statusKandidat(peta.get(id), { fingerprint });
    return {
      id, targetId, variant: normal.partai?.variant?.id ?? teks(row.variant),
      white: row.white ?? "", black: row.black ?? "", date: waktu(row.date) ?? 0,
      fingerprint, status: status === "terhapus" ? status : normal.galat ? "invalid" : status,
      ...(normal.galat ? { alasan: normal.galat } : {}),
    };
  });
}

function tombstone(lama, row, sekarang = Date.now()) {
  const legacyId = idMentah(row?.legacyId) || idLamaPartaiVarian(row?.id);
  if (!legacyId) return null;
  return {
    ...lama, id: legacyId, legacyId, targetId: idPartaiVarianLama(legacyId),
    ...(row?.fingerprint ? { fingerprint: row.fingerprint } : {}),
    status: "terhapus", deleted: true, updatedAt: sekarang,
  };
}

/** Dipanggil di transaksi native yang juga menghapus baris/koleksi. */
export function tandaiTombstoneVarian(store, row) {
  if (!store || !row?.variant) return;
  const legacyId = idMentah(row.legacyId) || idLamaPartaiVarian(row.id);
  if (!legacyId) return;
  const req = store.get(legacyId);
  req.onsuccess = () => { const nilai = tombstone(req.result, row); if (nilai) store.put(nilai); };
}

function catatJurnal(tx, raw, normal, fingerprint, signal) {
  const partai = tx.objectStore(STORE_PARTAI);
  const koleksi = tx.objectStore(STORE_KOLEKSI);
  const jurnal = tx.objectStore(STORE_MIGRASI_VARIAN);
  const id = idMentah(raw.id);
  const targetId = idPartaiVarianLama(id);
  return baca(jurnal, id).then(async (lama) => {
    if (lama?.deleted || lama?.status === "terhapus") return { id, targetId, status: "terhapus" };
    if (lama?.status === "selesai") return { id, targetId, status: "sudah" };
    if (lama?.status === "konflik") return { id, targetId, status: "konflik" };
    if (normal.galat) {
      jurnal.put({ id, legacyId: id, targetId, fingerprint, status: "gagal", alasan: normal.galat, updatedAt: Date.now() });
      return { id, targetId, status: "invalid", alasan: normal.galat };
    }
    const ada = await baca(partai, targetId);
    if (ada && (ada.legacyId !== id || ada.fingerprint !== fingerprint)) {
      jurnal.put({ id, legacyId: id, targetId, fingerprint, status: "konflik", updatedAt: Date.now() });
      return { id, targetId, status: "konflik" };
    }
    if (!ada) partai.put({ ...normal.partai, fingerprint, legacyId: id, disimpanPada: Date.now() });
    jurnal.put({ id, legacyId: id, targetId, fingerprint, status: "selesai", updatedAt: Date.now() });
    await tulisKoleksi(partai, koleksi, Date.now());
    pastikanTidakDibatalkan(signal);
    return { id, targetId, status: "tersimpan" };
  });
}

function ringkasan(hasil) {
  const total = hasil.length;
  const tersimpan = hasil.filter((h) => h.status === "tersimpan").length;
  const sudah = hasil.filter((h) => h.status === "sudah").length;
  const terhapus = hasil.filter((h) => h.status === "terhapus").length;
  const konflik = hasil.filter((h) => h.status === "konflik").length;
  const gagal = hasil.filter((h) => h.status === "invalid" || h.status === "gagal").length;
  const status = gagal || konflik ? (tersimpan || sudah ? "sebagian" : "gagal") : total ? "selesai" : "kosong";
  return { status, total, tersimpan, sudah, terhapus, konflik, gagal };
}

/** Status terakhir tanpa membuka `open-chess`. */
export async function statusMigrasiVarian() {
  const db = await bukaDB();
  if (!db) return { status: "tertunda", total: 0, tersimpan: 0, sudah: 0, terhapus: 0, konflik: 0, gagal: 0 };
  const jurnal = await bacaJurnalLangsung(db);
  const status = jurnal.find((j) => j.id === ID_STATUS_MIGRASI_VARIAN);
  return status ?? { status: "belum", total: 0, tersimpan: 0, sudah: 0, terhapus: 0, konflik: 0, gagal: 0 };
}

function bacaJurnalLangsung(db) {
  return new Promise((resolve, reject) => {
    try {
      const store = db.transaction([STORE_MIGRASI_VARIAN], "readonly").objectStore(STORE_MIGRASI_VARIAN);
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result ?? []);
      req.onerror = () => reject(req.error ?? new Error("Gagal membaca jurnal Variants"));
    } catch (error) { reject(error); }
  });
}

async function catatStatus(db, ringkas, signal) {
  const jurnal = await bacaJurnalLangsung(db);
  const lama = jurnal.find((j) => j.id === ID_STATUS_MIGRASI_VARIAN);
  if (lama && ["status", "total", "tersimpan", "sudah", "terhapus", "konflik", "gagal"].every((k) => lama[k] === ringkas[k])) return;
  await transaksi(db, [STORE_MIGRASI_VARIAN], (tx, set) => {
    tx.objectStore(STORE_MIGRASI_VARIAN).put({ id: ID_STATUS_MIGRASI_VARIAN, jenis: "status", ...ringkas, updatedAt: Date.now() });
    set(true);
  }, signal);
}

/** Impor opt-in: satu transaksi per ID (baris + koleksi + jurnal), lalu status global. */
export async function imporPartaiVarianLama({ ids, signal } = {}) {
  return denganKunciAkun(async () => {
    pastikanTidakDibatalkan(signal);
    const { db, siap } = await bukaDBMutasi();
    if (!db || !siap) return { status: "tertunda", total: 0, tersimpan: 0, sudah: 0, terhapus: 0, konflik: 0, gagal: 0, hasil: [] };
    const rows = await daftarPartaiVarianLama();
    const dipilih = Array.isArray(ids) ? new Set(ids.map(idMentah)) : null;
    const kandidat = dipilih ? rows.filter((row) => dipilih.has(idMentah(row.id))) : rows;
    const hasil = [];
    let dibatalkan = false;
    for (const raw of kandidat) {
      if (signal?.aborted) { dibatalkan = true; break; }
      const id = idMentah(raw.id);
      const targetId = idPartaiVarianLama(id);
      const normal = normalisasiPartaiVarian(raw, { id: targetId, legacyId: id });
      const fingerprint = sidikPartaiVarian(raw);
      try {
        const item = await transaksi(db, [STORE_PARTAI, STORE_KOLEKSI, STORE_MIGRASI_VARIAN], (tx, set, gagal) => {
          catatJurnal(tx, raw, normal, fingerprint, signal).then(set).catch(gagal);
        }, signal);
        hasil.push(item);
        if (item.status === "tersimpan") naikkanRevisi();
      } catch (error) {
        if (signal?.aborted || error?.name === "AbortError") { dibatalkan = true; break; }
        hasil.push({ id, targetId, status: "gagal", alasan: "penyimpanan" });
        if (id) {
          try {
            await transaksi(db, [STORE_MIGRASI_VARIAN], (tx) => {
              tx.objectStore(STORE_MIGRASI_VARIAN).put({ id, legacyId: id, targetId, fingerprint, status: "gagal", alasan: "penyimpanan", updatedAt: Date.now() });
            });
          } catch { /* rerun tetap mencoba ID tanpa checkpoint sukses */ }
        }
      }
    }
    const ringkas = ringkasan(hasil);
    const jurnal = await bacaJurnalLangsung(db);
    const lama = jurnal.filter((j) => j.id !== ID_STATUS_MIGRASI_VARIAN);
    const gagalLama = lama.filter((j) => j.status === "gagal").length;
    const konflikLama = lama.filter((j) => j.status === "konflik").length;
    ringkas.gagal = Math.max(ringkas.gagal, gagalLama);
    ringkas.konflik = Math.max(ringkas.konflik, konflikLama);
    ringkas.total = Math.max(ringkas.total, lama.length);
    if ((gagalLama || konflikLama) && ringkas.status === "selesai") ringkas.status = "sebagian";
    if ((gagalLama || konflikLama) && ringkas.status === "kosong") ringkas.status = "gagal";
    if (dibatalkan) { ringkas.status = "tertunda"; ringkas.gagal += kandidat.length - hasil.length; }
    await catatStatus(db, ringkas);
    if (dibatalkan) pastikanTidakDibatalkan(signal);
    return { ...ringkas, hasil };
  }, { signal });
}

export const migrasiPartaiVarianLama = imporPartaiVarianLama;
