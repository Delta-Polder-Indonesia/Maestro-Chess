/**
 * Statistik pembukaan dari Lichess Opening Explorer (endpoint publik
 * explorer.lichess.ovh): `lichess` untuk seluruh partai lichess.org
 * (mendukung filter kecepatan & rating) dan `masters` untuk partai
 * over-the-board elite (filter tidak berlaku).
 *
 * Akses anonim dicoba bila token kosong. Kebutuhan autentikasi mengikuti
 * respons server, bukan asumsi tanggal. Token opsional hanya dikirim ke host
 * Explorer; hasil terautentikasi tidak dibagi melalui cache modul.
 *
 * Permintaan dikirim langsung dari peramban — pola yang sama dengan panggilan
 * API Lichess lain di aplikasi — sehingga memuat memerlukan internet dan CORS
 * lichess.org. CSP: `https://explorer.lichess.ovh` harus ada di `connect-src`
 * (vercel.json). Hasil di-cache di modul (in-memory, dibagi antar pemakaian
 * selama kunjungan); kegagalan tidak di-cache agar bisa dicoba lagi.
 */
import { Chess } from "chess.js";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const AWAL = { status: "kosong", galat: "", data: null, daftar: [] };
const cache = new Map();
const CACHE_MAKS = 30;
const CACHE_UMUR = 5 * 60 * 1000;

export const SUMBER_LICHESS = ["lichessAll", "lichessMasters"];
export const KECEPATAN_LICHESS = ["", "bullet", "blitz", "rapid", "classical", "correspondence"];
export const RATING_LICHESS = ["", "0", "1000", "1200", "1400", "1600", "1800", "2000", "2200", "2500"];

/** Bangun URL Opening Explorer untuk FEN aktif (ekspor untuk tes). */
export function buatUrlExplorer(sumber, fen, kecepatan = "", rating = "") {
  if (!SUMBER_LICHESS.includes(sumber)) throw new Error("filterInvalid");
  if (sumber === "lichessAll" && (!KECEPATAN_LICHESS.includes(kecepatan) || !RATING_LICHESS.includes(rating))) throw new Error("filterInvalid");
  const params = new URLSearchParams();
  params.set("fen", String(fen));
  params.set("moves", "50");
  if (sumber === "lichessMasters") {
    params.set("topGames", "15");
    params.set("recentGames", "0");
    return `https://explorer.lichess.ovh/masters?${params}`;
  }
  if (kecepatan) params.set("speeds", kecepatan);
  if (rating) params.set("ratings", rating);
  // Batas maksimum endpoint /lichess: recentGames <= 4 (lihat spec lichess-org/api).
  params.set("topGames", "0");
  params.set("recentGames", "4");
  return `https://explorer.lichess.ovh/lichess?${params}`;
}

function petakanPermainan(p, masters) {
  const putih = p?.white ?? {};
  const hitam = p?.black ?? {};
  const hasil = p?.winner === "white" ? "1-0" : p?.winner === "black" ? "0-1" : p?.winner === "draw" || p?.winner == null ? "1/2-1/2" : "*";
  return {
    id: String(p?.id ?? ""),
    putih: putih?.name ?? "?",
    hitam: hitam?.name ?? "?",
    putihElo: Number(putih?.rating) || 0,
    hitamElo: Number(hitam?.rating) || 0,
    tanggal: String(p?.month ?? p?.year ?? "?"),
    hasil,
    masters,
  };
}

