/**
 * Bentuk baku satu soal teka-teki, terlepas dari sumbernya.
 *
 * Empat sumber data dipakai (lihat public/data/README.md):
 *  - "skakmat": teka-teki.json (Lichess puzzle DB, CC0) — { problems: [...] }
 *  - "video"  : teka-teki-video.json (metadata Chess.com + tautan video)
 *  - "harian" : teka-teki-harian/<tahun>.json — { soal: [{tanggal, fen, langkah}] }
 *  - "rating" : teka-teki-rating.json — subset kecil berkonvensi Rated puzzles
 *               open-chess: FEN SEBELUM langkah lawan, moves[0] = pembuka lawan.
 *
 * Tiga sumber pertama menyimpan langkah sebagai pasangan koordinat dipisah ";"
 * (mis. "c4-c8;b7-c8"); sumber "rating" memakai UCI ber-spasi ("e2e4 e7e5").
 * Promosi ditandai huruf bidak di belakang petak tujuan ("f2-f1q"/"f2f1q").
 * Modul ini mengubah semuanya menjadi langkah chess.js sekali di awal supaya
 * lapisan UI tidak perlu tahu format berkas mana pun.
 *
 * Logika murni: tidak menyentuh DOM, storage, atau jaringan.
 */

/** Pola satu pasangan koordinat, dengan promosi opsional. */
const POLA_LANGKAH = /^([a-h][1-8])-([a-h][1-8])([qrbn])?$/;

/**
 * Ubah teks langkah menjadi daftar langkah chess.js.
 * Mendukung dua bentuk: "c4-c8;b7-c8" (berkas teka-teki) dan UCI ber-spasi
 * "e2e4 e7e5" (bentuk buku/PGN). Pasangan yang rusak dilewati seluruhnya agar
 * satu entri korup tidak menggeser urutan langkah solusi.
 *
 * @param {string} teks
 * @returns {Array<{from: string, to: string, promotion?: string}>}
 */
export function parseLangkah(teks) {
  const mentah = String(teks ?? "").trim();
  if (!mentah) return [];
  const bagian = mentah.includes(";") ? mentah.split(";") : mentah.split(/\s+/);
  const hasil = [];
  for (const item of bagian) {
    const bersih = item.trim().toLowerCase();
    if (!bersih) continue;
    const cocok = POLA_LANGKAH.exec(bersih);
    if (cocok) {
      const langkah = { from: cocok[1], to: cocok[2] };
      if (cocok[3]) langkah.promotion = cocok[3];
      hasil.push(langkah);
      continue;
    }
    // Cadangan: UCI rapat ("e2e4", "e7e8q") — dipakai bila sumber berubah.
    const uci = /^([a-h][1-8])([a-h][1-8])([qrbn])?$/.exec(bersih);
    if (!uci) continue;
    const langkah = { from: uci[1], to: uci[2] };
    if (uci[3]) langkah.promotion = uci[3];
    hasil.push(langkah);
  }
  return hasil;
}

/** Notasi UCI satu langkah — kunci pembanding dengan langkah pemain. */
export function uciLangkah(langkah) {
  if (!langkah) return "";
  return `${langkah.from}${langkah.to}${langkah.promotion ?? ""}`;
}

/** Giliran pada FEN ("w"/"b"); "" bila FEN tidak berbentuk. */
export function giliranDariFen(fen) {
  const bidang = String(fen ?? "").trim().split(/\s+/);
  return bidang[1] === "w" || bidang[1] === "b" ? bidang[1] : "";
}

/**
 * Pihak yang bergerak pada FEN soal sebelum langkah pembuka dimainkan.
 *
 * Sumber "skakmat"/"video"/"harian" memakai konvensi "pemain jalan lebih
 * dulu": FEN sudah berada di giliran pemain. Sumber "rating" mengikuti
 * konvensi Rated puzzles open-chess: FEN berada di giliran LAWAN, jadi pihak
 * pemain adalah lawan dari giliran FEN. Pembeda ini disimpan sebagai `pembuka`
 * pada soal baku; pemanggil lain cukup membaca `soal.pihak`.
 */
export function pihakPemain(fen) {
  return giliranDariFen(fen);
}

/** Daftar tema dari teks tag ber-spasi ("backRankMate endgame mateIn3"). */
export function parseTema(teks) {
  return [...new Set(String(teks ?? "").split(/\s+/).filter(Boolean))];
}

/**
 * Bentuk baku soal. `jenis` menentukan asal data; field yang tidak dimiliki
 * sumber tetap ada bernilai null/[] agar UI tidak perlu banyak cabang.
 *
 * @param {object} mentah
 * @param {"skakmat"|"video"|"harian"|"rating"} jenis
 * @returns {object|null} null bila soal tidak punya FEN atau langkah sah
 */
export function normalisasiSoal(mentah, jenis = "skakmat") {
  if (!mentah || typeof mentah !== "object") return null;
  const fen = String(mentah.fen ?? "").trim();
  const semuaLangkah = parseLangkah(mentah.moves ?? mentah.langkah ?? "");
  // Sumber rating mengikuti usePuzzle.ts: langkah pertama dimainkan LAWAN pada
  // FEN soal, sisanya bergantian. `langkah` sengaja tetap berisi langkah
  // PEMAIN saja supaya indeks penilai tidak perlu cabang di mana-mana.
  const pembuka = jenis === "rating" ? (semuaLangkah[0] ?? null) : null;
  const langkah = jenis === "rating" ? semuaLangkah.slice(1) : semuaLangkah;
  if (!fen || !langkah.length || (jenis === "rating" && !pembuka)) return null;
  const rating = Number(mentah.rating);
  const tanggal = mentah.tanggal ? String(mentah.tanggal) : null;
  const id = jenis === "harian"
    ? `harian-${tanggal ?? ""}`
    : `${jenis}-${mentah.problemid ?? mentah.sumberId ?? ""}`;
  const giliranFen = giliranDariFen(fen);
  return {
    id,
    jenis,
    fen,
    langkah,
    pembuka,
    // Tanpa pembuka FEN sudah berada di giliran pemain. Dengan pembuka, FEN
    // adalah posisi sebelum lawan bergerak → pemain memakai warna lawan.
    giliranFen,
    pihak: pembuka ? (giliranFen === "w" ? "b" : "w") : pihakPemain(fen),
    rating: Number.isFinite(rating) ? rating : null,
    tema: parseTema(mentah.tema),
    tipe: mentah.type ? String(mentah.type) : null,
    judul: mentah.judulSoal ? String(mentah.judulSoal) : null,
    video: mentah.video ? String(mentah.video) : null,
    pelatih: mentah.pelatih ? String(mentah.pelatih) : null,
    tanggal,
    pembukaan: mentah.pembukaan ? String(mentah.pembukaan) : null,
  };
}

/** Normalisasi satu berkas sumber menjadi daftar soal baku (entri rusak dibuang). */
export function normalisasiBerkas(data, jenis = "skakmat") {
  const daftar = Array.isArray(data) ? data : (data?.problems ?? data?.soal ?? []);
  const hasil = [];
  for (const mentah of daftar) {
    const soal = normalisasiSoal(mentah, jenis);
    if (soal) hasil.push(soal);
  }
  return hasil;
}
