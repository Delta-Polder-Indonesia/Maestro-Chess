import { Chess, DEFAULT_POSITION } from "chess.js";
import { readJson, removeKey, writeJson } from "../../lib/penyimpananLokal.ts";
import { cocokkanPembukaan } from "../PapanAnalisis/database/pembukaan.js";
import { takebackPlies } from "../../modul/permainan/takeback.ts";

export const FEN_AWAL = DEFAULT_POSITION;
export const MAIA = "maia";
export const ENGINE_AWAL = "stockfish-16.1-lite";
export const PALET_MAIN = { white: "#dee3e6", black: "#8ca2ad", highlight: "#6893b8" };

const WAKTU = ["timeMode", "time", "timeUnit", "increment", "incrementUnit"];
const ANGKA = ["time", "increment", "limitValue", "threads", "hash"];
const TEKS = ["name", "engine", "timeMode", "timeUnit", "incrementUnit", "limitMode"];
const BATAS = { depth: 24, nodes: 1000000, time: 1000 };

export function pemainBawaan(type = "human") {
  return { type, name: "Player", engine: ENGINE_AWAL, timeMode: "time", time: 3, timeUnit: "m", increment: 2, incrementUnit: "s", limitMode: "depth", limitValue: 24, threads: 2, hash: 35 };
}

export function setupBawaan() {
  // The right column is the reference's player 1: White by default. Keeping
  // Black on the left preserves Maestro's original layout and engine default.
  return { w: pemainBawaan(), b: pemainBawaan("engine"), order: ["b", "w"], color: "w", sameTime: true, openingBook: false, autoFlip: true };
}

function pemainSah(pemain) {
  if (!pemain || typeof pemain !== "object" || !["human", "engine"].includes(pemain.type)) return false;
  return TEKS.every((k) => typeof pemain[k] === "string") && ANGKA.every((k) => Number.isFinite(pemain[k]));
}

export function normalisasiSetup(nilai) {
  if (!pemainSah(nilai?.w) || !pemainSah(nilai?.b)) return setupBawaan();
  const pemain = (p) => {
    const dasar = pemainBawaan(p.type);
    return {
      ...dasar,
      name: p.name.slice(0, 60), engine: p.engine.slice(0, 60),
      timeMode: p.timeMode === "unlimited" ? "unlimited" : "time",
      time: Math.max(1, Math.min(999, p.time)), timeUnit: ["s", "m", "h"].includes(p.timeUnit) ? p.timeUnit : "m",
      increment: Math.max(0, Math.min(999, p.increment)), incrementUnit: ["s", "m"].includes(p.incrementUnit) ? p.incrementUnit : "s",
      limitMode: Object.hasOwn(BATAS, p.limitMode) ? p.limitMode : "depth", limitValue: Math.max(1, Math.min(1000000000, p.limitValue)),
      threads: p.threads === 1 ? 1 : 2, hash: Math.max(1, Math.min(100, p.hash)),
    };
  };
  const w = pemain(nilai.w), b = pemain(nilai.b);
  const order = Array.isArray(nilai.order) && nilai.order[0] === "w" && nilai.order[1] === "b" ? ["w", "b"] : ["b", "w"];
  const color = ["w", "b", "r"].includes(nilai.color) ? nilai.color : order[1];
  return { w, b, order, color, sameTime: nilai.sameTime !== false, openingBook: nilai.openingBook === true, autoFlip: nilai.autoFlip !== false };
}

export function ubahPemain(setup, warna, perubahan) {
  const nilai = { ...perubahan };
  if (nilai.timeMode === "time" && setup[warna].timeMode !== "time") {
    const { time, timeUnit, increment, incrementUnit } = pemainBawaan();
    Object.assign(nilai, { time, timeUnit, increment, incrementUnit, ...perubahan });
  }
  const berikut = { ...setup, [warna]: { ...setup[warna], ...nilai } };
  if (setup.sameTime) {
    const lawan = warna === "w" ? "b" : "w";
    for (const k of WAKTU) if (Object.hasOwn(nilai, k)) berikut[lawan] = { ...berikut[lawan], [k]: nilai[k] };
  }
  return berikut;
}

