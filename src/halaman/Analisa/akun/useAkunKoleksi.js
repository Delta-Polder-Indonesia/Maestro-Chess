import { useEffect, useState } from "react";
import { ambilSemuaKoleksi, langgananRevisi } from "../basisData.js";
import { cobaBacaDaftarAkun } from "./daftarAkun.js";

/** Segarkan data bersama ketika panel aktif atau basis data berubah. */
export function useAkunKoleksi(aktif = true) {
  const [bacaanAwal] = useState(() => cobaBacaDaftarAkun());
  const [akunTersimpan, setAkunTersimpan] = useState(() => bacaanAwal.daftar ?? []);
  const [galatDaftarAkun, setGalatDaftarAkun] = useState(!bacaanAwal.berhasil);
  const [koleksi, setKoleksi] = useState([]);
  const [galatBacaKoleksi, setGalatBacaKoleksi] = useState(false);
  const [ulangKoleksi, setUlangKoleksi] = useState(0);

  function cobaMuatDaftarAkun() {
    const hasil = cobaBacaDaftarAkun();
    setGalatDaftarAkun(!hasil.berhasil);
    if (hasil.berhasil) setAkunTersimpan(hasil.daftar);
  }

  useEffect(() => {
    if (!aktif) return undefined;
    let hidup = true;
    let permintaan = 0;
    function muat() {
      cobaMuatDaftarAkun();
      const nomor = ++permintaan;
      ambilSemuaKoleksi().then((daftar) => {
        if (hidup && nomor === permintaan) { setKoleksi(daftar); setGalatBacaKoleksi(false); }
      }).catch(() => {
        if (hidup && nomor === permintaan) setGalatBacaKoleksi(true);
      });
    }
    muat();
    const berhenti = langgananRevisi(muat);
    return () => { hidup = false; berhenti(); };
  }, [aktif, ulangKoleksi]);

  return { akunTersimpan, koleksi, galatDaftarAkun, cobaMuatDaftarAkun, galatBacaKoleksi, cobaMuatKoleksi: () => setUlangKoleksi((n) => n + 1) };
}
