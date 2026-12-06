import { Chess } from "chess.js";
import { pecahMultiPgn } from "../../../lib/pgnRingan.js";

// FEN counters do not describe a chess position. chess.js normalizes en passant.
export function kunciPosisi(fen) {
  return String(fen).trim().split(/\s+/).slice(0, 4).join(" ");
}

function sidik(teks) {
  let a = 2166136261, b = 0x811c9dc5;
  for (let i = 0; i < teks.length; i++) {
    const c = teks.charCodeAt(i);
    a = Math.imul(a ^ c, 16777619);
    b = Math.imul(b ^ c, 2246822519);
  }
  return [a >>> 0, b >>> 0];
}

/** Immutable, compact per-game index; hashes only select candidates, never prove a match. */
export function indeksPartai(pgn) {
  const game = new Chess();
  game.loadPgn(pgn);
  const header = game.header();
  const langkah = game.history({ verbose: true });
  const awal = langkah[0]?.before ?? game.fen();
  const tanda = new Uint32Array((langkah.length + 1) * 2);
  for (let i = 0; i <= langkah.length; i++) {
    const fen = i < langkah.length ? langkah[i].before : game.fen();
    const [a, b] = sidik(kunciPosisi(fen));
    tanda[i * 2] = a; tanda[i * 2 + 1] = b;
  }
  return {
    pgn, awal, tanda,
    langkah: langkah.map((m) => `${m.from}${m.to}${m.promotion || "-"}`).join(""),
    putih: header.White || "?", hitam: header.Black || "?", tanggal: header.Date || "?",
    hasil: header.Result || "*", putihElo: Number(header.WhiteElo) || 0, hitamElo: Number(header.BlackElo) || 0,
    ply: langkah.length,
  };
}

export function pecahSumber(teks) { return pecahMultiPgn(teks); }

/** Verify matching hash against actual position, including castling and en passant. */
function verifikasi(partai, i, target) {
  if (i === 0) return kunciPosisi(partai.awal) === target;
  const game = new Chess(partai.awal);
  for (let j = 0; j < i; j++) {
    const m = partai.langkah.slice(j * 5, j * 5 + 5);
    game.move({ from: m.slice(0, 2), to: m.slice(2, 4), ...(m[4] !== "-" ? { promotion: m[4] } : {}) });
  }
  return kunciPosisi(game.fen()) === target;
}

export function cariDalamPartai(partai, target, a, b) {
  for (let i = 0; i < partai.tanda.length / 2; i++) {
    if (partai.tanda[2 * i] !== a || partai.tanda[2 * i + 1] !== b || !verifikasi(partai, i, target)) continue;
    return i === partai.ply ? "*" : partai.langkah.slice(i * 5, i * 5 + 5);
  }
  return null;
}

export function siapkanPencarian(fen) { const target = kunciPosisi(new Chess(fen).fen()); return { target, sidik: sidik(target) }; }
export function tambahHasil(hasil, id, partai, san) {
  hasil.ids.push(id);
  const baris = hasil.langkah[san] ??= { san, total: 0, putih: 0, hitam: 0, seri: 0 };
  baris.total++;
  if (partai.hasil === "1-0") baris.putih++;
  else if (partai.hasil === "0-1") baris.hitam++;
  else if (partai.hasil === "1/2-1/2") baris.seri++;
}
export function metadata(partai, id) {
  const { putih, hitam, tanggal, hasil, putihElo, hitamElo, ply } = partai;
  return { id, putih, hitam, tanggal, hasil, putihElo, hitamElo, ply };
}
