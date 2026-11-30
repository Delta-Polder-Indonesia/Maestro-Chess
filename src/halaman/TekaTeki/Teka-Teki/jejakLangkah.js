/**
 * Jejak langkah soal aktif: daftar posisi + notasi SAN dari awal sampai indeks
 * yang sudah dimainkan. Dipakai panel bawah untuk menampilkan daftar langkah
 * dan menelusurinya (<< < > >>) seperti papan puzzle En Croissant.
 *
 * Jalur yang ditampilkan adalah langkah yang BENAR-BENAR dimainkan bila sesi
 * memberikannya (`langkahNyata`); tanpa itu jejak memakai solusi soal. Untuk
 * sumber `rating`, `soal.pembuka` disisipkan sebagai entri pertama dan indeks
 * pemain diberi offset satu karena FEN soal berada sebelum lawan bergerak.
 * Pemain
 * boleh menang lewat skakmat alternatif, dan pada kasus itu jalur solusi awal
 * berbeda dari papan: menampilkan solusi akan menyebut langkah yang tidak
 * pernah dimainkan (mis. Re2 padahal pemain memainkan Rd8#) dan posisi tinjauan
 * tidak lagi cocok dengan papan. chess.js dipakai di sini (bukan di hook sesi).
 */
import { Chess } from "chess.js";

export default function buatJejak(soal, indeks, langkahNyata = null, { pembukaDimainkan = true } = {}) {
  if (!soal) return [];
  // Sumber "rating" menyimpan FEN SEBELUM lawan bergerak dan memisahkan
  // pembuka lawan ke `soal.pembuka`. Jejak tetap dimulai dari FEN itu, lalu
  // memainkan pembuka sebagai entri pertama — indeks pemain diberi offset satu.
  const pembuka = soal.pembuka ? [soal.pembuka] : [];
  const jalur = langkahNyata?.length
    ? langkahNyata
    : [...(pembukaDimainkan ? pembuka : []), ...soal.langkah];
  const jejak = [{ fen: soal.fen, san: null, warna: null, nomor: null }];
  try {
    const papan = new Chess(soal.fen);
    const batas = Math.min(indeks + (pembukaDimainkan ? pembuka.length : 0), jalur.length);
    for (let i = 0; i < batas; i++) {
      const langkah = jalur[i];
      const nomor = papan.moveNumber();
      const hasil = papan.move({ from: langkah.from, to: langkah.to, promotion: langkah.promotion });
      // from/to ikut dibawa supaya sorotan langkah terakhir di papan mengambil
      // langkah yang benar-benar dimainkan dari jejak ini — bukan dari solusi soal,
      // yang bisa berbeda bila pemain menang lewat jalur alternatif.
      jejak.push({ fen: papan.fen(), san: hasil.san, warna: hasil.color, nomor, from: hasil.from, to: hasil.to });
    }
  } catch {
    // Langkah tidak sah menghentikan jejak pada posisi terakhir yang sah.
  }
  return jejak;
}
