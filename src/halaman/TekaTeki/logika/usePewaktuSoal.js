/**
 * Hook pewaktu per-soal untuk sesi Teka-Teki biasa (Review/Skakmat/Video).
 *
 * Mengelola akumulasi waktu sebelum jeda (`terekam`), titik mulai segmen aktif
 * (`mulai`), pembekuan/kelanjutan saat sakelar `catatWaktuSoal` diubah di tengah
 * soal, serta interval tampilan `200 ms` yang hanya dipasang saat soal aktif.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { STATUS_SOAL } from "../../../modul/tekaTeki/index.js";

const INTERVAL_PEWAKTU_SOAL = 200;

export default function usePewaktuSoal({
  catatWaktuSoal,
  soal,
  belumSelesai,
  pembukaBerjalan,
  status,
}) {
  const [mulai, setMulai] = useState(null);
  const [waktu, setWaktu] = useState(0);
  const terekam = useRef(0);
  const mulaiRef = useRef(null);
  mulaiRef.current = mulai;

  const resetPewaktu = useCallback((waktuAwal = 0, hidup = false) => {
    const sekarang = hidup ? Date.now() : null;
    terekam.current = waktuAwal;
    mulaiRef.current = sekarang;
    setWaktu(waktuAwal);
    setMulai(sekarang);
  }, []);

  const bekukanPewaktu = useCallback(() => {
    const dipakai = terekam.current + (mulaiRef.current !== null ? Date.now() - mulaiRef.current : 0);
    terekam.current = dipakai;
    mulaiRef.current = null;
    setWaktu(dipakai);
    setMulai(null);
    return dipakai;
  }, []);

  // Nyalakan/matikan pencatatan di tengah soal tanpa menghitung durasi jeda.
  useEffect(() => {
    const berjalan = mulaiRef.current;
    if (!catatWaktuSoal) {
      if (berjalan !== null) {
        terekam.current += Date.now() - berjalan;
        mulaiRef.current = null;
        setWaktu(terekam.current);
        setMulai(null);
      }
      return;
    }
    if (berjalan === null && soal && belumSelesai && !pembukaBerjalan && status === STATUS_SOAL.BELUM) {
      const sekarang = Date.now();
      mulaiRef.current = sekarang;
      setMulai(sekarang);
    }
  }, [catatWaktuSoal, belumSelesai, status, soal, pembukaBerjalan]);

  // Interval hanya hidup saat pewaktu benar-benar berjalan.
  useEffect(() => {
    if (!catatWaktuSoal || !belumSelesai || mulai === null) return undefined;
    const id = setInterval(() => setWaktu(terekam.current + (Date.now() - mulai)), INTERVAL_PEWAKTU_SOAL);
    return () => clearInterval(id);
  }, [catatWaktuSoal, belumSelesai, mulai]);

  return {
    waktu,
    resetPewaktu,
    bekukanPewaktu,
  };
}
