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
const AWALAN_ALIAS_TAMPILAN = `${AWALAN_ID_VARIAN_LAMA}__maestro-legacy__:`;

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

/** ID publik/native sudah berprefiks dipertahankan; `mentah` menandai ID Dexie persis. */
export function idPartaiVarianLama(id, { mentah = false } = {}) {
  const lama = idMentah(id);
  if (!lama) return "";
  return !mentah && lama.startsWith(AWALAN_ID_VARIAN_LAMA) ? lama : idTargetMigrasiVarian(lama);
}

/** ID mentah legacy selalu dienkode; prefiks di dalam ID bukan alias native. */
export function idTargetMigrasiVarian(id) {
  const lama = idMentah(id);
  if (!lama) return "";
  try { return `${AWALAN_ID_VARIAN_LAMA}${encodeURIComponent(lama)}`; } catch { return ""; }
}

export function idLamaPartaiVarian(id) {
  const nilai = idMentah(id);
  if (!nilai.startsWith(AWALAN_ID_VARIAN_LAMA)) return "";
  try { return decodeURIComponent(nilai.slice(AWALAN_ID_VARIAN_LAMA.length)); } catch { return ""; }
}

function jurnalTerhapus(jurnal) {
  return Boolean(jurnal?.deleted || jurnal?.status === "terhapus");
}

function legacyIdBaris(row) {
  return idMentah(row?.legacyId);
}

/** Alias hanya boleh menunjuk baris dengan identitas legacy yang terbukti. */
export function aliasPartaiVarianCocok(row, id, jurnal) {
  if (!row?.variant || row.deleted || !id) return false;
  if (idMentah(row.legacyId)) return row.legacyId === id;
  return Boolean(row.fingerprint && jurnal?.legacyId === id && jurnal.targetId === row.id && jurnal.fingerprint === row.fingerprint);
}

function jurnalUntukBaris(row, jurnal) {
  if (!row?.variant) return null;
  const eksplisit = legacyIdBaris(row);
  if (eksplisit) return jurnal?.get?.(eksplisit) ?? null;
  const decoded = idLamaPartaiVarian(row.id);
  const entri = decoded ? jurnal?.get?.(decoded) : null;
  if (aliasPartaiVarianCocok(row, decoded, entri)) return entri;
  if (row.id && jurnal?.values) return [...jurnal.values()].find((item) => item?.legacyId && aliasPartaiVarianCocok(row, item.legacyId, item)) ?? null;
  return null;
}

