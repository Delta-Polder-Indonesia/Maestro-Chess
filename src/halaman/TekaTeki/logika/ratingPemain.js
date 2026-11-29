/**
 * Rating pemain untuk mode "Soal Rating" — disimpan di perangkat, milik fitur.
 *
 * Satu objek Glicko (`rating`, `rd`, `vol`, `at`, `main`) ditambah riwayat
 * perubahan terakhir agar layar bisa menampilkan "+12" setelah menjawab.
 * Penyimpanan memakai fasad sesi yang aman (localStorage bisa diblokir); nilai
 * tetap hidup di state layar walau penyimpanan gagal.
 *
 * Catatan soal desain: rating ini personal untuk latihan, bukan rating game
 * sungguhan. Ia tidak menyentuh penyimpanan akun maupun data partai.
 */
import { bacaTeks, tulis } from "../../../modul/sesi/preferensi.js";
import {
  RATING_AWAL, normalkanRating, perbaruiRatingGlicko, ratingSah, RD_SOAL,
} from "../../../modul/tekaTeki/index.js";

/** Kunci penyimpanan; awalan `puzzle` mengikuti konvensi preferensi fitur ini. */
export const KUNCI_RATING = "puzzleRatingGlicko";
/** Kunci riwayat perubahan rating (maksimal 20 entri terakhir). */
export const KUNCI_DELTA = "puzzleRatingDelta";
/** Batas riwayat perubahan yang disimpan. */
export const MAKS_DELTA = 20;

/** Rating bawaan saat belum pernah menjawab satu soal pun. */
export function ratingAwal() {
  return { ...RATING_AWAL, main: 0 };
}

/** Apakah pemain sudah pernah menjawab soal (rating belum bergerak dari awal). */
export function belumPernahMain(rating) {
  const dasar = normalkanRating(rating);
  return (dasar.main ?? 0) === 0;
}

/** Baca rating tersimpan; data rusak jatuh ke rating awal, bukan NaN. */
export function bacaRatingPemain(baca = bacaTeks) {
  const mentah = baca(KUNCI_RATING, "");
  if (!mentah) return ratingAwal();
  try {
    const data = JSON.parse(mentah);
    // Angka polos ("1450") juga JSON yang sah, jadi bentuk angka harus
    // diterima di sini — bukan hanya di jalur galat.
    if (Number.isFinite(data) && typeof data === "number" && data > 0) {
      return normalkanRating({ ...RATING_AWAL, rating: data, main: 1 });
    }
    if (!ratingSah(data)) return ratingAwal();
    return normalkanRating(data);
  } catch {
    // Bukan JSON sama sekali (mis. "1.450"): coba sebagai angka biasa.
    const angka = Number(mentah);
    if (Number.isFinite(angka) && angka > 0) {
      return normalkanRating({ ...RATING_AWAL, rating: angka, main: 1 });
    }
    return ratingAwal();
  }
}

/** Simpan rating; kegagalan penyimpanan tidak boleh menghentikan latihan. */
export function simpanRatingPemain(rating, tulisKe = tulis) {
  try {
    tulisKe(KUNCI_RATING, JSON.stringify(normalkanRating(rating)));
  } catch {
    // Penyimpanan diblokir: latihan tetap jalan dengan nilai di memori.
  }
}

/** Riwayat perubahan rating (terbaru di depan), untuk daftar kecil di panel. */
export function bacaDelta(baca = bacaTeks) {
  const mentah = baca(KUNCI_DELTA, "");
  if (!mentah) return [];
  try {
    const data = JSON.parse(mentah);
    if (!Array.isArray(data)) return [];
    return data
      .filter((d) => d && Number.isFinite(Number(d.delta)))
      .slice(0, MAKS_DELTA)
      .map((d) => ({ delta: Math.round(Number(d.delta)), dari: Number(d.dari) || 0, ke: Number(d.ke) || 0, waktu: Number(d.waktu) || 0 }));
  } catch {
    return [];
  }
}

/** Catat satu perubahan rating di depan riwayat, dipotong ke MAKS_DELTA. */
export function catatDelta(riwayat, { delta, dari, ke, waktu = Date.now() }, tulisKe = tulis) {
  if (!Number.isFinite(Number(delta)) || Number(delta) === 0) return riwayat ?? [];
  const baru = [{ delta: Math.round(Number(delta)), dari, ke, waktu }, ...(riwayat ?? [])].slice(0, MAKS_DELTA);
  try {
    tulisKe(KUNCI_DELTA, JSON.stringify(baru));
  } catch {
    // idem: riwayat hanya pelengkap tampilan.
  }
  return baru;
}

/**
 * Hitung rating setelah satu soal dijawab.
 *
 * Soal diperlakukan sebagai lawan ber-rating soalnya sendiri dengan RD tetap
 * (RD_SOAL): soal sudah "teruji" karena ratingnya berasal dari basis data, jadi
 * ketidakpastiannya kecil dan hasilnya terutama menggerakkan rating pemain.
 *
 * @param {{rating:number,rd:number,vol:number}} rating rating pemain sekarang
 * @param {{rating?:number|null}} soal soal yang baru dijawab
 * @param {boolean} benar
 * @param {number} sekarang
 * @returns {{rating:object|null, delta:number}} `rating: null` bila soal tidak berating
 */
export function hitungRatingSetelahSoal(rating, soal, benar, sekarang = Date.now()) {
  const ratingSoal = Number(soal?.rating);
  // Soal tanpa rating (mis. sumber harian) tidak boleh menggerakkan rating:
  // tidak ada lawan yang bisa diukur, jadi lebih jujur tidak menghitung apa pun.
  if (!Number.isFinite(ratingSoal) || ratingSoal <= 0) return { rating: null, delta: 0 };
  const hasil = perbaruiRatingGlicko(rating, { rating: ratingSoal, rd: RD_SOAL }, benar ? 1 : 0, sekarang);
  return { rating: hasil, delta: hasil.delta };
}
