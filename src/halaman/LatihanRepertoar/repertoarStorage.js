// Adaptasi penyimpanan lokal ChessClub, MIT © 2025–2026 Delta-Polder-Indonesia.
import { Chess } from "chess.js";

// Satu snapshot kartu + tombstone di kedua penyimpanan mencegah hapus parsial.
export const DATABASE = "maestro-repertoar-v1";
export const KUNCI_CERMIN = "maestro.repertoar.v1";
const kosong = () => ({ versi: 1, kartu: [], repertoar: [], hapus: {} });
let database;
let antrean = Promise.resolve();
const stempel = (k) => Math.max(Number(k?.diperbarui) || 0, Number(k?.lastReviewedAt) || 0, Number(k?.createdAt) || 0);
export function kartuSah(k) {
  const bentuk = k && typeof k.lineId === "string" && typeof k.id === "string" && k.id === `${k.lineId}:${k.ply}` && Number.isInteger(k.ply) && k.ply >= 0 && ["w", "b"].includes(k.warna) && typeof k.fen === "string" && k.fen.split(" ").length === 6 && /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(k.expectedUci) && Number.isFinite(k.dueAt) && Number.isFinite(k.intervalMs) && k.intervalMs >= 0;
  if (!bentuk || typeof k.nama !== "string" || typeof k.eco !== "string") return false;
  try {
    const game = new Chess(k.fen);
    if (game.turn() !== k.warna) return false;
    return Boolean(game.move({ from: k.expectedUci.slice(0, 2), to: k.expectedUci.slice(2, 4), ...(k.expectedUci[4] ? { promotion: k.expectedUci[4] } : {}) }));
  } catch { return false; }
}
export function gabungKartu(...sumber) {
  const peta = new Map();
  for (const daftar of sumber) for (const k of Array.isArray(daftar) ? daftar : []) {
    if (!kartuSah(k)) continue;
    if (!peta.has(k.id) || stempel(k) >= stempel(peta.get(k.id))) peta.set(k.id, k);
  }
  return [...peta.values()];
}
export function repertoarSah(r) {
  return Boolean(r && typeof r.id === "string" && /^repertoar:[a-zA-Z0-9-]+$/.test(r.id)
    && typeof r.nama === "string" && r.nama.trim().length > 0 && r.nama.length <= 100
    && ["w", "b"].includes(r.warna) && Number.isFinite(r.createdAt) && r.createdAt > 0);
}
function gabungRepertoar(...sumber) {
  const hasil = new Map();
  for (const daftar of sumber) for (const r of Array.isArray(daftar) ? daftar : []) {
    if (repertoarSah(r) && (!hasil.has(r.id) || r.createdAt >= hasil.get(r.id).createdAt)) {
      hasil.set(r.id, { id: r.id, nama: r.nama.trim(), warna: r.warna, createdAt: r.createdAt });
    }
  }
  return [...hasil.values()];
}
function rapikan(s) {
  const hapus = {};
  if (s?.hapus && typeof s.hapus === "object") for (const [id, n] of Object.entries(s.hapus)) if (Number.isFinite(n) && n >= 0) Object.defineProperty(hapus, id, { value: n, enumerable: true, writable: true, configurable: true });
  return { versi: 1, kartu: gabungKartu(s?.kartu), repertoar: gabungRepertoar(s?.repertoar), hapus };
}
function gabung(a, b) {
  a = rapikan(a); b = rapikan(b);
  const hapus = { ...a.hapus };
  for (const [id, n] of Object.entries(b.hapus)) Object.defineProperty(hapus, id, { value: Math.max(n, hapus[id] || 0), enumerable: true, writable: true, configurable: true });
  return { versi: 1, hapus, repertoar: gabungRepertoar(a.repertoar, b.repertoar).filter((r) => !Object.hasOwn(hapus, r.id) || r.createdAt > hapus[r.id]), kartu: gabungKartu(a.kartu, b.kartu).filter((k) => !Object.hasOwn(hapus, k.lineId) || stempel(k) > hapus[k.lineId]) };
}
function bacaLokal() {
  try { return rapikan(JSON.parse(globalThis.localStorage?.getItem(KUNCI_CERMIN) ?? "null")); } catch { return kosong(); }
}
function tulisLokal(s) {
  try { if (!globalThis.localStorage) return false; globalThis.localStorage.setItem(KUNCI_CERMIN, JSON.stringify(s)); return true; } catch { return false; }
}
async function buka() {
  if (typeof indexedDB === "undefined") return null;
  if (!database) database = new Promise((resolve, reject) => {
    const req = indexedDB.open(DATABASE, 1);
    req.onupgradeneeded = () => req.result.createObjectStore("snapshot");
    req.onsuccess = () => { const db = req.result; db.onversionchange = () => { db.close(); database = null; }; resolve(db); };
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error("blocked"));
  }).catch(() => { database = null; return null; });
  return database;
}
async function bacaDb(db) {
  if (!db) return kosong();
  return new Promise((resolve) => {
    try {
      const req = db.transaction("snapshot").objectStore("snapshot").get("data");
      req.onsuccess = () => resolve(rapikan(req.result)); req.onerror = () => resolve(kosong());
    } catch { resolve(kosong()); }
  });
}
async function tulisDb(db, s) {
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction("snapshot", "readwrite"); tx.objectStore("snapshot").put(s, "data");
      tx.oncomplete = () => resolve(true); tx.onerror = tx.onabort = () => resolve(false);
    } catch { resolve(false); }
  });
}
// Web Locks serialise writers across tabs when supported; queue also covers tests.
function exclusif(fn) {
  const executer = () => globalThis.navigator?.locks?.request ? navigator.locks.request(DATABASE, fn) : fn();
  const resultat = antrean.then(executer, executer); antrean = resultat.catch(() => {}); return resultat;
}
export function bacaKartuRepertoar() {
  return exclusif(async () => {
    const db = await buka(); const hasil = gabung(await bacaDb(db), bacaLokal());
    // Pembacaan tidak menulis agar statistik dan katalog tetap read-only.
    return hasil.kartu;
  });
}
export function simpanKartuRepertoar(baru) {
  return exclusif(async () => {
    if (!Array.isArray(baru) || baru.some((k) => !kartuSah(k))) return false;
    const db = await buka(); const lama = gabung(await bacaDb(db), bacaLokal());
    const hasil = gabung(lama, { kartu: baru });
    const lokal = tulisLokal(hasil); const idb = await tulisDb(db, hasil);
    return lokal || idb;
  });
}
export function hapusJalurRepertoar(lineId, sekarang = Date.now()) {
  return exclusif(async () => {
    if (!lineId || typeof lineId !== "string") return false;
    const db = await buka(); const lama = gabung(await bacaDb(db), bacaLokal());
    const stamp = Math.max(sekarang, ...lama.kartu.filter((k) => k.lineId === lineId).map(stempel), ...lama.repertoar.filter((r) => r.id === lineId).map((r) => r.createdAt));
    const hasil = gabung(lama, { hapus: { [lineId]: stamp } });
    const lokal = tulisLokal(hasil); const idb = await tulisDb(db, hasil);
    return lokal || idb;
  });
}

