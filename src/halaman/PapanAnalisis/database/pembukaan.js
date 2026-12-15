import { Chess } from "chess.js";

/**
 * Buku pembukaan lokal (public/data/buku-pembukaan.json, buatan ChessClub dari
 * lichess-org/chess-openings CC0): { eco, opening, moves (UCI dari posisi
 * awal), games, white_win_rate, black_win_rate, draw_rate, avg_rating }.
 * Dipakai tab Database › Lokal › Pembukaan — perilaku ala opening window
 * PeshkaChess: garis terpanjang yang cocok + daftar lanjutan terpopuler.
 */

/** Rangkai langkah UCI menjadi string SAN bernomor, mis. "1.e4 e5 2.Nf3". */
export function sanGaris(uci) {
  const game = new Chess();
  const bagian = [];
  const langkah = String(uci ?? "").trim().split(/\s+/).filter(Boolean);
  for (let i = 0; i < langkah.length; i += 1) {
    const m = langkah[i];
    try {
      const hasil = game.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] });
      if (!hasil) break;
      bagian.push(i % 2 === 0 ? `${Math.floor(i / 2) + 1}.${hasil.san}` : hasil.san);
    } catch {
      break;
    }
  }
  return bagian.join(" ");
}

/** PGN ringkas sebuah garis buku; dibuka sebagai tab analisis baru. */
export function pgnGaris(garis) {
  const nama = String(garis?.opening ?? garis?.nama ?? "?").replace(/"/g, "'");
  const eco = String(garis?.eco ?? "").replace(/"/g, "'");
  return `[Event "${nama} (${eco})"]\n[Site "?"]\n[Date "????.??.??"]\n[Round "?"]\n[White "?"]\n[Black "?"]\n[Result "*"]\n\n${sanGaris(garis?.moves)} *\n`;
}

function angkaStatistik(nilai, maksimum = Infinity) {
  if (nilai == null || nilai === "") return null;
  const angka = Number(nilai);
  return Number.isFinite(angka) && angka >= 0 && angka <= maksimum ? angka : null;
}

function normalisasi(baris) {
  return {
    eco: String(baris?.eco ?? ""),
    nama: String(baris?.opening ?? ""),
    moves: String(baris?.moves ?? "").trim(),
    games: angkaStatistik(baris?.games),
    putih: angkaStatistik(baris?.white_win_rate, 1),
    seri: angkaStatistik(baris?.draw_rate, 1),
    hitam: angkaStatistik(baris?.black_win_rate, 1),
    rating: angkaStatistik(baris?.avg_rating),
  };
}

/**
 * Cocokkan garis buku dengan langkah UCI yang sudah dimainkan (dari posisi
 * awal). Mengembalikan:
 * - `terbaik`: garis terpanjang yang sudah dimainkan (bukan calon kelanjutan), dengan SAN;
 * - `lanjutan`: daftar garis cocok, terpopuler dulu (games), dibatasi `batas`;
 * - `totalGaris`: jumlah seluruh garis cocok (sebelum pembatasan).
 */
export function cocokkanPembukaan(lines, uciMoves, batas = 50) {
  const prefix = (Array.isArray(uciMoves) ? uciMoves.filter(Boolean) : []).join(" ");
  let terbaik = null;
  const cocok = [];
  for (const baris of Array.isArray(lines) ? lines : []) {
    const line = normalisasi(baris);
    if (!line.moves) continue;
    const cocokPrefix = prefix === "" ? true : line.moves === prefix || line.moves.startsWith(`${prefix} `);
    if (cocokPrefix) cocok.push(line);
    const sudahDimainkan = prefix === line.moves || prefix.startsWith(`${line.moves} `);
    if (sudahDimainkan && (!terbaik || line.moves.length > terbaik.moves.length
        || (line.moves.length === terbaik.moves.length && line.games > terbaik.games))) {
      terbaik = line;
    }
  }
  cocok.sort((a, b) => b.games - a.games);
  const lanjutan = cocok.slice(0, Math.max(1, batas)).map((e) => ({ ...e, san: sanGaris(e.moves) }));
  return {
    terbaik: prefix !== "" && terbaik ? { ...terbaik, san: sanGaris(terbaik.moves) } : null,
    lanjutan,
    totalGaris: cocok.length,
  };
}
