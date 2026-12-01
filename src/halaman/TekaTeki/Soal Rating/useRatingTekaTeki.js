/**
 * Rating Glicko-2 untuk sesi latihan — pembungkus state di atas `ratingPemain.js`.
 *
 * Dipakai layar Teka-Teki: rating dibaca sekali saat layar dibuka, lalu setiap
 * soal yang selesai dijawab menggerakkannya (hanya bila soalnya berating).
 * Hook ini tidak memuat soal dan tidak menyentuh papan; ia hanya menjaga angka
 * rating dan riwayat kecilnya, sehingga aturan main tetap di modul bersama.
 */
import { useCallback, useState } from "react";
import {
  bacaDelta, bacaRatingPemain, catatDelta, hitungRatingSetelahSoal, simpanRatingPemain,
} from "./ratingPemain.js";

export default function useRatingTekaTeki() {
  const [rating, setRating] = useState(() => bacaRatingPemain());
  const [riwayat, setRiwayat] = useState(() => bacaDelta());
  // Selisih hasil soal terakhir, untuk ditampilkan sekali ("+12" / "−7").
  const [deltaTerakhir, setDeltaTerakhir] = useState(null);

  /**
   * Catat hasil satu soal. Mengembalikan selisih rating (0 bila soal tidak
   * berating atau hasilnya tidak mengubah apa pun).
   */
  const catatHasil = useCallback((soal, benar) => {
    /*
     * Perhitungan dilakukan LANGSUNG dari `rating` saat ini, bukan di dalam
     * pembaruan fungsional `setRating`. Alasannya bug nyata yang sempat terjadi:
     * updater fungsional dijalankan React secara tertunda, sehingga nilai
     * `selisih` yang disimpan di dalamnya masih 0 saat `setDeltaTerakhir`
     * dipanggil — hanya panggilan pertama terlihat selisihnya.
     */
    const { rating: baru, delta } = hitungRatingSetelahSoal(rating, soal, benar);
    // Soal tanpa rating (mis. sumber harian): tidak ada lawan yang diukur.
    if (!baru) {
      setDeltaTerakhir(null);
      return 0;
    }
    simpanRatingPemain(baru);
    setRating(baru);
    setRiwayat((daftar) => catatDelta(daftar, { delta, dari: rating.rating, ke: baru.rating }));
    setDeltaTerakhir(delta || null);
    return delta;
  }, [rating]);

  /** Bersihkan penanda selisih (mis. saat soal baru dibuka). */
  const lupakanDelta = useCallback(() => setDeltaTerakhir(null), []);

  return {
    rating,
    riwayat,
    deltaTerakhir,
    catatHasil,
    lupakanDelta,
    /** Rating yang dipakai untuk memilih soal berikutnya. */
    ratingBerlaku: rating.rating,
  };
}
