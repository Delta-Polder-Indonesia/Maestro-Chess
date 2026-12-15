import { JUMLAH_SOAL, pilihAcak, susunSoal } from "./turingLogika.js";

export const BATAS_TEKS = 1_000_000;
export const BATAS_KANDIDAT = 300;
export function periksaBatal(signal) {
  if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
}
/** Mesin disuntikkan agar aturan antrean dan pembatalan dapat diuji tanpa WASM. */
export async function siapkanSoal(kandidat, mesin, { signal, progres = () => {}, acak = Math.random } = {}) {
  const daftar = pilihAcak(kandidat, BATAS_KANDIDAT, acak);
  const hasil = [];
  periksaBatal(signal);
  await mesin.mulai();
  for (const [i, posisi] of daftar.entries()) {
    periksaBatal(signal);
    if (hasil.length >= JUMLAH_SOAL) break;
    progres({ diperiksa: i + 1, total: daftar.length, terkumpul: hasil.length });
    const { uci } = await mesin.cari({ fen: posisi.fen, kedalaman: 10 });
    periksaBatal(signal);
    const soal = susunSoal(posisi, uci, acak);
    if (soal) hasil.push(soal);
  }
  periksaBatal(signal);
  return hasil;
}
