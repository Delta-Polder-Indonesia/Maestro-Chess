import { gridKePetak, petakKeGrid } from "./geometri.js";

/** State gesture saja; tidak membaca DOM, memeriksa legalitas, atau memutar animasi. */
export function mulaiSeretPapan({ dari, x, y, pointerId, terpilihSebelumnya = false, metode = "jarak", ambang = 5, ambangInklusif = false }) {
  return { dari, x0: x, y0: y, pointerId, terpilihSebelumnya, metode, ambang, ...(ambangInklusif ? { ambangInklusif: true } : {}), pindah: false };
}

/** Event dengan pointer lain tidak boleh menyelesaikan atau membatalkan gesture. */
export function pointerSeretCocok(seret, pointerId) {
  return !!seret && (seret.pointerId == null || pointerId == null || seret.pointerId === pointerId);
}

/** Perubahan kumulatif: melewati ambang/lari dari petak tetap tercatat saat kembali. */
export function perbaruiSeretPapan(seret, { x, y, petak } = {}) {
  if (!seret) return null;
  const jarak = Math.hypot(x - seret.x0, y - seret.y0);
  const melewati = seret.ambangInklusif ? jarak >= seret.ambang : jarak > seret.ambang;
  const pindah = seret.metode === "petak" ? petak !== seret.dari : melewati;
  return pindah && !seret.pindah ? { ...seret, pindah: true } : seret;
}

/**
 * Keluaran gesture; adapter menentukan fallback di luar papan. Mode editor
 * dapat menerima tujuan null, sementara papan langkah mempertahankan asal.
 */
export function akhiriSeretPapan(seret, { petak = null, editor = false } = {}) {
  if (!seret) return null;
  const tujuan = editor && seret.pindah ? petak : petak || seret.dari;
  return {
    jenis: "lepas", dari: seret.dari, tujuan, pindah: seret.pindah,
    klikUlang: !seret.pindah && tujuan === seret.dari && seret.terpilihSebelumnya,
    batalPilihan: (!petak || petak === seret.dari) && (seret.terpilihSebelumnya || seret.pindah),
  };
}

export function batalkanSeretPapan(seret) {
  return seret ? { jenis: "batal", dari: seret.dari, pointerId: seret.pointerId } : null;
}

/**
 * Navigasi grid layar; Home/End opsional karena Report tidak memilikinya.
 * Dimensi opsional hanya untuk papan varian; tanpa dimensi tetap 8×8.
 * @param {string} petak
 * @param {string} orientasi
 * @param {string} tombol
 * @param {{ homeEnd?: boolean, width?: number, height?: number, clamp?: boolean }} [options]
 */
export function petakKeyboard(petak, orientasi, tombol, { homeEnd = false, width, height, clamp = false } = {}) {
  const dimensi = width !== undefined || height !== undefined ? { width, height } : undefined;
  const grid = petakKeGrid(petak, orientasi, dimensi);
  if (!grid) return null;
  let { kolom, baris } = grid;
  if (tombol === "ArrowLeft") kolom--;
  else if (tombol === "ArrowRight") kolom++;
  else if (tombol === "ArrowUp") baris--;
  else if (tombol === "ArrowDown") baris++;
  else if (homeEnd && tombol === "Home") kolom = 0;
  else if (homeEnd && tombol === "End") kolom = (dimensi?.width ?? 8) - 1;
  else return null;
  if (clamp) {
    const ukuran = dimensi ?? { width: 8, height: 8 };
    kolom = Math.max(0, Math.min(ukuran.width - 1, kolom));
    baris = Math.max(0, Math.min(ukuran.height - 1, baris));
  }
  return gridKePetak(kolom, baris, orientasi, dimensi);
}

/** Format intent yang sudah digunakan consumer; validasi langkah tetap di adapter. */
export function buatIntentLangkah(from, to, promotion) {
  return promotion ? { from, to, promotion } : { from, to };
}

/** Pointer capture adalah fasilitas browser opsional; gagal capture bukan error fatal. */
export function tangkapPointer(target, pointerId) {
  try { target?.setPointerCapture(pointerId); } catch { /* tidak tersedia/tidak aktif */ }
}

export function lepasPointer(target, pointerId, { hanyaJikaDitangkap = false } = {}) {
  try {
    if (!hanyaJikaDitangkap || target?.hasPointerCapture(pointerId)) target?.releasePointerCapture(pointerId);
  } catch { /* sudah dilepas atau tidak tersedia */ }
}

/** Mengelola satu gesture aktif dan satu klik kompatibilitas yang ditunda. */
export function buatControllerInteraksi() {
  let aktif = null;
  let target = null;
  let klikTertunda = false;
  let bersih = null;
  function bersihkan(gesture = aktif) {
    const selesai = bersih;
    bersih = null;
    selesai?.();
    if (gesture?.pointerId != null) lepasPointer(target, gesture.pointerId);
    target = null;
  }
  return {
    get aktif() { return aktif; },
    mulai(data, captureTarget) {
      if (aktif) return false;
      aktif = mulaiSeretPapan(data);
      target = captureTarget ?? null;
      if (target && data.pointerId != null) tangkapPointer(target, data.pointerId);
      return true;
    },
    gerak(data) {
      if (!pointerSeretCocok(aktif, data.pointerId)) return false;
      aktif = perbaruiSeretPapan(aktif, data);
      return true;
    },
    lepas(data = {}) {
      if (!pointerSeretCocok(aktif, data.pointerId)) return null;
      const hasil = akhiriSeretPapan(aktif, data);
      const lama = aktif;
      aktif = null;
      bersihkan(lama);
      return hasil;
    },
    batal(pointerId) {
      if (!pointerSeretCocok(aktif, pointerId)) return null;
      const hasil = batalkanSeretPapan(aktif);
      const lama = aktif;
      aktif = null;
      bersihkan(lama);
      return hasil;
    },
    pasangListeners(targetDokumen, daftar) {
      if (!aktif) return;
      bersih?.();
      for (const [jenis, handler, opsi] of daftar) targetDokumen.addEventListener(jenis, handler, opsi);
      bersih = () => { for (const [jenis, handler, opsi] of daftar) targetDokumen.removeEventListener(jenis, handler, opsi); };
    },
    tundaKlik() { klikTertunda = true; },
    resetKlik() { klikTertunda = false; },
    ambilKlik() { const hasil = klikTertunda; klikTertunda = false; return hasil; },
    get klikTertunda() { return klikTertunda; },
  };
}

/** Klasifikasi seleksi; kemampuan dan legalitas diberikan oleh adapter. */
export function aksiPilihan({ terpilih, petak, tujuan = false, dapatDipilih = false }) {
  if (terpilih === petak) return "batal";
  if (terpilih && tujuan) return "tujuan";
  if (dapatDipilih) return "pilih";
  return terpilih ? "lain" : "kosong";
}
