import { Chess } from "chess.js";

/** Satu jalur posisi sementara; langkah dari tengah mengganti kelanjutan. */
export function posisiAwal() {
  const game = new Chess();
  return [{ fen: game.fen(), san: null, from: null, to: null }];
}

export function tambahLangkah(riwayat, indeks, langkah) {
  const saatIni = riwayat[indeks];
  if (!saatIni) return null;
  try {
    const game = new Chess(saatIni.fen);
    const hasil = game.move(langkah);
    if (!hasil) return null;
    return {
      riwayat: [...riwayat.slice(0, indeks + 1), { fen: game.fen(), san: hasil.san, from: hasil.from, to: hasil.to, promotion: hasil.promotion }],
      hasil,
      game,
    };
  } catch { return null; }
}

export function pgnPadaPosisi(riwayat, indeks) {
  try {
    const game = new Chess(riwayat[0].fen);
    for (const langkah of riwayat.slice(1, indeks + 1)) game.move({ from: langkah.from, to: langkah.to, promotion: langkah.promotion });
    return game.pgn();
  } catch { return ""; }
}
