/**
 * Statistik pembukaan dari Lichess Opening Explorer (endpoint publik
 * explorer.lichess.ovh): `lichess` untuk seluruh partai lichess.org
 * (mendukung filter kecepatan & rating) dan `masters` untuk partai
 * over-the-board elite (filter tidak berlaku).
 *
 * Sejak pertengahan 2026 endpoint explorer menolak akses anonim dengan
 * HTTP 401; setiap pemanggil harus menyertakan Personal API Token Lichess
 * (tanpa scope) sebagai `Authorization: Bearer`. Token dibuat di
 * https://lichess.org/account/oauth/token, disimpan pemanggil (aplikasi
 * menyimpannya di localStorage peramban) dan tidak pernah masuk ke repositori.
 *
 * Permintaan dikirim langsung dari peramban — pola yang sama dengan panggilan
 * API Lichess lain di aplikasi — sehingga memuat memerlukan internet dan CORS
 * lichess.org. CSP: `https://explorer.lichess.ovh` harus ada di `connect-src`
 * (vercel.json). Hasil di-cache di modul (in-memory, dibagi antar pemakaian
 * selama kunjungan); kegagalan tidak di-cache agar bisa dicoba lagi.
 */
import { useEffect, useRef, useState } from "react";

const AWAL = { status: "kosong", galat: "", data: null, daftar: [] };
const cache = new Map();
const CACHE_MAKS = 30;

export const SUMBER_LICHESS = ["lichessAll", "lichessMasters"];
export const KECEPATAN_LICHESS = ["", "bullet", "blitz", "rapid", "classical", "correspondence"];
export const RATING_LICHESS = ["", "1600", "1800", "2000", "2200", "2500"];

/** Bangun URL Opening Explorer untuk FEN aktif (ekspor untuk tes). */
export function buatUrlExplorer(sumber, fen, kecepatan = "", rating = "") {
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
  const hasil = p?.winner === "white" ? "1-0" : p?.winner === "black" ? "0-1" : p?.winner === "draw" ? "1/2-1/2" : "*";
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
export function normalisasiExplorer(json, sumber) {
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

/**
 * Ambil statistik Lichess untuk posisi aktif. `token` adalah Personal API
 * Token Lichess (tanpa scope) milik pengguna; kosong artinya tidak ada
 * kredensial yang dikirim (endpoint akan menjawab HTTP 401). Mengembalikan
 * objek status bergaya `useDatabaseLokal` (`status`, `data`, `daftar`)
 * sehingga panel bisa memakai keduanya simetris. Dipanggil hanya untuk
 * sumber lichess.
 */
export function useDatabaseLichess({ aktif, sumber, fen, kecepatan = "", rating = "", token = "" }) {
  const [state, setState] = useState(AWAL);
  const terakhir = useRef(0);
  useEffect(() => {
    if (!aktif || !fen || !SUMBER_LICHESS.includes(sumber)) { setState(AWAL); return undefined; }
    const masters = sumber === "lichessMasters";
    const lapisan = masters ? "" : `${kecepatan}|${rating}`;
    const kunci = `${sumber}|${String(fen).split(" ").slice(0, 4).join(" ")}|${lapisan}`;
    const tersimpan = cache.get(kunci);
    if (tersimpan) { setState(tersimpan); return undefined; }
    const tiket = ++terakhir.current;
    const kontrol = new AbortController();
    setState((s) => ({ ...AWAL, status: "cari", data: s.data }));
    const tokenBersih = String(token ?? "").trim();
    const headers = { Accept: "application/json" };
    if (tokenBersih) headers.Authorization = `Bearer ${tokenBersih}`;
    fetch(buatUrlExplorer(sumber, fen, masters ? "" : kecepatan, masters ? "" : rating), {
      signal: kontrol.signal,
      headers,
    })
      .then((res) => { if (!res.ok) throw new Error(`HTTP ${res.status}`); return res.json(); })
      .then((json) => {
        const data = normalisasiExplorer(json, sumber);
        const selesai = { status: "siap", galat: "", data, daftar: data.daftar };
        cache.set(kunci, selesai);
        if (cache.size > CACHE_MAKS) cache.delete(cache.keys().next().value);
        if (terakhir.current === tiket) setState(selesai);
      })
      .catch((error) => {
        if (error?.name === "AbortError" || terakhir.current !== tiket) return;
        setState({ ...AWAL, status: "galat", galat: String(error?.message ?? error) });
      });
    return () => kontrol.abort();
  }, [aktif, sumber, fen, kecepatan, rating, token]);
  return state;
}
