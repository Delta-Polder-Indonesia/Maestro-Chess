/**
 * Nama kustom berkas riwayat (hasil dialog "Ubah berkas" layar File).
 *
 * Berkas di layar File bukan catatan yang dibuat pengguna: ia adalah kelompok
 * tetap dari riwayat main (`BERKAS_MAIN` / `BERKAS_BOTS` / `BERKAS_VARIAN` di
 * `kelompok.js`), jadi tidak ada kolom `nama` yang bisa ditulis ulang. Yang
 * diubah dialog hanyalah LABEL-nya, dan label itu disimpan sebagai peta
 * `berkasId -> nama` di localStorage — bukan perubahan skema IndexedDB, dan
 * mengikuti cara preferensi layar ini disimpan (`maestro-chess:berkas:*`).
 *
 * Semua fungsi tahan tanpa penyimpanan: mode penyamaran Safari dan render
 * server sama-sama mengembalikan peta kosong, bukan melempar.
 */

export const KUNCI_NAMA_BERKAS = "maestro-chess:berkas:nama:v1";
const MAKS_NAMA = 80;

const gudang = () => {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch (error) {
    console.error("Gagal mengakses penyimpanan nama berkas:", error);
    return null;
  }
};

/** Bersih untuk dipakai sebagai kunci objek: tanpa proto/constructor jahat. */
const idAman = (nilai) =>
  typeof nilai === "string" &&
  nilai &&
  !["__proto__", "prototype", "constructor"].includes(nilai);

/** Peta `berkasId -> nama` tersimpan; rusak/ kosong  peta {}. */
export function bacaNamaBerkas() {
  const mentah = gudang()?.getItem(KUNCI_NAMA_BERKAS);
  if (!mentah) return {};
  try {
    const objek = JSON.parse(mentah);
    if (!objek || typeof objek !== "object" || Array.isArray(objek)) return {};
    return Object.fromEntries(
      Object.entries(objek).filter(
        ([id, nama]) => idAman(id) && typeof nama === "string" && nama.trim(),
      ),
    );
  } catch (error) {
    console.error("Gagal membaca nama berkas:", error);
    return {};
  }
}

/** Nama untuk satu berkas, atau `null` bila belum pernah diubah. */
export function namaBerkasTersimpan(berkasId, peta = bacaNamaBerkas()) {
  return (idAman(berkasId) && peta[berkasId]) || null;
}

/**
 * Pasang nama kustom; nama kosong/ hanya spasi menghapus entri (berkas kembali
 * ke label bawaannya). Mengembalikan peta terbaru, atau `null` bila
 * penyimpanan tidak bisa ditulis.
 */
export function simpanNamaBerkas(berkasId, nama) {
  if (!idAman(berkasId)) return null;
  const peta = bacaNamaBerkas();
  const bersih = String(nama ?? "")
    .trim()
    .slice(0, MAKS_NAMA);
  if (bersih) peta[berkasId] = bersih;
  else delete peta[berkasId];
  const penyimpanan = gudang();
  if (!penyimpanan) return null;
  try {
    penyimpanan.setItem(KUNCI_NAMA_BERKAS, JSON.stringify(peta));
    return peta;
  } catch (error) {
    console.error("Gagal menyimpan nama berkas:", error);
    return null;
  }
}
