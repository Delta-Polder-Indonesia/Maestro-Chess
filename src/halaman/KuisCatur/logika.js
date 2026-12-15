// Mekanik diadaptasi dari ChessClub, MIT © 2025–2026 Delta-Polder-Indonesia.
export const KUNCI_PERINGKAT = "maestro-kuis-peringkat-v1";
export function acak(daftar, random = Math.random) {
  const hasil = [...daftar];
  for (let i = hasil.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [hasil[i], hasil[j]] = [hasil[j], hasil[i]];
  }
  return hasil;
}
export function sesiBaru(soal, batas, random = Math.random) {
  return { fase: soal.length ? "main" : "pilih", soal: acak(soal, random).map((s) => ({ ...s, opsi: acak(s.pilihan.map((_, i) => i), random) })), indeks: 0, jawaban: [], batas: batas === 5 ? 5 : 3 };
}
export function transisi(sesi, aksi) {
  if (sesi.fase !== "main") return sesi;
  const soal = sesi.soal[sesi.indeks];
  const sudah = sesi.jawaban.length > sesi.indeks;
  if (aksi.jenis === "jawab" || aksi.jenis === "langkah") {
    if (sudah) return sesi;
    let entri;
    if (aksi.jenis === "langkah") {
      if (!soal.langkahBenar || !aksi.langkah) return sesi;
      const { from, to, promotion } = aksi.langkah;
      const benar = from === soal.langkahBenar.from && to === soal.langkahBenar.to && (!soal.langkahBenar.promotion || promotion === soal.langkahBenar.promotion);
      entri = { pilihan: null, benar };
    } else {
      if (!Number.isInteger(aksi.pilihan) || !soal.pilihan[aksi.pilihan]) return sesi;
      entri = { pilihan: aksi.pilihan, benar: aksi.pilihan === soal.kunci };
    }
    const jawaban = [...sesi.jawaban, entri];
    const selesai = jawaban.filter((j) => !j.benar).length >= sesi.batas;
    return { ...sesi, jawaban, fase: selesai ? "selesai" : "main" };
  }
  if (aksi.jenis === "lanjut" && sudah) return sesi.indeks + 1 === sesi.soal.length ? { ...sesi, fase: "selesai" } : { ...sesi, indeks: sesi.indeks + 1 };
  if (aksi.jenis === "menyerah") return { ...sesi, fase: sesi.jawaban.length ? "selesai" : "pilih" };
  return sesi;
}
function entriSah(p) {
  return p && typeof p.nama === "string" && p.nama.trim() && p.nama.length <= 60 && Number.isInteger(p.benar) && Number.isInteger(p.total) && p.total > 0 && p.total <= 10000 && p.benar >= 0 && p.benar <= p.total;
}
export function gabungPeringkat(daftar, masuk) {
  const nama = new Map();
  for (const p of [...(Array.isArray(daftar) ? daftar : []), masuk].filter(entriSah)) {
    const key = p.nama.trim();
    if (!nama.has(key) || nama.get(key).benar < p.benar) nama.set(key, { nama: key, benar: p.benar, total: p.total });
  }
  return [...nama.values()].sort((a, b) => b.benar - a.benar || a.nama.localeCompare(b.nama)).slice(0, 10);
}
export function bacaPeringkat(storage) {
  try { return gabungPeringkat(JSON.parse(storage?.getItem(KUNCI_PERINGKAT) ?? "[]")); } catch { return []; }
}
