/**
 * Daftar akun yang pernah dipakai pada halaman Analisa (memakai penyimpanan.js).
 *
 * Meniru atom `sessions` pada En Croissant: daftar akun { platform, username }
 * yang ditampilkan sebagai kartu profil di kolom kiri layar akun. Disimpan
 * sebagai JSON di localStorage (kunci `kci-analisa-daftar-akun`) sehingga daftar
 * tetap ada meski halaman dimuat ulang — persis seperti perilaku akun pada
 * halaman akun referensi.
 */
import { bacaTeks, cobaBacaTeks, tulis } from "../../../modul/sesi/preferensi.js";

const KEY = "daftar-akun";

/** Bedakan daftar kosong dari kegagalan akses atau data yang rusak. */
export function cobaBacaDaftarAkun() {
  const dibaca = cobaBacaTeks(KEY);
  if (!dibaca.berhasil) return { berhasil: false, daftar: null };
  try {
    const daftar = dibaca.nilai === null ? [] : JSON.parse(dibaca.nilai);
    return Array.isArray(daftar) ? { berhasil: true, daftar } : { berhasil: false, daftar: null };
  } catch {
    return { berhasil: false, daftar: null };
  }
}

/** API lama tetap mengembalikan [] bila daftar tidak dapat dibaca. */
export function bacaDaftarAkun() {
  try {
    const mentah = bacaTeks(KEY, "[]");
    const pars = JSON.parse(mentah || "[]");
    return Array.isArray(pars) ? pars : [];
  } catch {
    return [];
  }
}

/** Tulis daftar akun penuh. */
export function simpanDaftarAkun(list) {
  return tulis(KEY, JSON.stringify(list));
}

/** Tambah akun bila daftar terbaca; null bila daftar tidak dapat dibaca. */
export function tambahKeDaftar(akun) {
  const dibaca = cobaBacaDaftarAkun();
  if (!dibaca.berhasil) return null;
  const list = dibaca.daftar;
  const ada = list.some(
    (a) =>
      a.platform === akun.platform &&
      String(a.username || "").toLowerCase() === String(akun.username || "").toLowerCase(),
  );
  const baru = ada ? list : [...list, akun];
  simpanDaftarAkun(baru);
  return baru;
}

/** Tambah hanya bila daftar terbaca dan tulisan berhasil. Akun yang sudah ada tidak ditulis ulang. */
export function cobaTambahKeDaftar(akun) {
  const dibaca = cobaBacaDaftarAkun();
  if (!dibaca.berhasil) return { status: "gagalBaca", daftar: null };
  const ada = dibaca.daftar.some((a) => a.platform === akun.platform &&
    String(a.username || "").toLowerCase() === String(akun.username || "").toLowerCase());
  if (ada) return { status: "berhasil", daftar: dibaca.daftar };
  const baru = [...dibaca.daftar, akun];
  if (!simpanDaftarAkun(baru)) return { status: "gagalTulis", daftar: dibaca.daftar };
  return { status: "berhasil", daftar: baru };
}

/** Hapus hanya bila daftar asli berhasil dibaca dan daftar baru disimpan. */
export function hapusDariDaftar(platform, username) {
  const dibaca = cobaBacaDaftarAkun();
  if (!dibaca.berhasil) return { tersimpan: false, daftar: [] };
  try {
    const lama = dibaca.daftar;
    const daftar = lama.filter(
      (a) => !(a.platform === platform &&
        String(a.username || "").toLowerCase() === String(username || "").toLowerCase()),
    );
    return { tersimpan: simpanDaftarAkun(daftar), daftar };
  } catch {
    return { tersimpan: false, daftar: [] };
  }
}
