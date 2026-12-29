/**
 * Pemuat malas data teka-teki (pola buku pembukaan: satu janji in-flight per
 * sumber, kegagalan tidak di-cache, URL lewat berkasPublik + versi cache).
 *
 * Sumber: public/data/teka-teki.json (skakmat), teka-teki-video.json (video),
 * teka-teki-harian/<tahun>.json (harian), teka-teki-rating.json (rating).
 * Hanya berkas yang diminta diunduh — data harian tidak dimuat sekaligus 20
 * tahun, dan subset rating tidak ikut mengunduh kolam skakmat yang besar.
 *
 * Modul ini satu-satunya lapisan yang menyentuh jaringan untuk teka-teki;
 * logika lain tetap murni agar mudah diuji.
 */
import { berkasPublik } from "../../lib/asets.js";
import { normalisasiBerkas } from "./soal.js";

/** Naikkan bila berkas data berubah agar cache peramban tidak menahan versi lama. */
export const VERSI_DATA = "2026-11-30";

export const JENIS_SOAL = Object.freeze({
  SKAKMAT: "skakmat", VIDEO: "video", HARIAN: "harian", RATING: "rating",
});

const janji = new Map();

// Rentang tahun snapshot harian yang dikirim di public/data/teka-teki-harian.
// Dipakai bila pemanggil tidak menyebut tahun atau mengirim tahun di luar arsip.
//
// ROTASI TAHUN: bila berkas tahun baru ditambahkan ke arsip, naikkan
// TAHUN_HARIAN_TERBARU ke tahun itu (dan perbarui terbaru.json). Tahun yang
// melebihi batas tidak lagi dijepit diam-diam ke tahun terakhir: ia jatuh ke
// snapshot terbaru.json — berkas soal-soal harian paling baru yang selalu
// ikut terpublikasi — dengan satu peringatan konsol, supaya arsip yang beku
// terlihat jelas, bukan menyajikan soal lama seolah soal hari ini.
const TAHUN_HARIAN_AWAL = 2007;
export const TAHUN_HARIAN_TERBARU = 2026;

/** Segmen berkas harian untuk satu tahun: angka tahun dalam arsip, atau "terbaru". */
function segmenHarian(tahun) {
  if (tahun === null || tahun === undefined || tahun === "") return String(TAHUN_HARIAN_TERBARU);
  const angka = Number(tahun);
  if (!Number.isFinite(angka)) return String(TAHUN_HARIAN_TERBARU);
  const bulat = Math.trunc(angka);
  if (bulat > TAHUN_HARIAN_TERBARU) {
    console.warn(
      `Arsip teka-teki harian berhenti di ${TAHUN_HARIAN_TERBARU}; tahun ${bulat} memakai snapshot terbaru.json.`,
    );
    return "terbaru";
  }
  return String(Math.max(TAHUN_HARIAN_AWAL, bulat));
}

function jalurSumber(jenis, segmen) {
  if (jenis === JENIS_SOAL.VIDEO) return "data/teka-teki-video.json";
  if (jenis === JENIS_SOAL.HARIAN) return `data/teka-teki-harian/${segmen}.json`;
  if (jenis === JENIS_SOAL.RATING) return "data/teka-teki-rating.json";
  return "data/teka-teki.json";
}

async function unduh(jenis, segmen) {
  const jalur = jalurSumber(jenis, segmen);
  try {
    const respon = await fetch(`${berkasPublik(jalur)}?v=${VERSI_DATA}`);
    if (!respon.ok) throw new Error(`HTTP ${respon.status} saat memuat ${jalur}`);
    const data = await respon.json();
    return normalisasiBerkas(data, jenis);
  } catch (error) {
    console.error("Gagal memuat data teka-teki:", error);
    return [];
  }
}

/**
 * Muat daftar soal baku untuk satu sumber. Panggilan berikutnya memakai janji
 * yang sama; hasil kosong (unduhan gagal) tidak di-cache agar bisa dicoba lagi.
 *
 * @param {"skakmat"|"video"|"harian"|"rating"} jenis
 * @param {{tahun?: number}} [opsi]
 */
export function muatSoal(jenis = JENIS_SOAL.SKAKMAT, { tahun } = {}) {
  const segmen = jenis === JENIS_SOAL.HARIAN ? segmenHarian(tahun) : null;
  const kunci = jenis === JENIS_SOAL.HARIAN ? `${jenis}:${segmen}` : jenis;
  if (!janji.has(kunci)) {
    janji.set(kunci, unduh(jenis, segmen).then((daftar) => {
      if (!daftar.length) janji.delete(kunci);
      return daftar;
    }));
  }
  return janji.get(kunci);
}

/** Kosongkan cache (dipakai uji dan saat sumber data diganti pengguna). */
export function resetCacheSoal() {
  janji.clear();
}