/** Normalisasi respons Opening Explorer ke bentuk yang dipakai UI (ekspor untuk tes). */
export function normalisasiExplorer(json, sumber, fen) {
  const hitungan = (o) => o && [o.white, o.draws, o.black].every((v) => Number.isSafeInteger(v) && v >= 0) && Number.isSafeInteger(o.white + o.draws + o.black);
  if (!hitungan(json) || !Array.isArray(json.moves) || json.moves.some((m) => !hitungan(m) || typeof m.san !== "string" || !m.san || typeof m.uci !== "string" || !/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(m.uci))) throw new Error("responsInvalid");
  for (const key of ["topGames", "recentGames"]) {
    if (json[key] != null && (!Array.isArray(json[key]) || json[key].some((p) => !p || typeof p.id !== "string" || !/^[a-zA-Z0-9]+$/.test(p.id)))) throw new Error("responsInvalid");
  }
  const ucis = new Set(json.moves.map((m) => m.uci));
  if (ucis.size !== json.moves.length || json.moves.some((m) => m.white > json.white || m.draws > json.draws || m.black > json.black)) throw new Error("responsInvalid");
  if (json.opening != null && (typeof json.opening.name !== "string" || typeof json.opening.eco !== "string")) throw new Error("responsInvalid");
  for (const p of [...(json.topGames ?? []), ...(json.recentGames ?? [])]) {
    if (![undefined, null, "white", "black", "draw"].includes(p.winner) || [p.white, p.black].some((v) => v != null && (typeof v !== "object" || (v.name != null && typeof v.name !== "string")))) throw new Error("responsInvalid");
  }
  if (fen) {
    for (const m of json.moves) {
      const game = new Chess(fen);
      let hasil;
      try { hasil = game.move(m.san); } catch { throw new Error("responsInvalid"); }
      if (`${hasil.from}${hasil.to}${hasil.promotion ?? ""}` !== m.uci) throw new Error("responsInvalid");
    }
  }
  const masters = sumber === "lichessMasters";
  const mentahLangkah = Array.isArray(json?.moves) ? json.moves : [];
  const langkah = mentahLangkah
    .map((l) => {
      const putih = Number(l?.white) || 0;
      const hitam = Number(l?.black) || 0;
      const seri = Number(l?.draws) || 0;
      return {
        san: String(l?.san ?? ""),
        uci: String(l?.uci ?? ""),
        total: putih + seri + hitam,
        putih,
        seri,
        hitam,
        rata: Number.isFinite(l?.averageRating) ? l.averageRating : null,
      };
    })
    .filter((l) => l.san)
    .sort((a, b) => b.total - a.total);
  const putih = Number(json?.white) || 0;
  const hitam = Number(json?.black) || 0;
  const seri = Number(json?.draws) || 0;
  const mentahPartai = masters
    ? (Array.isArray(json?.topGames) ? json.topGames : [])
    : (Array.isArray(json?.recentGames) ? json.recentGames : []);
  const daftar = mentahPartai.map((p) => petakanPermainan(p, masters)).filter((p) => p.id);
  return {
    total: putih + seri + hitam,
    putih,
    seri,
    hitam,
    langkah,
    daftar,
    opening: json?.opening?.name ? { eco: json.opening.eco ?? "", nama: json.opening.name } : null,
  };
}

/** Query identity gates render as well as async completion (including cache hits).
 * Abort is best-effort: a disposed request may never write state OR cache.
 */
export function useDatabaseLichess({ aktif, sumber, fen, kecepatan = "", rating = "", token = "" }) {
  const [state, setState] = useState(AWAL);
  const [percobaan, setPercobaan] = useState(0);
  const percobaanTerakhir = useRef(0);
  const tokenBersih = String(token ?? "").trim();
  const masters = sumber === "lichessMasters";
  const speed = masters ? "" : kecepatan;
  const bucket = masters ? "" : rating;
  const identitas = useMemo(() => ({ aktif: Boolean(aktif && fen && SUMBER_LICHESS.includes(sumber)), sumber, fen, speed, bucket, tokenBersih, percobaan }), [aktif, sumber, fen, speed, bucket, tokenBersih, percobaan]);
  const cobaUlang = useCallback(() => setPercobaan((n) => n + 1), []);
  useEffect(() => {
    if (!identitas.aktif) { setState(AWAL); return undefined; }
    const paksa = percobaanTerakhir.current !== percobaan;
    percobaanTerakhir.current = percobaan;
    let hidup = true;
    const kontrol = new AbortController();
    setState({ ...AWAL, identitas, status: "cari" });
    (async () => {
      try {
        const url = buatUrlExplorer(sumber, fen, speed, bucket);
        const tersimpan = !tokenBersih && !paksa ? cache.get(url) : null;
        if (tersimpan && Date.now() - tersimpan.waktu < CACHE_UMUR) {
          setState({ ...tersimpan.state, identitas });
          return;
        }
        const headers = { Accept: "application/json" };
        if (tokenBersih) headers.Authorization = `Bearer ${tokenBersih}`;
        const res = await fetch(url, { signal: kontrol.signal, headers });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        let json;
        try { json = await res.json(); } catch { throw new Error("responsInvalid"); }
        if (!hidup) return;
        const data = normalisasiExplorer(json, sumber, fen);
        const selesai = { status: "siap", galat: "", data, daftar: data.daftar };
        if (!hidup) return;
        if (!tokenBersih) {
          cache.delete(url);
          cache.set(url, { waktu: Date.now(), state: selesai });
          if (cache.size > CACHE_MAKS) cache.delete(cache.keys().next().value);
        }
        setState({ ...selesai, identitas });
      } catch (error) {
        if (!hidup) return;
        const pesan = String(error?.message ?? "");
        const galat = /^(HTTP \d{3}|responsInvalid|filterInvalid)$/.test(pesan) ? pesan : "jaringanGagal";
        setState({ ...AWAL, identitas, status: "galat", galat });
      }
    })();
    return () => { hidup = false; kontrol.abort(); };
  }, [identitas, sumber, fen, speed, bucket, tokenBersih, percobaan]);
  const tampilan = !identitas.aktif ? AWAL : state.identitas === identitas ? state : { ...AWAL, status: "cari" };
  return { status: tampilan.status, galat: tampilan.galat, data: tampilan.data, daftar: tampilan.daftar, cobaUlang };
}
