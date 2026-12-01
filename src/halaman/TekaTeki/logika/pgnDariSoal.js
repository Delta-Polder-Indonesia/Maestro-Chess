/** PGN soal untuk dikirim ke papan Analisa (tombol "Analisa posisi ini"). */
import { Chess } from "chess.js";

export default function pgnDariSoal(soal) {
  if (!soal) return "";
  try {
    const papan = new Chess(soal.fen);
    papan.header("Event", "Teka-teki", "FEN", soal.fen, "SetUp", "1");
    // Sumber rating menyimpan pembuka lawan terpisah; sertakan agar papan
    // Analisa menampilkan jalur yang sama dengan jalur yang dimainkan pemain.
    const jalur = soal.pembuka ? [soal.pembuka, ...soal.langkah] : soal.langkah;
    for (const langkah of jalur) papan.move({ from: langkah.from, to: langkah.to, promotion: langkah.promotion });
    return papan.pgn();
  } catch {
    return "";
  }
}
