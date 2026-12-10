/**
 * Anotasi langkah Papan Analisis (adopsi AnnotationPanel En Croissant).
 *
 * Satu langkah menyimpan SATU NAG utama + teks komentar bebas. Daftar simbol
 * mengikuti En Croissant: enam penilaian dasar, delapan simbol keunggulan, dan
 * sebelas simbol tambahan. Simbol disimpan apa adanya; serialisasi PGN
 * menangani simbol non-SAN secara terpisah di dalam komentar.
 *
 * Helper penyuntingan di bawah bekerja pada rentang pilihan textarea biasa
 * (tanpa contenteditable/rich text): format ditulis sebagai markah Markdown
 * yang tetap terbaca sebagai teks komentar PGN.
 */

/** NAG dasar: [simbol, kelas warna teks, kunci terjemahan]. */
export const NAG_UTAMA = [
  ["!!", "text-cyan-400", "brilian"],
  ["!", "text-emerald-400", "bagus"],
  ["!?", "text-blue-400", "menarik"],
  ["?!", "text-amber-300", "meragukan"],
  ["?", "text-orange-400", "kesalahan"],
  ["??", "text-red-500", "blunder"],
];

/** Simbol keunggulan material/posisi. */
export const NAG_TAMBAHAN = ["+-", "±", "⩲", "=", "∞", "⩱", "∓", "-+"];

/** Simbol tambahan lain (inisiatif, serangan, pertukaran, dan sebagainya). */
export const NAG_LANJUTAN = ["N", "↑↑", "↑", "→", "⇆", "=∞", "⊕", "∆", "□", "⨀", "⊗"];

/** Tekan simbol yang sama = lepas; tekan simbol lain = ganti. */
export function toggleNag(nagSekarang, simbol) {
  return nagSekarang === simbol ? "" : simbol;
}

/** Hitung NAG per warna pemain pada seluruh jalur. */
export function hitungNag(riwayat) {
  const kosong = () => Object.fromEntries(NAG_UTAMA.map(([simbol]) => [simbol, 0]));
  const hasil = { putih: kosong(), hitam: kosong() };
  const daftar = Array.isArray(riwayat) ? riwayat : [];
  for (let i = 1; i < daftar.length; i += 1) {
    const nag = daftar[i]?.nag;
    if (!nag || !(nag in hasil.putih)) continue;
    const giliran = String(daftar[i - 1]?.fen ?? "").split(" ")[1] === "b" ? "hitam" : "putih";
    hasil[giliran][nag] += 1;
  }
  return hasil;
}

/** Rentang pilihan textarea yang aman (indeks selalu di dalam teks). */
function rentang(teks, awal, akhir) {
  const isi = String(teks ?? "");
  const mulai = Math.max(0, Math.min(Number(awal) || 0, isi.length));
  const selesai = Math.max(mulai, Math.min(Number(akhir) || mulai, isi.length));
  return { isi, mulai, selesai };
}

/**
 * Bungkus pilihan dengan markah (mis. `**tebal**`). Pilihan kosong tetap
 * menghasilkan sepasang markah dengan kursor di antaranya.
 */
export function sisipkanMarkah(teks, awal, akhir, kiri, kanan = kiri) {
  const { isi, mulai, selesai } = rentang(teks, awal, akhir);
  const pilihan = isi.slice(mulai, selesai);
  return {
    teks: `${isi.slice(0, mulai)}${kiri}${pilihan}${kanan}${isi.slice(selesai)}`,
    mulai: mulai + kiri.length,
    akhir: mulai + kiri.length + pilihan.length,
  };
}

/** Beri awalan di awal baris tempat pilihan berada (heading, kutipan, daftar). */
export function beriPrefiks(teks, awal, kiri) {
  const { isi, mulai } = rentang(teks, awal, awal);
  const awalBaris = isi.lastIndexOf("\n", Math.max(0, mulai - 1)) + 1;
  return {
    teks: `${isi.slice(0, awalBaris)}${kiri}${isi.slice(awalBaris)}`,
    mulai: mulai + kiri.length,
    akhir: mulai + kiri.length,
  };
}

/**
 * Buang markah dari pilihan (tombol "hapus format"). Markah dibuang per
 * karakter agar sisa teks tetap utuh; komentar pengguna tidak pernah dievaluasi
 * sebagai HTML, jadi tidak ada risiko injeksi di sini.
 */
export function hapusMarkah(teks, awal, akhir) {
  const { isi, mulai, selesai } = rentang(teks, awal, akhir);
  const bersih = isi.slice(mulai, selesai).replace(/[*_~`#>[\]]/g, "");
  return {
    teks: `${isi.slice(0, mulai)}${bersih}${isi.slice(selesai)}`,
    mulai,
    akhir: mulai + bersih.length,
  };
}

/** Remove a Markdown link at the caret or fully inside the selection only.
 * Unlike clear-format, preserve bold/italic and never leave the URL suffix.
 */
export function hapusTautan(teks, awal, akhir) {
  const { isi, mulai, selesai } = rentang(teks, awal, akhir);
  let hasil = "";
  let cursor = 0;
  let awalHasil = mulai;
  let akhirHasil = selesai;
  for (const match of isi.matchAll(/\[([^\]\n]*)\]\([^\n)]*\)/g)) {
    const end = match.index + match[0].length;
    const dipilih = mulai === selesai ? match.index <= mulai && mulai <= end : match.index >= mulai && end <= selesai;
    if (!dipilih) continue;
    hasil += isi.slice(cursor, match.index) + match[1];
    cursor = end;
    if (mulai === selesai) {
      awalHasil = match.index;
      akhirHasil = match.index + match[1].length;
    } else akhirHasil -= match[0].length - match[1].length;
  }
  return { teks: hasil + isi.slice(cursor), mulai: awalHasil, akhir: akhirHasil };
}
