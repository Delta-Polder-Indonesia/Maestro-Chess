import { useCallback, useEffect, useState } from "react";

/** State hanya untuk hover; posisi dan navigasi tetap milik riwayat kanonis. */
export default function usePratinjauNotasi({ riwayat, indeks, aktif, duaKolom, pohon, pratinjauAktif = false }) {
  const [pratinjau, setPratinjau] = useState(null);
  const tutup = useCallback(() => setPratinjau(null), []);
  const tampilkan = (event, gerak) => {
    if (!aktif || !pratinjauAktif || !gerak?.fen || !event.currentTarget?.getBoundingClientRect) return;
    const rect = event.currentTarget.getBoundingClientRect();
    setPratinjau({ gerak, riwayat, indeks, rect: { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom, width: rect.width } });
  };
  useEffect(tutup, [riwayat, indeks, aktif, duaKolom, pohon, pratinjauAktif, tutup]);
  useEffect(() => {
    if (!pratinjau || typeof window === "undefined") return undefined;
    const keyboard = (event) => { if (event.key === "Escape") tutup(); };
    window.addEventListener("scroll", tutup, true);
    window.addEventListener("resize", tutup);
    window.addEventListener("keydown", keyboard);
    return () => {
      window.removeEventListener("scroll", tutup, true);
      window.removeEventListener("resize", tutup);
      window.removeEventListener("keydown", keyboard);
    };
  }, [pratinjau, tutup]);
  return { tampilkan, tutup, pratinjau: aktif && pratinjauAktif && pratinjau?.riwayat === riwayat && pratinjau?.indeks === indeks ? pratinjau : null };
}
