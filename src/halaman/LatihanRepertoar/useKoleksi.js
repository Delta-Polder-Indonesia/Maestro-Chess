import { useCallback, useEffect, useRef, useState } from "react";
import { bacaKoleksiRepertoar, simpanRepertoarKosong, hapusJalurRepertoar, hapusRepertoar, simpanKartuRepertoar } from "./repertoarStorage.js";

/** Operasi bertahan per fitur. Tidak mengubah UI setelah unmount atau kalah balapan baca. */
export function useKoleksi(aktif, kabar) {
  const [kartu, setKartu] = useState([]);
  const [repertoar, setRepertoar] = useState([]);
  const [memuat, setMemuat] = useState(true);
  const [sibuk, setSibuk] = useState(false);
  const hidup = useRef(false);
  const nomor = useRef(0);
  const terkunci = useRef(false);
  useEffect(() => { hidup.current = true; return () => { hidup.current = false; }; }, []);
  const muat = useCallback(async () => {
    const id = ++nomor.current;
    const data = await bacaKoleksiRepertoar();
    if (hidup.current && id === nomor.current) { setKartu(data.kartu); setRepertoar(data.repertoar); setMemuat(false); }
    return data;
  }, []);
  useEffect(() => {
    if (!aktif) return;
    void muat();
    const refresh = () => { if (!terkunci.current) void muat(); };
    window.addEventListener("focus", refresh); window.addEventListener("storage", refresh);
    return () => { window.removeEventListener("focus", refresh); window.removeEventListener("storage", refresh); };
  }, [aktif, muat]);
  async function tulis(jenis, data) {
    if (!aktif || terkunci.current || !hidup.current) return false;
    terkunci.current = true; setSibuk(true); nomor.current++;
    try {
      const sukses = jenis === "hapus" ? await hapusJalurRepertoar(data)
        : jenis === "hapusRepertoar" ? await hapusRepertoar(data)
          : jenis === "buat" ? await simpanRepertoarKosong(data) : await simpanKartuRepertoar(data);
      if (!hidup.current) return false;
      if (!sukses) { kabar("galatSimpan", "gagal"); return false; }
      await muat(); return true;
    } catch { if (hidup.current) kabar("galatSimpan", "gagal"); return false; }
    finally { terkunci.current = false; if (hidup.current) setSibuk(false); }
  }
  return { kartu, repertoar, buat: (data) => tulis("buat", data), memuat, sibuk, simpan: (data) => tulis("simpan", data), hapus: (id) => tulis("hapus", id), hapusRepertoar: (id) => tulis("hapusRepertoar", id) };
}
