/**
 * PGN soal untuk dikirim ke papan Analisa (tombol "Analisa posisi ini").
 *
 * ATURAN ANTI-BOCOR SOLUSI
 *  - Bila `belumSelesai === true` (soal masih dikerjakan), PGN HANYA memuat
 *    posisi awal + langkah yang sudah benar-benar tampil di papan (`langkahNyata`),
 *    sehingga sisa kunci jawaban tidak bocor ke pohon langkah Analisa.
 *  - Bila soal sudah selesai dengan status `"benar"` dan `langkahNyata` tersedia,
 *    gunakan jalur nyata yang dimainkan pemain (termasuk skakmat alternatif).
 *  - Bila soal selesai karena gagal/lihat solusi (atau dipanggil tanpa opsi),
 *    sertakan jalur solusi penuh (`pembuka` + `langkah`) untuk dipelajari.
 */
import { Chess } from "chess.js";

export default function pgnDariSoal(soal, opsi = {}) {
  if (!soal) return "";
  const { langkahNyata = null, belumSelesai = false, status = null } = opsi ?? {};
  try {
    const papan = new Chess(soal.fen);
    papan.header("Event", "Teka-teki", "FEN", soal.fen, "SetUp", "1");
    let jalur;
    if (belumSelesai) {
      jalur = Array.isArray(langkahNyata) ? langkahNyata : [];
    } else if (status === "benar" && Array.isArray(langkahNyata) && langkahNyata.length > 0) {
      jalur = langkahNyata;
    } else {
      // Sumber rating menyimpan pembuka lawan terpisah; sertakan agar papan
      // Analisa menampilkan jalur yang sama dengan jalur yang dimainkan pemain.
      jalur = soal.pembuka ? [soal.pembuka, ...soal.langkah] : soal.langkah;
    }
    for (const langkah of jalur) {
      if (!langkah) continue;
      const hasil = papan.move({ from: langkah.from, to: langkah.to, promotion: langkah.promotion });
      if (!hasil) break;
    }
    return papan.pgn();
  } catch {
    return "";
  }
}
