import { Chess } from "chess.js";
import { indeksPartai, pecahSumber, siapkanPencarian, cariDalamPartai, tambahHasil, metadata } from "./indeks.js";

const partai = [];
const cache = new Map();
let generasi = 0;
let siap = false;
const jeda = () => new Promise((resolve) => setTimeout(resolve, 0));

async function impor(urls) {
  const konten = [];
  const sidik = new Set();
  for (const url of urls) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const bytes = await response.arrayBuffer();
    const digest = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)), (x) => x.toString(16).padStart(2, "0")).join("");
    if (sidik.has(digest)) continue;
    sidik.add(digest);
    konten.push(...pecahSumber(new TextDecoder().decode(bytes)));
  }
  let gagal = 0;
  for (let i = 0; i < konten.length; i++) {
    try { partai.push(indeksPartai(konten[i])); } catch { gagal++; }
    if (i % 50 === 0) { postMessage({ jenis: "impor", selesai: i + 1, total: konten.length, gagal }); await jeda(); }
  }
  siap = true;
  postMessage({ jenis: "siap", total: partai.length, gagal });
}

async function cari(fen, nomor) {
  if (!siap) return;
  const { target, sidik } = siapkanPencarian(fen);
  if (cache.has(target)) { postMessage({ jenis: "hasil", nomor, cache: true, ...cache.get(target) }); return; }
  const hasil = { ids: [], langkah: {} };
  const sanCache = new Map();
  for (let i = 0; i < partai.length; i++) {
    if (nomor !== generasi) return;
    const uci = cariDalamPartai(partai[i], target, ...sidik);
    if (uci) {
      if (!sanCache.has(uci)) {
        const game = new Chess(fen);
        const san = uci === "*" ? "*" : game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), ...(uci[4] !== "-" ? { promotion: uci[4] } : {}) }).san;
        sanCache.set(uci, san);
      }
      tambahHasil(hasil, i, partai[i], sanCache.get(uci));
    }
    if (i % 250 === 0) { postMessage({ jenis: "cari", nomor, selesai: i + 1, total: partai.length }); await jeda(); }
  }
  hasil.ids.sort((a, b) => (partai[b].putihElo + partai[b].hitamElo) - (partai[a].putihElo + partai[a].hitamElo));
  const ringkas = { ids: hasil.ids, langkah: Object.values(hasil.langkah).sort((a, b) => b.total - a.total) };
  cache.set(target, ringkas);
  if (cache.size > 16) cache.delete(cache.keys().next().value);
  postMessage({ jenis: "hasil", nomor, cache: false, ...ringkas });
}

self.onmessage = (e) => {
  const data = e.data;
  if (data.jenis === "impor") impor(data.urls).catch((error) => postMessage({ jenis: "galat", pesan: String(error?.message ?? error) }));
  if (data.jenis === "cari") { generasi = data.nomor; cari(data.fen, data.nomor).catch((error) => postMessage({ jenis: "galat", nomor: data.nomor, pesan: String(error?.message ?? error) })); }
  if (data.jenis === "halaman") postMessage({ jenis: "halaman", nomor: data.nomor, nomorHalaman: data.nomorHalaman, halaman: data.halaman, daftar: data.ids.slice((data.halaman - 1) * 20, data.halaman * 20).map((id) => metadata(partai[id], id)) });
  if (data.jenis === "partai" && partai[data.id]) postMessage({ jenis: "partai", nomor: data.nomor, id: data.id, pgn: partai[data.id].pgn });
};
