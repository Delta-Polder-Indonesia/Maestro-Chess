import { Chess } from "chess.js";
import { formatSquare, parseMove, parsePosition } from "../../Analisa/mesin/engine.js";

// Gunakan jalur penilaian Report Analisa yang sama, dengan evaluasi yang sudah
// dikumpulkan worker laporan; tidak melakukan pencarian engine kedua.
export async function nilaiJalurReport(riwayat, evaluasi, openings) {
  const game = new Chess(riwayat[0].fen);
  let indeks = 0;
  const mesin = { cari: async () => {
    const info = evaluasi[indeks] ?? {};
    const mentah = info.mate != null && Number.isFinite(Number(info.mate)) ? ["mate", String(info.mate)]
      : info.cp != null && Number.isFinite(Number(info.cp)) ? ["cp", String(info.cp)] : [];
    const uci = info.bestUci ?? info.kandidat?.[0]?.pv?.[0];
    return {
      staticEval: mentah,
      bestMove: uci?.length >= 4 ? [formatSquare(uci.slice(0, 2)), formatSquare(uci.slice(2, 4))] : undefined,
      bestMoveCoronation: uci?.[4],
      daftarKandidat: (info.kandidat ?? []).map((pv) => ({ ...pv, uci: pv.pv?.[0] ?? pv.uci ?? null })).filter((pv) => pv.uci),
    };
  } };
  let sebelumnya = await parsePosition(mesin, game, 0);
  let sacrifice = false;
  const hasil = [];
  for (let i = 1; i < riwayat.length; i++) {
    const entri = riwayat[i];
    const langkah = game.move({ from: entri.from, to: entri.to, promotion: entri.promotion });
    if (game.fen() !== new Chess(entri.fen).fen()) throw new Error("Riwayat posisi tidak konsisten");
    indeks = i;
    const dinilai = await parseMove(mesin, 0, langkah, new Chess(), sebelumnya.previousStaticEvals, sebelumnya.bestMoveSan, sacrifice, openings, undefined, undefined, 2, sebelumnya.kandidat);
    hasil.push({ ...dinilai, pemain: langkah.color });
    sebelumnya = dinilai;
    sacrifice = dinilai.sacrifice ?? false;
  }
  return hasil;
}

export const KATEGORI_REPORT = ["brilliant", "great", "best", "excellent", "good", "book", "forced", "inaccuracy", "mistake", "miss", "blunder"];

export function kategoriReport(langkah) {
  if (!langkah?.moveRating) return null;
  if (langkah.isForced || langkah.moveRating === "forced") return "forced";
  return langkah.moveRating === "critical" ? "best" : langkah.moveRating;
}

export function hitungPenilaianReport(langkah) {
  const jumlah = { w: {}, b: {} };
  for (const entri of langkah ?? []) {
    const kategori = kategoriReport(entri);
    if ((entri.pemain === "w" || entri.pemain === "b") && KATEGORI_REPORT.includes(kategori)) {
      jumlah[entri.pemain][kategori] = (jumlah[entri.pemain][kategori] ?? 0) + 1;
    }
  }
  return jumlah;
}
