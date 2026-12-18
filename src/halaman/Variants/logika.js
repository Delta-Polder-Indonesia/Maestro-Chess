/**
 * Logika murni fitur Variants: membaca posisi awal berbagai ukuran papan
 * dari FEN untuk keperluan pratinjau dan layar detail.
 *
 * Murni tanpa React/DOM/mesin aturan, sehingga dapat diuji langsung di Node.
 * Parse mengikuti sintaks FEN biasa: baris dipisah "/", angka berurutan
 * (termasuk "10" pada papan lebar) menandai petak kosong, huruf menandai
 * bidak (huruf besar = putih).
 */

/** Nama petak dari indeks (0 = berkas a) dan peringkat (0 = baris 1). */
export function namaPetak(file, rank) {
  return `${String.fromCharCode(97 + file)}${rank + 1}`;
}

/**
 * Parse FEN menjadi struktur pratinjau.
 *
 * @param {string} fen Posisi awal varian (hanya bagian papan yang wajib valid;
 *   bidang langkah tidak dibaca).
 * @returns {{ lebar: number, tinggi: number, giliran: "w" | "b",
 *   petak: Array<{ sq: string, huruf: string | null, warna: "w" | "b" | null, gelap: boolean }> }}
 */
export function parsePosisi(fen) {
  const bidang = String(fen).trim().split(/\s+/);
  // Kantong "[...]" pada varian drop tidak dipakai katalog ini, tetapi
  // bisa muncul bila mesin mencetak FEN sendiri — buang agar baris bersih.
  const baris = bidang[0].replace(/\[.*\]$/, "").split("/");
  const petak = [];
  let lebar = 0;
  baris.forEach((isi, i) => {
    const rank = baris.length - 1 - i;
    let file = 0;
    // "10" boleh terdiri dari dua digit dan harus dibaca sebagai satu angka.
    for (const token of isi.match(/\d+|[a-zA-Z]/g) ?? []) {
      if (/^\d+$/.test(token)) {
        // Petak kosong tetap dicatat agar kisi pratinjau lengkap.
        for (let i = 0; i < Number(token); i += 1) {
          petak.push({ sq: namaPetak(file, rank), huruf: null, warna: null, gelap: (file + rank) % 2 === 0 });
          file += 1;
        }
      } else {
        petak.push({
          sq: namaPetak(file, rank),
          huruf: token.toLowerCase(),
          warna: token === token.toUpperCase() ? "w" : "b",
          gelap: (file + rank) % 2 === 0,
        });
        file += 1;
      }
    }
    lebar = Math.max(lebar, file);
  });
  return { lebar, tinggi: baris.length, giliran: bidang[1] === "b" ? "b" : "w", petak };
}

/**
 * Jenis bidak untuk sebuah huruf FEN pada varian tertentu: hasil peta
 * `bidak` katalog bila ada, atau huruf itu sendiri untuk bidak biasa.
 */
export function jenisBidak(huruf, bidak) {
  return bidak?.[huruf] ?? huruf;
}

/**
 * Pasangan (dasar, lencana) untuk bidak khusus pada pratinjau: bidak digambar
 * sebagai bidak biasa yang paling menyerupai gerakannya, plus bidak kecil
 * sebagai penanda kekuatan tambahan (amazon = menteri + kuda, dan seterusnya).
 * Bidak biasa memakai dirinya sendiri tanpa lencana.
 */
export const DASAR_BIDAK = Object.freeze({
  amazon: Object.freeze(["q", "n"]),
  chancellor: Object.freeze(["r", "n"]),
  archbishop: Object.freeze(["b", "n"]),
  commoner: Object.freeze(["k", "p"]),
  royalKnight: Object.freeze(["n", "k"]),
});