/** Hapus repertoar BESERTA jalur miliknya: metadata di-tombstone dan setiap
 *  lineId yang kartunya dimiliki repertoar ikut di-tombstone (stempel = saat
 *  hapus), sehingga tidak ada kartu yatim dengan repertoarId menggantung.
 *  Penambahan ulang jalur yang sama di kemudian hari tetap bisa — kartu baru
 *  berstempel lebih baru daripada tombstone. */
export function hapusRepertoar(id, sekarang = Date.now()) {
  return exclusif(async () => {
    if (!id || typeof id !== "string") return false;
    const db = await buka();
    const lama = gabung(await bacaDb(db), bacaLokal());
    const milik = lama.kartu.filter((k) => k.repertoarId === id);
    const stamp = Math.max(
      sekarang,
      ...milik.map(stempel),
      ...lama.repertoar.filter((r) => r.id === id).map((r) => r.createdAt),
    );
    const hapus = { [id]: stamp };
    for (const k of milik) if (!Object.hasOwn(hapus, k.lineId)) hapus[k.lineId] = stamp;
    const hasil = gabung(lama, { hapus });
    const lokal = tulisLokal(hasil);
    const idb = await tulisDb(db, hasil);
    return lokal || idb;
  });
}

/** Pembacaan bersama tanpa menulis, snapshot lama tanpa metadata tetap sah. */
export function bacaKoleksiRepertoar() {
  return exclusif(async () => {
    const db = await buka(); const hasil = gabung(await bacaDb(db), bacaLokal());
    return { kartu: hasil.kartu, repertoar: hasil.repertoar };
  });
}
export function simpanRepertoarKosong(baru) {
  return exclusif(async () => {
    if (!repertoarSah(baru)) return false;
    const db = await buka(); const lama = gabung(await bacaDb(db), bacaLokal());
    const hasil = gabung(lama, { repertoar: [baru] });
    const lokal = tulisLokal(hasil); const idb = await tulisDb(db, hasil);
    return lokal || idb;
  });
}
