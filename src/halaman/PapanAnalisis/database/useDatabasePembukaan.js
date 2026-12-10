import { useEffect, useMemo, useState } from "react";
import { berkasPublik } from "../../../lib/asets.js";
import { cocokkanPembukaan } from "./pembukaan.js";

/*
 * Muat buku pembukaan sekali per sesi (cache modul), sama seperti
 * bukuPembukaan.js di modul analisis — tab Database dibuka berkali-kali
 * tanpa memicu fetch ulang. Gagal memuat dilaporkan dan bisa dicoba lagi
 * pada kunjungan berikut (janji cache di-reset saat galat).
 */
let janji = null;

function muatGaris() {
  if (!janji) {
    janji = fetch(berkasPublik("data/buku-pembukaan.json"))
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .catch((gagal) => { janji = null; throw gagal; });
  }
  return janji;
}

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
    muatGaris()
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
