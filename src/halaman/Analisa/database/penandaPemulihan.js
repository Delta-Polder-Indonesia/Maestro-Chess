/**
 * Penanda persisten untuk protokol pemulihan snapshot. Semua mutasi penanda
 * harus dilakukan di bawah lock basis yang sama dengan pemulihan dan tulisan.
 * Pemulihan memasang penanda sebelum transaksi dan menghapusnya setelah
 * cadangan selesai dibersihkan; mutasi memeriksa status di bawah lock.
 */
export const KUNCI_PENANDA_PEMULIHAN = "maestro-analisa-pemulihan-snapshot-v1";
const NILAI_PENANDA = "tertunda-v1";

/** Status yang tidak terbaca bukan berarti bersih. */
export function bacaPenandaPemulihan() {
  try {
    if (typeof localStorage === "undefined") return "tidakTerbaca";
    return localStorage.getItem(KUNCI_PENANDA_PEMULIHAN) === null ? "bersih" : "tertunda";
  } catch {
    return "tidakTerbaca";
  }
}

/** Tulis sebelum pemulihan; jangan menimpa penanda yang tidak dikenal. */
export function mulaiPenandaPemulihan() {
  try {
    if (typeof localStorage === "undefined") return false;
    const lama = localStorage.getItem(KUNCI_PENANDA_PEMULIHAN);
    if (lama !== null) return lama === NILAI_PENANDA;
    localStorage.setItem(KUNCI_PENANDA_PEMULIHAN, NILAI_PENANDA);
    return true;
  } catch {
    return false;
  }
}

/** Panggil hanya setelah cadangan yang relevan dibuktikan aman dibersihkan. */
export function hapusPenandaPemulihan() {
  try {
    if (typeof localStorage === "undefined") return false;
    const lama = localStorage.getItem(KUNCI_PENANDA_PEMULIHAN);
    if (lama === null) return true;
    if (lama !== NILAI_PENANDA) return false;
    localStorage.removeItem(KUNCI_PENANDA_PEMULIHAN);
    return true;
  } catch {
    return false;
  }
}
