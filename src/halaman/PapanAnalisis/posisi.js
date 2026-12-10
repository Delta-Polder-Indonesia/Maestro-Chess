import { Chess } from "chess.js";
import { buatTransisiLangkah } from "../../modul/papan/index.js";

/**
 * Satu jalur posisi sementara; langkah dari tengah mengganti kelanjutan.
 * Setiap entri menyimpan `nag` (satu simbol) dan `komentar` bebas — keduanya
 * ikut ditulis saat PGN diekspor, seperti anotasi Papan Analisis En Croissant.
 */
export function posisiAwal() {
  const game = new Chess();
  return [{ fen: game.fen(), san: null, from: null, to: null, nag: "", komentar: "" }];
}

/** Import the main line of a single PGN as a separate analysis path. */
export function riwayatDariPgn(pgn) {
  const game = new Chess();
  game.loadPgn(pgn);
  const langkah = game.history({ verbose: true });
  const awal = langkah[0]?.before ?? game.fen();
  return [{ fen: awal, san: null, from: null, to: null, nag: "", komentar: "" },
    ...langkah.map((m) => ({ fen: m.after, san: m.san, from: m.from, to: m.to, promotion: m.promotion, nag: "", komentar: "" }))];
}

export function tambahLangkah(riwayat, indeks, langkah) {
  const saatIni = riwayat[indeks];
  if (!saatIni) return null;
  try {
    const { game, hasil } = buatTransisiLangkah(saatIni.fen, langkah);
    if (!hasil) return null;
    return {
      riwayat: [...riwayat.slice(0, indeks), saatIni.klaimDraw ? { ...saatIni, klaimDraw: false } : saatIni, { fen: game.fen(), san: hasil.san, from: hasil.from, to: hasil.to, promotion: hasil.promotion, nag: "", komentar: "" }],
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
function buangVariasi(pgn) {
  let hasil = "";
  let kedalaman = 0;
  let komentar = false;
  let barisKomentar = false;
  let header = false;
  let kutip = false;
  let lepas = false;
  for (const karakter of pgn) {
    if (komentar) {
      if (!kedalaman) hasil += karakter;
      if (karakter === "}") komentar = false;
    } else if (barisKomentar) {
      if (!kedalaman) hasil += karakter;
      if (karakter === "\n" || karakter === "\r") barisKomentar = false;
    } else if (header) {
      if (!kedalaman) hasil += karakter;
      if (karakter === '"' && !lepas) kutip = !kutip;
      if (karakter === "]" && !kutip) header = false;
      lepas = karakter === "\\" && !lepas;
    } else if (karakter === "{") {
      komentar = true;
      if (!kedalaman) hasil += karakter;
    } else if (karakter === ";") {
      barisKomentar = true;
      if (!kedalaman) hasil += karakter;
    } else if (karakter === "[") {
      header = true;
      if (!kedalaman) hasil += karakter;
    } else if (karakter === "(") {
      if (kedalaman === 0) hasil += " ";
      kedalaman += 1;
    } else if (karakter === ")" && kedalaman) {
      kedalaman -= 1;
    } else if (!kedalaman) hasil += karakter;
  }
  return hasil;
}

export function saringPgn(pgn, { komentar = true, glif = true, variasi = true, markupTambahan = true } = {}) {
  let hasil = String(pgn ?? "");
  if (!variasi) hasil = buangVariasi(hasil);
  // Komentar dan tag header dipisahkan agar penyaringan tidak menyentuh teks pengguna.
  hasil = hasil.replace(/\{[^}]*\}|\[[^\]]*\]|;[^\r\n]*|[^{}\[;]+|[{}\[;]/g, (bagian) => {
    if (bagian.startsWith("{") || bagian.startsWith(";")) {
      if (!komentar) return bagian.startsWith(";") ? "" : " ";
      if (!glif) bagian = bagian.replace(/\[%maestro_nag [^\]]*\]/g, "");
      if (!markupTambahan) bagian = bagian.replace(/\[%[^\]]*\]/g, "");
      return bagian;
    }
    if (bagian.startsWith("[")) return bagian;
    return glif ? bagian : bagian.replace(/\$\d+|[!?]+/g, "");
  });
  return hasil.trim();
}

/**
 * Movetext PGN dengan simbol dasar pada SAN dan anotasi lain di komentar.
 * Nomor langkah mengikuti giliran dan nomor penuh pada FEN akar.
 */
function movetextBeranotasi(riwayat, indeks) {
  const bagian = [];
  for (let i = 1; i <= indeks; i += 1) {
    const gerak = riwayat[i];
    if (!gerak?.san) continue;
    const [, giliran, , , , nomor] = riwayat[i - 1].fen.split(" ");
    if (giliran === "w") bagian.push(`${nomor}.`);
    else if (i === 1) bagian.push(`${nomor}...`);
    const nag = String(gerak.nag ?? "");
    const dasar = /^(?:!|\?|!!|\?\?|!\?|\?!)$/.test(nag);
    bagian.push(`${gerak.san}${dasar ? nag : ""}`);
    const nagStandar = /^(?:(?:\$\d+|[!?]{1,2})\s*)+$/.test(nag);
    if (!dasar && nagStandar) bagian.push(nag);
    const komentar = String(gerak.komentar ?? "").replace(/[{}]/g, "").trim();
    // Simbol non-SAN disimpan sebagai markup komentar yang valid, bukan langkah ilegal.
    const anotasi = !dasar && nag && !nagStandar ? `[%maestro_nag ${nag.replace(/[\]{}]/g, "")}]` : "";
    if (anotasi || komentar) bagian.push(`{${[anotasi, komentar].filter(Boolean).join(" ")}}`);
  }
  return bagian.join(" ");
}

export function pgnPadaPosisi(riwayat, indeks) {
  try {
    const game = new Chess(riwayat[0].fen);
    for (const langkah of riwayat.slice(1, indeks + 1)) game.move({ from: langkah.from, to: langkah.to, promotion: langkah.promotion });
    if (riwayat[indeks]?.klaimDraw) game.setHeader("Result", "1/2-1/2");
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
