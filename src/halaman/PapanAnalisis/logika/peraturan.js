import { Chess } from "chess.js";

// chess.js menghitung pengulangan dari riwayat pada instance, bukan dari FEN
// terakhir. FEN chess.js menormalkan en passant yang tidak dapat dimainkan.
export function statusPeraturan(riwayat, indeks) {
  if (!Number.isInteger(indeks) || indeks < 0 || indeks >= riwayat.length) return null;
  try {
    const game = new Chess(new Chess(riwayat[0].fen).fen());
    const posisi = [game.fen().split(" ").slice(0, 4).join(" ")];
    for (const langkah of riwayat.slice(1, indeks + 1)) {
      game.move({ from: langkah.from, to: langkah.to, promotion: langkah.promotion });
      if (game.fen() !== new Chess(langkah.fen).fen()) return null;
      posisi.push(game.fen().split(" ").slice(0, 4).join(" "));
    }
    const pengulangan = posisi.filter((fen) => fen === posisi[posisi.length - 1]).length;
    const skak = game.isCheck();
    const skakmat = game.isCheckmate();
    const stalemate = game.isStalemate();
    const materi = game.isInsufficientMaterial();
    const limaKali = pengulangan >= 5;
    const tujuhPuluhLima = Number(game.fen().split(" ")[4]) >= 150;
    const tigaKali = game.isThreefoldRepetition();
    const limaPuluh = game.isDrawByFiftyMoves();
    // isDraw() di chess.js mencakup hak klaim tiga kali/50 langkah, yang
    // tidak boleh disalahartikan sebagai draw otomatis.
    const lain = game.isDraw() && !tigaKali && !limaPuluh && !stalemate && !materi;
    const otomatis = !skakmat && (stalemate || materi || limaKali || tujuhPuluhLima || lain);
    const bisaKlaim = !skakmat && !otomatis && (tigaKali || limaPuluh);
    const diklaim = Boolean(riwayat[indeks].klaimDraw && bisaKlaim);
    return { giliran: game.turn(), skak, skakmat, stalemate, materi, limaKali, tujuhPuluhLima, tigaKali, limaPuluh, lain, otomatis, bisaKlaim: bisaKlaim && !diklaim, diklaim };
  } catch { return null; }
}

export function klaimDraw(riwayat, indeks) {
  if (!statusPeraturan(riwayat, indeks)?.bisaKlaim) return riwayat;
  return riwayat.slice(0, indeks + 1).map((entri, i) => i === indeks ? { ...entri, klaimDraw: true } : entri);
}
