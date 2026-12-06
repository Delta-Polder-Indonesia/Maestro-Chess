import { hashPgn } from "../../lib/pgnRingan.js";
import { MULTI_PV } from "./multiPv.js";
import { langgananPenghapusanAkun } from "../koleksi/koordinasi.js";

/* Cache hanya valid untuk isi PGN, engine, kedalaman, MultiPV, dan versi
 * perhitungan yang sama. Tanpa identitas engine/PGN, jangan pakai cache. */
const cacheHasilPartai = new Map();
const VERSI_PERHITUNGAN = 1;
const AWALAN_CACHE = "maestro-anticheat-cache-v";
const KUNCI_SIMPANAN_CACHE = `${AWALAN_CACHE}7`;

export function kunciCachePartai(id, kedalaman, pgn, idEngine) {
  if (!id || typeof pgn !== "string" || !pgn.trim() || !idEngine) return null;
  return JSON.stringify([VERSI_PERHITUNGAN, String(id), kedalaman, MULTI_PV, String(idEngine), hashPgn(pgn)]);
}

function bacaSimpananCache() {
  try {
    if (typeof localStorage === "undefined") return {};
    const mentah = localStorage.getItem(KUNCI_SIMPANAN_CACHE);
    const urai = mentah ? JSON.parse(mentah) : null;
    return urai && typeof urai === "object" && !Array.isArray(urai) ? urai : {};
  } catch {
    return {};
  }
}

function tulisSimpananCache(objek) {
  try {
    if (typeof localStorage !== "undefined") localStorage.setItem(KUNCI_SIMPANAN_CACHE, JSON.stringify(objek));
  } catch { /* cache memori tetap jalan */ }
}

let cacheSudahDimuat = false;

// Cache di memori tab lain juga harus gugur ketika akun dihapus. Perubahan
// cache antartab dimuat ulang agar hasil yang lebih baru tidak tertutup salinan lama.
langgananPenghapusanAkun(() => { cacheHasilPartai.clear(); cacheSudahDimuat = false; });
if (typeof window !== "undefined" && window.addEventListener) {
  window.addEventListener("storage", (event) => {
    if (!event.key?.startsWith(AWALAN_CACHE)) return;
    cacheHasilPartai.clear();
    cacheSudahDimuat = false;
  });
}

function pastikanCacheDimuat() {
  if (cacheSudahDimuat) return;
  cacheSudahDimuat = true;
  for (const [kunci, nilai] of Object.entries(bacaSimpananCache())) {
    if (!cacheHasilPartai.has(kunci) && nilai && typeof nilai === "object") cacheHasilPartai.set(kunci, nilai);
  }
}

export function bacaCachePartai(id, kedalaman, pgn, idEngine) {
  const kunci = kunciCachePartai(id, kedalaman, pgn, idEngine);
  if (!kunci) return null;
  pastikanCacheDimuat();
  return cacheHasilPartai.get(kunci) ?? null;
}

export function simpanCachePartai(id, kedalaman, hasil, pgn, idEngine) {
  const kunci = kunciCachePartai(id, kedalaman, pgn, idEngine);
  if (!kunci || !hasil) return;
  pastikanCacheDimuat();
  cacheHasilPartai.set(kunci, hasil);
  const cermin = bacaSimpananCache();
  cermin[kunci] = hasil;
  tulisSimpananCache(cermin);
}

/** Versi lama tidak memiliki pemilik yang andal; hapus seluruh cache deteksi. */
export function bersihkanCacheAntiCheat() {
  cacheHasilPartai.clear();
  cacheSudahDimuat = true;
  try {
    if (typeof localStorage === "undefined") return true;
    const storage = localStorage;
    const kunci = new Set(Array.from({ length: 7 }, (_, i) => `${AWALAN_CACHE}${i + 1}`));
    for (let i = 0; i < storage.length; i++) {
      const nama = storage.key(i);
      if (nama?.startsWith(AWALAN_CACHE)) kunci.add(nama);
    }
    for (const nama of kunci) storage.removeItem(nama);
    return true;
  } catch {
    return false;
  }
}

export function ukuranCacheAntiCheat() {
  pastikanCacheDimuat();
  return cacheHasilPartai.size;
}
