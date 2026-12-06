import { Chess } from "chess.js";

/**
 * Satu jalur posisi sementara; langkah dari tengah mengganti kelanjutan.
 * Setiap entri menyimpan `nag` (satu simbol) dan `komentar` bebas — keduanya
 * ikut ditulis saat PGN diekspor, seperti anotasi Papan Analisis En Croissant.
 */
export function posisiAwal() {
  const game = new Chess();
  return [{ fen: game.fen(), san: null, from: null, to: null, nag: "", komentar: "" }];
}

export function tambahLangkah(riwayat, indeks, langkah) {
  const saatIni = riwayat[indeks];
  if (!saatIni) return null;
  try {
    const game = new Chess(saatIni.fen);
    const hasil = game.move(langkah);
    if (!hasil) return null;
    return {
      riwayat: [...riwayat.slice(0, indeks + 1), { fen: game.fen(), san: hasil.san, from: hasil.from, to: hasil.to, promotion: hasil.promotion, nag: "", komentar: "" }],
      hasil,
      game,
    };
  } catch { return null; }
}

/**
 * Ubah anotasi satu langkah tanpa menyentuh posisi lain. Entri posisi awal
 * (indeks 0) tidak punya langkah, jadi tidak bisa dianotasi.
 */
export function ubahLangkah(riwayat, indeks, ubahan = {}) {
  if (!Number.isInteger(indeks) || indeks < 1 || indeks >= riwayat.length) return riwayat;
  return riwayat.map((entri, i) => (i === indeks ? { ...entri, ...ubahan } : entri));
}

/**
 * Saring PGN untuk ekspor sesuai opsi kotak centang tab Info (adopsi opsi PGN
 * en-croissant: komentar, glif, variasi, markup tambahan).
 */
export function saringPgn(pgn, { komentar = true, glif = true, variasi = true, markupTambahan = true } = {}) {
  let hasil = String(pgn ?? "");
  if (!variasi) hasil = hasil.replace(/\([^()]*\)/g, " ");
  if (!komentar) hasil = hasil.replace(/\{[^}]*\}/g, " ");
  else if (!markupTambahan) hasil = hasil.replace(/\[%[^\]]*\]/g, " ");
  // Glif NAG kini ditulis sebagai simbol (!, ?, !!, ??, !?, ?!) tepat setelah
  // SAN, jadi filter harus membuangnya tanpa menyentuh teks di dalam komentar.
  if (!glif) hasil = hasil.replace(/\{[^}]*\}|(!{1,2}|\?{1,2})/g, (cocok) => (cocok.startsWith("{") ? cocok : ""));
  return hasil.replace(/\s{2,}/g, " ").trim();
}

/**
 * Movetext PGN dengan NAG menempel pada SAN dan komentar dalam kurung kurawal.
 * Nomor langkah dihitung dari awal jalur (papan selalu mulai dari posisi awal).
 */
function movetextBeranotasi(riwayat, indeks) {
  const bagian = [];
  for (let i = 1; i <= indeks; i += 1) {
    const gerak = riwayat[i];
    if (!gerak?.san) continue;
    if (i % 2 === 1) bagian.push(`${Math.ceil(i / 2)}.`);
    bagian.push(`${gerak.san}${gerak.nag ?? ""}`);
    const komentar = String(gerak.komentar ?? "").replace(/[{}]/g, "").trim();
    if (komentar) bagian.push(`{${komentar}}`);
  }
  return bagian.join(" ");
}

export function pgnPadaPosisi(riwayat, indeks) {
  try {
    const game = new Chess(riwayat[0].fen);
    for (const langkah of riwayat.slice(1, indeks + 1)) game.move({ from: langkah.from, to: langkah.to, promotion: langkah.promotion });
    const adaAnotasi = riwayat.slice(1, indeks + 1).some((gerak) => gerak?.nag || gerak?.komentar);
    // Tanpa anotasi, keluaran chess.js dipakai apa adanya (header + hasil).
    if (!adaAnotasi) return game.pgn();
    // Blok header diambil dari keluaran chess.js sendiri supaya versi pustaka
    // apa pun tetap menghasilkan tag yang sama (header() tidak selalu terisi).
    const bagian = game.pgn().split("\n\n");
    const kepala = bagian.length > 1 && bagian[0].startsWith("[") ? bagian[0] : "";
    const hasil = /\[Result "([^"]*)"\]/.exec(kepala)?.[1] ?? "*";
    return `${kepala ? `${kepala}\n\n` : ""}${movetextBeranotasi(riwayat, indeks)} ${hasil}`.trim();
  } catch { return ""; }
}