function barisTerhapus(row, jurnal) {
  return jurnalTerhapus(jurnalUntukBaris(row, jurnal));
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

function tulisKoleksi(storePartai, storeKoleksi, sekarang, { hanyaJikaBerbeda = false } = {}) {
  return hitungKoleksi(storePartai).then((jumlah) => baca(storeKoleksi, KOLEKSI_VARIAN).then((lama) => {
    if (!hanyaJikaBerbeda || !lama || lama.jumlahPartai !== jumlah) storeKoleksi.put(koleksiVarian(lama, jumlah, sekarang));
  }));
}

function identitasNativeBertabrakan(lama, baru) {
  return Boolean(lama && (!lama.variant || ((lama.legacyId || baru.legacyId) && lama.legacyId !== baru.legacyId)));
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
        if (identitasNativeBertabrakan(lama, row)) return null;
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
        if (identitasNativeBertabrakan(lama, row)) throw new Error("ID partai Variants bertabrakan");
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

/** Baca native persis dahulu; alias hanya dipakai bila asal legacy terbukti. */
export async function ambilPartaiVarianNative(id, { mentah = false } = {}) {
  const nilai = idMentah(id);
  if (!nilai) return undefined;
  const db = await bukaDB();
  const target = mentah ? idTargetMigrasiVarian(nilai) : idPartaiVarianLama(nilai);
  const pilih = (rows, jurnal) => {
    const row = rows.get(nilai);
    if (!mentah && row?.variant && !row.deleted && !barisTerhapus(row, jurnal)) return partaiVarianKeGameRow(row);
    const alias = target !== nilai ? rows.get(target) : undefined;
    const cocok = (item) => aliasPartaiVarianCocok(item, nilai, jurnal.get(nilai)) && !barisTerhapus(item, jurnal);
    if (mentah && cocok(row) && cocok(alias)) return undefined;
    if (mentah && cocok(row)) return partaiVarianKeGameRow(row);
    if (cocok(alias)) return partaiVarianKeGameRow(alias);
    return undefined;
  };
  if (!db) return pilih(new Map([[nilai, memoriPartai.get(nilai)], ...(target !== nilai ? [[target, memoriPartai.get(target)]] : [])]), memoriMigrasiVarian);
  return new Promise((resolve, reject) => {
    try {
      const tx = db.transaction([STORE_PARTAI, STORE_MIGRASI_VARIAN], "readonly");
      const partai = tx.objectStore(STORE_PARTAI);
      const jurnal = tx.objectStore(STORE_MIGRASI_VARIAN);
      const langsung = partai.get(nilai);
      let alias = null;
      langsung.onsuccess = () => {
        if (target !== nilai && (mentah || !langsung.result)) alias = partai.get(target);
      };
      const checkpoint = jurnal.get(nilai);
      const decoded = idLamaPartaiVarian(nilai);
      const checkpointAlias = decoded && decoded !== nilai ? jurnal.get(decoded) : null;
      tx.oncomplete = () => {
        const peta = new Map([[nilai, checkpoint.result]]);
        if (checkpointAlias) peta.set(decoded, checkpointAlias.result);
        const rows = new Map([[nilai, langsung.result]]);
        if (alias) rows.set(target, alias.result);
        resolve(pilih(rows, peta));
      };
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
  if (!db) return [...memoriPartai.values()].filter((p) => p.variant && !p.deleted && !barisTerhapus(p, memoriMigrasiVarian)).map(partaiVarianKeGameRow).filter(Boolean);
  return new Promise((resolve, reject) => {
    try {
      const tx = db.transaction([STORE_PARTAI, STORE_MIGRASI_VARIAN], "readonly");
      const jurnal = tx.objectStore(STORE_MIGRASI_VARIAN).getAll();
      const req = tx.objectStore(STORE_PARTAI).index("koleksiWaktu").openCursor(IDBKeyRange.bound([KOLEKSI_VARIAN, -Infinity], [KOLEKSI_VARIAN, Infinity]));
      const baris = [];
      req.onsuccess = () => {
        const cursor = req.result;
        if (!cursor) return;
        baris.push(cursor.value);
        cursor.continue();
      };
      tx.oncomplete = () => {
        const peta = new Map((jurnal.result ?? []).filter((j) => j?.id).map((j) => [j.id, j]));
        resolve(baris.filter((row) => !barisTerhapus(row, peta)).map(partaiVarianKeGameRow).filter(Boolean));
      };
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

async function bacaLegacyMentah(id) {
  if (!id) return undefined;
  const row = await bacaLegacy((store) => store.get(id));
  return row?.variant && !row.deleted ? row : undefined;
}

/** `mentah` dipakai saat pemanggil sudah tahu ID berasal persis dari basis lama. */
export async function bacaPartaiVarianLama(id, { mentah = false } = {}) {
  const nilai = idMentah(id);
  if (!nilai) return undefined;
  if (mentah) return bacaLegacyMentah(nilai);
  if (nilai.startsWith(AWALAN_ALIAS_TAMPILAN)) {
    const exact = await bacaLegacyMentah(nilai);
    if (exact) return exact;
    const match = /^\d+:(.*)$/.exec(nilai.slice(AWALAN_ALIAS_TAMPILAN.length));
    if (!match) return undefined;
    try { return await bacaLegacyMentah(decodeURIComponent(match[1])); } catch { return undefined; }
  }
  const decoded = idLamaPartaiVarian(nilai);
  if (decoded && decoded !== nilai) {
    const [exact, alias] = await Promise.all([bacaLegacyMentah(nilai), bacaLegacyMentah(decoded)]);
    if (exact && alias && exact.id !== alias.id) return undefined;
    return exact ?? alias;
  }
  return bacaLegacyMentah(nilai);
}

export async function daftarPartaiVarianLama() {
  const rows = await bacaLegacy((store) => store.getAll());
  return Array.isArray(rows) ? rows.filter((row) => row?.variant && !row.deleted) : [];
}

/** ID native dahulu; fallback lama hanya baca, dan tombstone selalu menang. */
export async function ambilPartaiVarian(id, { mentah = false } = {}) {
  const native = await ambilPartaiVarianNative(id, { mentah });
  if (native) return native;
  const nilai = idMentah(id);
  if (!nilai) return undefined;
  const row = await bacaPartaiVarianLama(nilai, { mentah });
  if (!row) return undefined;
  const jurnal = await bacaJurnalMigrasiVarian(row.id);
  if (jurnalTerhapus(jurnal)) return undefined;
  return partaiVarianKeGameRow(row);
}

function urutkanJson(nilai) {
  if (Array.isArray(nilai)) return nilai.map(urutkanJson);
  if (nilai && typeof nilai === "object") return Object.fromEntries(Object.keys(nilai).sort().map((k) => [k, urutkanJson(nilai[k])]));
  return nilai;
}

export function sidikPartaiVarian(row) {
  return `v1:${hashPgn(JSON.stringify(urutkanJson(row)))}`;
}

/** Isi partai yang menentukan identitas; review dan updatedAt boleh berubah. */
function sidikIdentitasPartaiVarian(row) {
  const normal = normalisasiPartaiVarian(row, { id: "identitas", legacyId: idMentah(row?.legacyId) || idMentah(row?.id) });
  if (normal.galat) return "";
  const p = normal.partai;
  const data = {
    source: p.source, pgn: p.pgn, whiteName: p.whiteName, blackName: p.blackName, whiteElo: p.whiteElo, blackElo: p.blackElo,
    result: p.result, resultPgn: p.resultPgn, timestamp: p.timestamp, tanggalPgn: p.tanggalPgn, timeClass: p.timeClass,
    event: p.event, site: p.site, url: p.url, variant: p.variant, startFen: p.startFen, variantMoves: p.variantMoves,
    variantSans: p.variantSans, plyCount: p.plyCount, timeControl: p.timeControl, userColor: p.userColor, botId: p.botId,
    termination: p.termination, externalId: p.externalId,
  };
  return `identitas:${hashPgn(JSON.stringify(urutkanJson(data)))}`;
}

function targetJurnal(id, jurnal) {
  const tercatat = idMentah(jurnal?.targetId);
  return jurnal?.legacyId === id && tercatat.startsWith(AWALAN_ID_VARIAN_LAMA) ? tercatat : "";
}

function targetKandidat(id, jurnal) {
  const utama = idTargetMigrasiVarian(id);
  if (!utama) return [];
  const kompat = idPartaiVarianLama(id);
  const tercatat = targetJurnal(id, jurnal);
  return [...new Set([utama, ...(tercatat ? [tercatat] : []), ...(kompat !== utama ? [kompat] : [])].filter(Boolean))];
}

function nativeCocok(row, id, fingerprint, identitas, jurnal, targetId) {
  if (!row?.variant || row.deleted || (row.koleksiId && row.koleksiId !== KOLEKSI_VARIAN)) return false;
  const pemilik = row.legacyId === id || (!row.legacyId && jurnal?.legacyId === id && jurnal.targetId === targetId && jurnal.fingerprint === row.fingerprint);
  if (!pemilik) return false;
  if (row.fingerprint === fingerprint) return true;
  return Boolean(identitas && jurnal?.fingerprint === row.fingerprint && sidikIdentitasPartaiVarian(row) === identitas);
}

function nativeHilang(row, id) {
  return !row || Boolean(row.deleted && row.legacyId === id);
}

function alasanNative(row, id) {
  return row?.legacyId && row.legacyId !== id ? "idAmbigu" : "nativeBerbeda";
}

function evaluasiNative(id, fingerprint, identitas, jurnal, native) {
  const utama = idTargetMigrasiVarian(id);
  const target = targetKandidat(id, jurnal);
  const cocok = target.filter((kunci) => nativeCocok(native.get(kunci), id, fingerprint, identitas, jurnal, kunci));
  const rowUtama = native.get(utama);
  if (cocok.length > 1) return { status: "konflik", targetId: utama, alasan: "idAmbigu" };
  if (cocok.length === 1) {
    if (cocok[0] !== utama && rowUtama?.legacyId === id && !nativeHilang(rowUtama, id)) return { status: "konflik", targetId: utama, alasan: "nativeBerbeda" };
    return { status: "sudah", targetId: cocok[0], row: native.get(cocok[0]), perbaruiFingerprint: native.get(cocok[0]).fingerprint !== fingerprint };
  }
  if (!nativeHilang(rowUtama, id)) return { status: "konflik", targetId: utama, alasan: alasanNative(rowUtama, id) };
  const tercatat = jurnal?.legacyId === id && target.includes(jurnal.targetId) ? jurnal.targetId : "";
  if (tercatat && tercatat !== utama && !nativeHilang(native.get(tercatat), id)) {
    return { status: "konflik", targetId: tercatat, alasan: alasanNative(native.get(tercatat), id) };
  }
  const berubah = target.find((kunci) => {
    const row = native.get(kunci);
    return row?.legacyId === id && !nativeHilang(row, id) && row.fingerprint !== fingerprint;
  });
  if (berubah) return { status: "konflik", targetId: berubah, alasan: "nativeBerbeda" };
  return { status: "siap", targetId: utama };
}

function statusKandidat(jurnal, fingerprint, evaluasi) {
  if (jurnalTerhapus(jurnal)) return "terhapus";
  if (evaluasi.status !== "siap") return evaluasi.status;
  if (jurnal?.status === "gagal" && jurnal.fingerprint === fingerprint) return "gagal";
  return "siap";
}

async function bacaNativeKandidat(target) {
  const unik = [...new Set(target.filter(Boolean))];
  const db = await bukaDB();
  if (!db) return new Map(unik.map((id) => [id, memoriPartai.get(id) ?? null]));
  return new Promise((resolve, reject) => {
    try {
      const tx = db.transaction([STORE_PARTAI], "readonly");
      const store = tx.objectStore(STORE_PARTAI);
      const hasil = new Map();
      for (const id of unik) {
        const req = store.get(id);
        req.onsuccess = () => hasil.set(id, req.result ?? null);
      }
      tx.oncomplete = () => resolve(hasil);
      tx.onabort = () => reject(tx.error ?? new Error("Gagal membaca partai Variants"));
    } catch (error) { reject(error); }
  });
}

/** Pratinjau eksplisit; tidak menyalin atau mengubah basis lama/native. */
export async function pratinjauMigrasiVarian({ signal } = {}) {
  pastikanTidakDibatalkan(signal);
  const rows = await daftarPartaiVarianLama();
  pastikanTidakDibatalkan(signal);
  const jurnal = await bacaJurnalMigrasiVarian();
  const peta = new Map(jurnal.filter((j) => j?.id && j.id !== ID_STATUS_MIGRASI_VARIAN).map((j) => [j.id, j]));
  const target = rows.flatMap((row) => targetKandidat(idMentah(row.id), peta.get(idMentah(row.id))));
  const native = await bacaNativeKandidat(target);
  return rows.map((row) => {
    const id = idMentah(row.id);
    const checkpoint = peta.get(id);
    const fingerprint = sidikPartaiVarian(row);
    const identitas = sidikIdentitasPartaiVarian(row);
    const evaluasi = evaluasiNative(id, fingerprint, identitas, checkpoint, native);
    const normal = normalisasiPartaiVarian(row, { id: evaluasi.targetId, legacyId: id });
    const status = jurnalTerhapus(checkpoint) ? "terhapus" : normal.galat ? "invalid" : statusKandidat(checkpoint, fingerprint, evaluasi);
    const alasan = status === "terhapus" ? undefined : normal.galat || (status === "konflik" ? evaluasi.alasan : undefined);
    const targetId = status === "terhapus" ? targetJurnal(id, checkpoint) || evaluasi.targetId : evaluasi.targetId;
    return {
      id, targetId, variant: normal.partai?.variant?.id ?? teks(row.variant),
      white: row.white ?? "", black: row.black ?? "", date: waktu(row.date) ?? 0,
      fingerprint, status, ...(alasan ? { alasan } : {}),
    };
  });
}

function tombstone(lama, row, legacyId = legacyIdBaris(row), sekarang = Date.now()) {
  if (!legacyId) return null;
  return {
    ...(lama && typeof lama === "object" && !Array.isArray(lama) ? lama : {}),
    id: legacyId, legacyId, targetId: idMentah(row?.id) || idTargetMigrasiVarian(legacyId),
    ...(row?.fingerprint ? { fingerprint: row.fingerprint } : {}),
    status: "terhapus", deleted: true, updatedAt: sekarang,
  };
}

/** Dipanggil di transaksi native yang juga menghapus baris/koleksi. */
export function tandaiTombstoneVarian(store, row) {
  if (!store || !row?.variant) return;
  const eksplisit = legacyIdBaris(row);
  const legacyId = eksplisit || idLamaPartaiVarian(row.id);
  if (!legacyId) return;
  const req = store.get(legacyId);
  req.onsuccess = () => {
    const checkpoint = req.result;
    if (!eksplisit && !(row.fingerprint && checkpoint?.legacyId === legacyId && checkpoint.targetId === row.id && checkpoint.fingerprint === row.fingerprint)) return;
    const nilai = tombstone(checkpoint, row, legacyId);
    if (nilai) store.put(nilai);
  };
}

function checkpointSama(lama, data) {
  return lama && typeof lama === "object" && !Array.isArray(lama) && !jurnalTerhapus(lama) &&
    ["id", "legacyId", "targetId", "fingerprint", "status", "alasan"].every((kunci) => lama[kunci] === data[kunci]);
}

function tulisCheckpoint(store, lama, data) {
  if (checkpointSama(lama, data)) return;
  store.put({ ...data, updatedAt: Date.now() });
}

function catatJurnal(tx, raw, normal, fingerprint, signal) {
  const partai = tx.objectStore(STORE_PARTAI);
  const koleksi = tx.objectStore(STORE_KOLEKSI);
  const jurnal = tx.objectStore(STORE_MIGRASI_VARIAN);
  const id = idMentah(raw.id);
  const targetId = idTargetMigrasiVarian(id);
  return baca(jurnal, id).then(async (lama) => {
    if (jurnalTerhapus(lama)) return { id, targetId: targetJurnal(id, lama) || targetId, status: "terhapus" };
    if (normal.galat) {
      tulisCheckpoint(jurnal, lama, { id, legacyId: id, targetId, fingerprint, status: "gagal", alasan: normal.galat });
      return { id, targetId, status: "invalid", alasan: normal.galat };
    }
    const target = targetKandidat(id, lama);
    const rows = await Promise.all(target.map(async (kunci) => [kunci, await baca(partai, kunci)]));
    const evaluasi = evaluasiNative(id, fingerprint, sidikIdentitasPartaiVarian(raw), lama, new Map(rows));
    if (evaluasi.status === "konflik") {
      tulisCheckpoint(jurnal, lama, { id, legacyId: id, targetId: evaluasi.targetId, fingerprint, status: "konflik", alasan: evaluasi.alasan });
      return { id, targetId: evaluasi.targetId, status: "konflik", alasan: evaluasi.alasan };
    }
    if (evaluasi.status === "sudah") {
      if (evaluasi.perbaruiFingerprint) partai.put({ ...evaluasi.row, fingerprint });
      tulisCheckpoint(jurnal, lama, { id, legacyId: id, targetId: evaluasi.targetId, fingerprint, status: "selesai" });
      if (evaluasi.row?.koleksiId === KOLEKSI_VARIAN) await tulisKoleksi(partai, koleksi, Date.now(), { hanyaJikaBerbeda: true });
      return { id, targetId: evaluasi.targetId, status: "sudah" };
    }
    partai.put({ ...normal.partai, id: targetId, fingerprint, legacyId: id, disimpanPada: Date.now() });
    tulisCheckpoint(jurnal, lama, { id, legacyId: id, targetId, fingerprint, status: "selesai" });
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
    const dipilih = Array.isArray(ids) ? [...new Set(ids.map(idMentah).filter(Boolean))] : null;
    const petaRows = dipilih ? new Map(rows.map((row) => [idMentah(row.id), row])) : null;
    const kandidat = dipilih ? dipilih.map((id) => petaRows.get(id)).filter(Boolean) : rows;
    const hasil = [];
    let dibatalkan = false;
    for (const raw of kandidat) {
      if (signal?.aborted) { dibatalkan = true; break; }
      const id = idMentah(raw.id);
      const targetId = idTargetMigrasiVarian(id);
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
              const store = tx.objectStore(STORE_MIGRASI_VARIAN);
              const req = store.get(id);
              req.onsuccess = () => {
                if (jurnalTerhapus(req.result)) return;
                if (req.result?.status === "selesai" && req.result.fingerprint === fingerprint && req.result.legacyId === id) return;
                store.put({ id, legacyId: id, targetId, fingerprint, status: "gagal", alasan: "penyimpanan", updatedAt: Date.now() });
              };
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
