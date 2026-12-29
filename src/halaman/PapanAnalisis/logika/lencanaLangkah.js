import { kategoriReport, nilaiJalurReport } from "./penilaianReport.js";

const adaSkor = (nilai) => nilai && !nilai.adaBatas && (Number.isFinite(nilai.cp) || Number.isFinite(nilai.mate));

export function laporanJalurCocok(riwayat, laporan, kunciPengaturan) {
  const daftar = Array.isArray(riwayat) ? riwayat : [];
  if (!laporan || typeof laporan !== "object") return false;
  const kunciJalur = daftar.map((entri) => `${entri?.fen ?? ""}:${Boolean(entri?.klaimDraw)}`).join("|");
  if (laporan.kunciJalur !== undefined && laporan.kunciJalur !== kunciJalur) return false;
  if (kunciPengaturan !== undefined && laporan.kunciPengaturan !== kunciPengaturan) return false;
  const evaluasi = Array.isArray(laporan.evaluasi) ? laporan.evaluasi : [];
  return evaluasi.length === daftar.length
    && daftar.every((entri, i) => evaluasi[i]?.fen === entri?.fen);
}

export function ratingLaporanCocok(riwayat, indeks, laporan, kunciPengaturan) {
  if (!laporanJalurCocok(riwayat, laporan, kunciPengaturan)) return null;
  return kategoriReport(laporan.penilaian?.[indeks - 1]);
}

/**
 * getMoveRating membaca empat evaluasi sebelumnya; sacrifice langkah sebelumnya
 * direkonstruksi parseMove dari gerak legal. Jendela ini tetap, tidak mengikuti
 * celah cache. Skor UCI dan kandidat tetap relatif pihak yang bergilir.
 */
export async function nilaiLencanaLangkah(riwayat, indeks, evaluasi = [], laporan, openings, {
  cari, cache = new Map(), terminal = [], masihAktif = () => true,
} = {}) {
  if (indeks < 1 || !riwayat[indeks]?.to) return null;
  const report = ratingLaporanCocok(riwayat, indeks, laporan);
  if (report) return report;
  const awal = Math.max(0, indeks - 4);
  const skor = [];
  for (let i = awal; i <= indeks; i += 1) {
    if (!masihAktif()) return null;
    const fen = riwayat[i].fen;
    let nilai = terminal[i] ?? evaluasi[i] ?? cache.get(fen);
    if (!adaSkor(nilai) && cari) nilai = await cari(fen);
    if (!masihAktif() || !adaSkor(nilai)) return null;
    // Terminal bersifat jalur (klaim/pengulangan), bukan cache posisi umum.
    if (!terminal[i]) {
      if (cache.size >= 512) cache.delete(cache.keys().next().value);
      cache.set(fen, nilai);
    }
    skor.push(nilai);
  }
  const hasil = await nilaiJalurReport(riwayat.slice(awal, indeks + 1), skor, openings);
  return masihAktif() ? kategoriReport(hasil.at(-1)) : null;
}