export function tukarWarna(setup) {
  const color = { w: "b", b: "r", r: "w" }[setup.color ?? setup.order?.[1] ?? "w"] ?? "b";
  // Random keeps the current columns in place; leaving it restores their
  // original color assignment. The settings themselves never change columns.
  if (color === "r") return { ...setup, color };
  return { ...setup, w: setup.b, b: setup.w, order: [...setup.order].reverse(), color };
}

export function samakanWaktu(setup, aktif) {
  if (!aktif) return { ...setup, sameTime: false };
  const [kiri, kanan] = setup.order;
  const waktu = Object.fromEntries(WAKTU.map((k) => [k, setup[kiri][k]]));
  return { ...setup, sameTime: true, [kanan]: { ...setup[kanan], ...waktu } };
}

export function pemainPartai(setup, acak = Math.random) {
  if (setup.color !== "r") return { w: { ...setup.w }, b: { ...setup.b } };
  const [kiri, kanan] = setup.order;
  const kiriPutih = acak() > 0.5;
  return { w: { ...setup[kiriPutih ? kiri : kanan] }, b: { ...setup[kiriPutih ? kanan : kiri] } };
}

export function manusiaTunggal(pemain) {
  const manusia = ["w", "b"].filter((warna) => pemain?.[warna]?.type === "human");
  return manusia.length === 1 && ["w", "b"].some((warna) => pemain[warna].type === "engine") ? manusia[0] : null;
}

export function jumlahTakeback(pemain, giliran, panjang) {
  const manusia = manusiaTunggal(pemain);
  return manusia && panjang > 0 ? Math.min(panjang, takebackPlies(giliran, manusia)) : 0;
}

export function orientasiAwal(pemain, fen = FEN_AWAL) {
  const manusia = manusiaTunggal(pemain);
  if (manusia) return manusia;
  if (pemain?.w?.type === "human" && pemain?.b?.type === "human" && pemain.autoFlip !== false) return fen.split(" ")[1] === "b" ? "b" : "w";
  return "w";
}

export function batasBawaan(mode) { return BATAS[mode] ?? BATAS.depth; }

function satuan(angka, unit) { return Math.max(0, Number(angka) || 0) * (unit === "h" ? 3600 : unit === "m" ? 60 : 1); }

export function kontrolWaktu(pemain) {
  if (pemain?.timeMode === "unlimited") return { base: 0, inc: 0 };
  return { base: satuan(pemain?.time, pemain?.timeUnit), inc: satuan(pemain?.increment, pemain?.incrementUnit) };
}

export function teksWaktu(pemain) {
  const { base, inc } = kontrolWaktu(pemain);
  return base ? `${base}+${inc}` : "-";
}

export function opsiPencarian(pemain, sisa) {
  if (pemain.timeMode === "time") return { kedalaman: null, movetime: sisa == null ? 800 : Math.max(50, Math.min(1000, Math.floor(sisa / 40))), nodes: null };
  if (pemain.limitMode === "nodes") return { kedalaman: null, movetime: null, nodes: Math.max(1, Number(pemain.limitValue) || BATAS.nodes) };
  if (pemain.limitMode === "time") return { kedalaman: null, movetime: Math.max(1, Number(pemain.limitValue) || BATAS.time), nodes: null };
  return { kedalaman: Math.max(1, Number(pemain.limitValue) || BATAS.depth), movetime: null, nodes: null };
}

export function namaPemain(pemain, engines = []) {
  if (pemain.type === "human") return pemain.name.trim() || "Player";
  if (pemain.engine === MAIA) return "Maia 3";
  return engines.find((mesin) => mesin.id === pemain.engine)?.label ?? pemain.engine;
}

export function sisiMenyerah(pemain, giliran) {
  const manusia = ["w", "b"].filter((warna) => pemain[warna].type === "human");
  return manusia.length === 1 ? manusia[0] : manusia.length === 2 ? giliran : null;
}

export function hasilMenyerah(warna) { return { result: warna === "w" ? "0-1" : "1-0", reason: "resign" }; }
export function hasilAkhir(pemain, giliran) {
  const warna = sisiMenyerah(pemain, giliran);
  return warna ? hasilMenyerah(warna) : { result: "*", reason: "aborted" };
}

