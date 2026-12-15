import { Chess } from "chess.js";

// Satu lintasan menjaga informasi pengulangan tanpa mengulang seluruh jalur
// untuk setiap titik grafik. FEN akar tidak membawa riwayat sebelum akar.
function statusJalur(riwayat, akhir) {
  const hasil = Array(akhir + 1).fill(null);
  try {
    const game = new Chess(new Chess(riwayat[0].fen).fen());
    const jumlahPosisi = new Map();
    for (let i = 0; i <= akhir; i++) {
      if (i > 0) {
        const langkah = riwayat[i];
        game.move({ from: langkah.from, to: langkah.to, promotion: langkah.promotion });
        if (game.fen() !== new Chess(langkah.fen).fen()) break;
      }
      const kunci = game.fen().split(" ").slice(0, 4).join(" ");
      const pengulangan = (jumlahPosisi.get(kunci) ?? 0) + 1;
      jumlahPosisi.set(kunci, pengulangan);
      const skak = game.isCheck();
      const skakmat = game.isCheckmate();
      const stalemate = game.isStalemate();
      const materi = game.isInsufficientMaterial();
      const limaKali = pengulangan >= 5;
      const tujuhPuluhLima = Number(game.fen().split(" ")[4]) >= 150;
      const tigaKali = game.isThreefoldRepetition();
      const limaPuluh = game.isDrawByFiftyMoves();
      const lain = game.isDraw() && !tigaKali && !limaPuluh && !stalemate && !materi;
      const otomatis = !skakmat && (stalemate || materi || limaKali || tujuhPuluhLima || lain);
      const bisaKlaim = !skakmat && !otomatis && (tigaKali || limaPuluh);
      const diklaim = Boolean(riwayat[i].klaimDraw && bisaKlaim);
      hasil[i] = { giliran: game.turn(), skak, skakmat, stalemate, materi, limaKali, tujuhPuluhLima, tigaKali, limaPuluh, lain, otomatis, bisaKlaim: bisaKlaim && !diklaim, diklaim };
    }
  } catch { /* Jalur yang rusak dan seluruh kelanjutannya tidak dinilai. */ }
  return hasil;
}

export function statusPeraturan(riwayat, indeks) {
  if (!Array.isArray(riwayat) || !Number.isInteger(indeks) || indeks < 0 || indeks >= riwayat.length) return null;
  return statusJalur(riwayat, indeks)[indeks];
}

export function klaimDraw(riwayat, indeks) {
  if (!statusPeraturan(riwayat, indeks)?.bisaKlaim) return riwayat;
  return riwayat.slice(0, indeks + 1).map((entri, i) => i === indeks ? { ...entri, klaimDraw: true } : entri);
}

function skorTerminal(status) {
  if (status?.skakmat) return { mate: 0, wdl: [0, 0, 1000] };
  if (status?.otomatis || status?.diklaim) return { cp: 0, wdl: [0, 1000, 0] };
  return null;
}

/** Skor terminal hanya untuk hasil otomatis atau klaim yang benar-benar dibuat. */
export function evaluasiTerminal(riwayat, indeks) {
  return skorTerminal(statusPeraturan(riwayat, indeks));
}

export function evaluasiTerminalJalur(riwayat) {
  return Array.isArray(riwayat) && riwayat.length ? statusJalur(riwayat, riwayat.length - 1).map(skorTerminal) : [];
}

/**
 * Hasil akhir permainan untuk ditampilkan langsung di bawah notasi (gaya en-croissant:
 * skor + label, tanpa kalimat klaim). Draw yang masih bisa diklaim bukan hasil; tiga
 * kali pengulangan baru berakhir setelah diklaim (atau otomatis pada lima kali).
 */
export function hasilPermainan(status) {
  if (!status) return null;
  if (status.skakmat) return status.giliran === "w" ? { skor: "0-1", kunci: "menangHitam" } : { skor: "1-0", kunci: "menangPutih" };
  if (status.otomatis || status.diklaim) return { skor: "1/2-1/2", kunci: "seri" };
  return null;
}
