import { useEffect, useMemo, useState } from "react";
import { cariNamaPembukaan } from "../../../modul/analisis/buku.js";

/** Buku memakai cache modul bersama Report; nama diturunkan dari prefix riwayat. */
export default function useNamaPembukaan({ riwayat, indeks, aktif }) {
  const [pencari, setPencari] = useState(null);
  const adaLangkah = indeks > 0;
  useEffect(() => {
    if (!aktif || !adaLangkah || pencari) return undefined;
    let hidup = true;
    cariNamaPembukaan()
      .then((cari) => { if (hidup) setPencari(() => cari); })
      .catch(() => {}); // Kegagalan buku tidak boleh menghambat papan/notasi.
    return () => { hidup = false; };
  }, [aktif, adaLangkah, pencari]);
  return useMemo(() => {
    if (!pencari || !adaLangkah) return "";
    for (let i = Math.min(indeks, riwayat.length - 1); i > 0; i--) {
      const nama = riwayat[i]?.fen ? pencari(riwayat[i].fen) : "";
      if (typeof nama === "string" && nama.trim()) return nama.trim();
    }
    return "";
  }, [riwayat, indeks, pencari, adaLangkah]);
}
