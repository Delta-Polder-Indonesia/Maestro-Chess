/**
 * Hook permainan varian dua pemain lokal. Menjadi satu-satunya jembatan ke
 * `src/modul/variasi` (pekerja ffish): membuat partai, mendorong langkah,
 * mundur, dan membuang papan saat layar ditutup. Pekerja disuntikkan lewat
 * argumen untuk uji; produksi memakai klien bersama sehingga WASM dimuat
 * sekali per sesi.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { klienAturan, tentukanAkhir } from "../../modul/variasi/index.js";
import { namaMesin } from "./katalog.js";

export function usePermainan(varian, klien) {
  const [snap, setSnap] = useState(null);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState(null);
  const gidRef = useRef(null);

  const ambilKlien = useCallback(() => klien ?? klienAturan(), [klien]);

  const buatBaru = useCallback(async () => {
    setSibuk(true);
    setGalat(null);
    try {
      const aktif = ambilKlien();
      if (gidRef.current != null) {
        aktif.hapus(gidRef.current).catch(() => {});
        gidRef.current = null;
      }
      const hasil = await aktif.buat(namaMesin(varian));
      gidRef.current = hasil.gid;
      setSnap(hasil.snap);
    } catch (e) {
      setGalat(String(e?.message || e));
      setSnap(null);
    } finally {
      setSibuk(false);
    }
  }, [ambilKlien, varian]);

  // `buatBaru` stabil selama varian & klien tidak berubah; efek ini
  // menciptakan partai sekali per kunjungan layar dan membuangnya saat
  // papan ditinggalkan (bebaskan memori WASM di pekerja).
  useEffect(() => {
    buatBaru();
    return () => {
      if (gidRef.current != null) ambilKlien().hapus(gidRef.current).catch(() => {});
      gidRef.current = null;
    };
  }, [buatBaru, ambilKlien]);

  const langkah = useCallback(
    async (uci) => {
      if (gidRef.current == null || sibuk) return null;
      setSibuk(true);
      try {
        const hasil = await ambilKlien().langkah(gidRef.current, uci);
        setSnap(hasil.snap);
        return hasil;
      } catch (e) {
        setGalat(String(e?.message || e));
        return null;
      } finally {
        setSibuk(false);
      }
    },
    [ambilKlien, sibuk]
  );

  const mundur = useCallback(
    async (n = 1) => {
      if (gidRef.current == null || sibuk) return;
      setSibuk(true);
      try {
        const hasil = await ambilKlien().mundur(gidRef.current, n);
        setSnap(hasil.snap);
      } catch (e) {
        setGalat(String(e?.message || e));
      } finally {
        setSibuk(false);
      }
    },
    [ambilKlien, sibuk]
  );

  // Penafsiran akhir permainan dihitung bersama snap agar layar, suara,
  // dan panel status memakai satu alasan yang sama.
  const akhir = useMemo(() => tentukanAkhir(snap, varian), [snap, varian]);

  return { snap, sibuk, galat, akhir, buatBaru, langkah, mundur };
}
