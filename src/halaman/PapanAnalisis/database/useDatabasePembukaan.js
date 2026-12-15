import { useEffect, useMemo, useState } from "react";
import { muatGarisPembukaan } from "../../../modul/analisis/garisPembukaan.js";
import { cocokkanPembukaan } from "./pembukaan.js";

/**
 * Buku pembukaan lokal untuk tab Database › Lokal › Pembukaan.
 * `moves` = langkah UCI dari posisi awal sampai posisi yang sedang dilihat.
 * Hasil: status + garis terpanjang yang cocok (`terbaik`) dan daftar garis
 * lanjutan populer (`lanjutan`, maks 50) + `totalGaris` (jumlah semua cocok).
 */
export function useDatabasePembukaan({ aktif, moves }) {
  const [garis, setGaris] = useState(null);
  const [status, setStatus] = useState("kosong");
  const [galat, setGalat] = useState("");

  useEffect(() => {
    if (!aktif || garis) return undefined;
    let hidup = true;
    setStatus("memuat");
    muatGarisPembukaan()
      .then((data) => { if (!hidup) return; setGaris(Array.isArray(data) ? data : []); setStatus("siap"); })
      .catch((error) => { if (!hidup) return; setGalat(String(error?.message ?? error)); setStatus("galat"); });
    return () => { hidup = false; };
  }, [aktif, garis]);

  const prefix = useMemo(() => (Array.isArray(moves) ? moves.filter(Boolean) : []).join(" "), [moves]);
  const hasil = useMemo(
    () => (garis ? cocokkanPembukaan(garis, prefix === "" ? [] : prefix.split(" "), 50) : null),
    [garis, prefix],
  );

  return {
    status: garis ? "siap" : status,
    galat,
    terbaik: hasil?.terbaik ?? null,
    lanjutan: hasil?.lanjutan ?? [],
    totalGaris: hasil?.totalGaris ?? 0,
  };
}