export function tanggalPgn(tanggal) {
  const d = new Date(tanggal);
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
}

export function partaiPgn(fen, langkah, match, end, engines = []) {
  const c = new Chess(fen || FEN_AWAL);
  for (const san of langkah) {
    try { c.move(san); } catch { break; }
  }
  const headers = {
    Event: "Player Match", Site: "Maestro Chess", Date: tanggalPgn(match?.date ?? Date.now()), Round: "?",
    White: namaPemain(match?.w ?? pemainBawaan(), engines), Black: namaPemain(match?.b ?? pemainBawaan("engine"), engines),
    Result: end?.result ?? "*",
  };
  if (match) {
    const w = teksWaktu(match.w), b = teksWaktu(match.b);
    headers.TimeControl = w === b ? w : `${w}/${b}`;
  }
  if (end?.reason) headers.Termination = end.reason;
  for (const [key, value] of Object.entries(headers)) c.setHeader(key, value);
  if (fen && fen !== FEN_AWAL) { c.setHeader("SetUp", "1"); c.setHeader("FEN", fen); }
  const pgn = c.pgn();
  const movetext = pgn.replace(/^\[[^\n]*\]\n?/gm, "").trim();
  const escape = (value) => String(value).replace(/[\r\n]/g, " ").replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  const head = Object.entries(c.getHeaders()).map(([key, value]) => `[${key} "${escape(value)}"]`).join("\n");
  // chess.js 1.x emits just one newline before a result when there are no
  // moves; always provide the PGN header/movetext separator ourselves.
  return `${head}\n\n${movetext || headers.Result}`;
}

export function langkahBuku(garis, langkah) {
  const { lanjutan } = cocokkanPembukaan(garis, langkah);
  for (const baris of lanjutan) {
    const uci = baris.moves.split(/\s+/)[langkah.length];
    if (uci) return uci;
  }
  return null;
}

const key = (scope) => `maestro-main-catur:${scope || "mandiri"}`;
function gudang() { try { return typeof sessionStorage === "undefined" ? null : sessionStorage; } catch { return null; } }

export function jamAwal(pemain) {
  return { w: kontrolWaktu(pemain.w).base * 1000, b: kontrolWaktu(pemain.b).base * 1000 };
}

function jamSah(jam) {
  return jam && ["w", "b"].every((s) => Number.isFinite(jam[s]) && jam[s] >= 0);
}

export function bacaSesiMain(scope, storage = gudang()) {
  const data = readJson(key(scope), storage);
  if (data?.versi !== 1 || !["setup", "playing"].includes(data.phase)) return null;
  const setup = normalisasiSetup(data.setup);
  const fen = typeof data.fen === "string" ? data.fen : FEN_AWAL;
  const langkah = Array.isArray(data.moves) ? data.moves.filter((m) => typeof m === "string") : [];
  const legal = [];
  try {
    const c = new Chess(fen);
    for (const san of langkah) { try { c.move(san); legal.push(san); } catch { break; } }
  } catch { return null; }
  let match = null;
  if (data.phase === "playing" && data.match && pemainSah(data.match.w) && pemainSah(data.match.b) && typeof data.match.id === "string") {
    match = { ...data.match, w: normalisasiSetup({ w: data.match.w, b: data.match.b }).w, b: normalisasiSetup({ w: data.match.w, b: data.match.b }).b };
    if (!Number.isFinite(match.date)) match.date = Date.now();
    match.autoFlip = data.match.autoFlip !== false;
  }
  if (data.phase === "playing" && !match) return null;
  const clock = jamSah(data.clock) ? data.clock : null;
  const clocks = Array.isArray(data.clocks) ? data.clocks.slice(0, legal.length + 1).map((jam) => jamSah(jam) ? { w: jam.w, b: jam.b } : null) : [];
  return { setup, match, phase: data.phase, fen, moves: legal, clock, clocks, orientation: data.orientation === "b" ? "b" : "w" };
}

export function simpanSesiMain(scope, data, storage = gudang()) { return writeJson(key(scope), { versi: 1, ...data }, storage); }
export function hapusSesiMain(scope, storage = gudang()) { removeKey(key(scope), storage); }
