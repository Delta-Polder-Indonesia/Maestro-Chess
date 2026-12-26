/** Geometri papan murni. Kolom dan baris layar dimulai dari kiri atas. */
const LAJUR = "abcdefgh";
const LAJUR_BESAR = "abcdefghijkl";

function orientasiValid(orientasi) {
  return orientasi === "w" || orientasi === "b";
}

function dimensiValid(dimensi) {
  const width = dimensi?.width ?? 8;
  const height = dimensi?.height ?? 8;
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 || width > 12 || height > 12) return null;
  return { width, height };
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

/** Petak aljabar ke koordinat layar, atau null untuk input tidak valid. */
export function petakKeGrid(petak, orientasi, dimensi) {
  if (!orientasiValid(orientasi)) return null;
  // Jalur standar tetap persis seperti kontrak lama, termasuk penolakan
  // leading-zero, file di luar a–h, dan rank di luar 1–8.
  if (!dimensi) {
    if (typeof petak !== "string" || !/^[a-h][1-8]$/.test(petak)) return null;
    const file = LAJUR.indexOf(petak[0]);
    const rank = Number(petak[1]);
    return orientasi === "w" ? { kolom: file, baris: 8 - rank } : { kolom: 7 - file, baris: rank - 1 };
  }
  const ukuran = dimensiValid(dimensi);
  if (!ukuran || typeof petak !== "string") return null;
  const cocok = /^([a-l])(\d+)$/.exec(petak);
  if (!cocok) return null;
  const file = LAJUR_BESAR.indexOf(cocok[1]);
  const rank = Number(cocok[2]);
  if (cocok[2] !== String(rank) || file >= ukuran.width || rank < 1 || rank > ukuran.height) return null;
  return orientasi === "w"
    ? { kolom: file, baris: ukuran.height - rank }
    : { kolom: ukuran.width - 1 - file, baris: rank - 1 };
}

/** Pusat petak dalam viewBox 0..100, termasuk fallback adapter lama. */
export function pusatPetak(petak, orientasi) {
  const grid = petakKeGrid(petak, orientasi === "w" ? "w" : "b");
  if (grid) return { x: (grid.kolom + 0.5) * 12.5, y: (grid.baris + 0.5) * 12.5 };
  const kolom = LAJUR.indexOf(petak[0]);
  const baris = Number(petak[1]);
  const kolomLayar = orientasi === "w" ? kolom : 7 - kolom;
  return { x: (kolomLayar + 0.5) * 12.5, y: (orientasi === "w" ? 8 - baris + 0.5 : baris - 0.5) * 12.5 };
}

/** Koordinat layar ke petak aljabar, atau null di luar grid. */
export function gridKePetak(kolom, baris, orientasi, dimensi) {
  if (!orientasiValid(orientasi)) return null;
  if (!dimensi) {
    if (!Number.isInteger(kolom) || !Number.isInteger(baris) || kolom < 0 || kolom > 7 || baris < 0 || baris > 7) return null;
    return orientasi === "w" ? LAJUR[kolom] + (8 - baris) : LAJUR[7 - kolom] + (baris + 1);
  }
  const ukuran = dimensiValid(dimensi);
  if (!ukuran || !Number.isInteger(kolom) || !Number.isInteger(baris) || kolom < 0 || baris < 0 || kolom >= ukuran.width || baris >= ukuran.height) return null;
  return orientasi === "w"
    ? LAJUR_BESAR[kolom] + (ukuran.height - baris)
    : LAJUR_BESAR[ukuran.width - 1 - kolom] + (baris + 1);
}

/** Warna petak kiri atas selalu terang pada kedua orientasi. */
export function petakTerang(kolom, baris) {
  return (kolom + baris) % 2 === 0;
}

/** Urutan petak dalam grid layar, masing-masing dengan koordinat layar. */
export function daftarGridPapan(orientasi, dimensi) {
  if (!orientasiValid(orientasi)) return [];
  if (!dimensi) {
    return Array.from({ length: 64 }, (_, indeks) => {
      const kolom = indeks % 8;
      const baris = Math.floor(indeks / 8);
      return { petak: gridKePetak(kolom, baris, orientasi), kolom, baris };
    });
  }
  const ukuran = dimensiValid(dimensi);
  if (!ukuran) return [];
  return Array.from({ length: ukuran.width * ukuran.height }, (_, indeks) => {
    const kolom = indeks % ukuran.width;
    const baris = Math.floor(indeks / ukuran.width);
    return { petak: gridKePetak(kolom, baris, orientasi, ukuran), kolom, baris };
  });
}

/**
 * Client coordinates ke petak berdasarkan DOMRect aktual. Sisi kiri/atas
 * inklusif, kanan/bawah eksklusif; pointer di luar tidak dijepit.
 */
export function titikKePetak(x, y, rect, orientasi, dimensi) {
  if (!orientasiValid(orientasi) || !rect || ![x, y, rect.left, rect.top, rect.width, rect.height].every(Number.isFinite) || rect.width <= 0 || rect.height <= 0) return null;
  const ukuran = dimensi ? dimensiValid(dimensi) : { width: 8, height: 8 };
  if (!ukuran) return null;
  const dx = x - rect.left;
  const dy = y - rect.top;
  if (dx < 0 || dy < 0 || dx >= rect.width || dy >= rect.height) return null;
  return gridKePetak(
    Math.floor(dx / rect.width * ukuran.width),
    Math.floor(dy / rect.height * ukuran.height),
    orientasi,
    dimensi,
  );
}
