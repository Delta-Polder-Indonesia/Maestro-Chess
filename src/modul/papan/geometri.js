/** Geometri papan murni. Kolom dan baris layar dimulai dari kiri atas (0..7). */
const LAJUR = "abcdefgh";

function orientasiValid(orientasi) {
  return orientasi === "w" || orientasi === "b";
}

/**
 * Orientasi visual bersama. Preferensi `auto` (atau nilai lama yang tidak
 * dikenal) mempertahankan fallback milik mode; w/b hanya mengubah tampilan,
 * bukan posisi, giliran, atau data partai.
 */
export function orientasiEfektif(preferensi, fallback = "w") {
  const orientasi = orientasiValid(preferensi) ? preferensi : fallback;
  return orientasi === "b" ? "b" : "w";
}

/** Petak aljabar ke koordinat layar, atau null bila input tidak valid. */
export function petakKeGrid(petak, orientasi) {
  if (typeof petak !== "string" || !/^[a-h][1-8]$/.test(petak) || !orientasiValid(orientasi)) return null;
  const file = LAJUR.indexOf(petak[0]);
  const rank = Number(petak[1]);
  return orientasi === "w" ? { kolom: file, baris: 8 - rank } : { kolom: 7 - file, baris: rank - 1 };
}

/** Pusat petak dalam viewBox 0..100, termasuk fallback orientasi adapter lama. */
export function pusatPetak(petak, orientasi) {
  const grid = petakKeGrid(petak, orientasi === "w" ? "w" : "b");
  if (grid) return { x: (grid.kolom + 0.5) * 12.5, y: (grid.baris + 0.5) * 12.5 };
  const kolom = LAJUR.indexOf(petak[0]);
  const baris = Number(petak[1]);
  const kolomLayar = orientasi === "w" ? kolom : 7 - kolom;
  return { x: (kolomLayar + 0.5) * 12.5, y: (orientasi === "w" ? 8 - baris + 0.5 : baris - 0.5) * 12.5 };
}

/** Koordinat layar ke petak aljabar, atau null di luar grid. */
export function gridKePetak(kolom, baris, orientasi) {
  if (!orientasiValid(orientasi) || !Number.isInteger(kolom) || !Number.isInteger(baris) || kolom < 0 || kolom > 7 || baris < 0 || baris > 7) return null;
  return orientasi === "w" ? LAJUR[kolom] + (8 - baris) : LAJUR[7 - kolom] + (baris + 1);
}

/** Warna petak kiri atas selalu terang pada kedua orientasi. */
export function petakTerang(kolom, baris) {
  return (kolom + baris) % 2 === 0;
}

/** Urutan 64 petak dalam grid layar, masing-masing dengan koordinat layar. */
export function daftarGridPapan(orientasi) {
  if (!orientasiValid(orientasi)) return [];
  return Array.from({ length: 64 }, (_, indeks) => {
    const kolom = indeks % 8;
    const baris = Math.floor(indeks / 8);
    return { petak: gridKePetak(kolom, baris, orientasi), kolom, baris };
  });
}

/**
 * Client coordinates ke petak berdasarkan DOMRect aktual. Sisi kiri/atas inklusif,
 * kanan/bawah eksklusif; tidak menjepit pointer di luar papan ke petak terdekat.
 */
export function titikKePetak(x, y, rect, orientasi) {
  if (!orientasiValid(orientasi) || !rect || ![x, y, rect.left, rect.top, rect.width, rect.height].every(Number.isFinite) || rect.width <= 0 || rect.height <= 0) return null;
  const dx = x - rect.left;
  const dy = y - rect.top;
  if (dx < 0 || dy < 0 || dx >= rect.width || dy >= rect.height) return null;
  return gridKePetak(Math.floor(dx / rect.width * 8), Math.floor(dy / rect.height * 8), orientasi);
}
