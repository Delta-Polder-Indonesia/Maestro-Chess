import { useCallback, useMemo, useState } from "react";
import { berkasContoh } from "./contohBerkas.js";
import { daftarPosisi, saringBerkas } from "./logikaBerkas.js";

/**
 * State halaman Berkas: daftar konsep, saringan (pencarian + pil kategori),
 * berkas terpilih + partai aktif + ply pratinjau, dan dialog edit.
 * Semua perubahan lokal — halaman ini gambaran UI, belum menyimpan apa pun.
 */
export function useBerkas() {
  const [daftar, setDaftar] = useState(berkasContoh);
  const [pencarian, setPencarian] = useState("");
  const [kategori, setKategori] = useState(null);
  const [terpilihId, setTerpilihId] = useState(null);
  const [partaiId, setPartaiId] = useState(null);
  const [ply, setPly] = useState(0);
  const [editTerbuka, setEditTerbuka] = useState(false);
  const [editNama, setEditNama] = useState("");
  const [editKategori, setEditKategori] = useState("Game");

  const tersaring = useMemo(() => saringBerkas(daftar, { pencarian, kategori }), [daftar, pencarian, kategori]);
  const terpilih = daftar.find((item) => item.id === terpilihId) ?? null;
  const partai = terpilih?.tipe === "berkas"
    ? (terpilih.pertandingan.find((item) => item.id === partaiId) ?? terpilih.pertandingan[0] ?? null)
    : null;
  const posisi = useMemo(() => daftarPosisi(partai?.san ?? []), [partai]);
  const plyMaks = Math.max(0, posisi.length - 1);

  const pilihBerkas = useCallback((id) => {
    setTerpilihId(id);
    setPartaiId(null);
    setPly(0);
  }, []);

  const pilihPartai = useCallback((id) => {
    setPartaiId(id);
    setPly(0);
  }, []);

  const gantiKategori = useCallback((kat) => {
    setKategori((sebelumnya) => (sebelumnya === kat ? null : kat));
  }, []);

  const tambahBerkas = useCallback(() => {
    const id = `berkas:baru-${Date.now()}`;
    setDaftar((lama) => {
      const urut = lama.filter((item) => String(item.nama).startsWith("berkas_baru_")).length + 1;
      const nama = `berkas_baru_${urut}`;
      return [...lama, {
        id,
        nama,
        kategori: kategori ?? "Game",
        tipe: "berkas",
        pertandingan: [{ id: `partai:${id}`, label: nama, san: [] }],
      }];
    });
    pilihBerkas(id);
  }, [kategori, pilihBerkas]);

  const tambahFolder = useCallback(() => {
    const id = `folder:baru-${Date.now()}`;
    setDaftar((lama) => {
      const urut = lama.filter((item) => String(item.nama).startsWith("folder_baru_")).length + 1;
      return [...lama, { id, nama: `folder_baru_${urut}`, tipe: "folder", pertandingan: [] }];
    });
    pilihBerkas(id);
  }, [pilihBerkas]);

  const bukaEdit = useCallback(() => {
    if (!terpilih) return;
    setEditNama(terpilih.nama);
    setEditKategori(terpilih.kategori ?? "Game");
    setEditTerbuka(true);
  }, [terpilih]);

  const tutupEdit = useCallback(() => setEditTerbuka(false), []);

  /** Simpan nama (dan kategori bila berkas). False bila nama kosong. */
  const simpanEdit = useCallback(() => {
    const nama = editNama.trim();
    if (!nama || !terpilihId) return false;
    setDaftar((lama) => lama.map((item) => (item.id === terpilihId
      ? { ...item, nama, ...(item.tipe === "berkas" ? { kategori: editKategori } : {}) }
      : item)));
    setEditTerbuka(false);
    return true;
  }, [editNama, editKategori, terpilihId]);

  const langkahKe = useCallback((target) => {
    setPly(Math.min(Math.max(0, target), Math.max(0, posisi.length - 1)));
  }, [posisi.length]);

  return {
    tersaring, terpilih, partai, posisi, ply, plyMaks,
    pencarian, setPencarian, kategori, gantiKategori,
    pilihBerkas, pilihPartai, tambahBerkas, tambahFolder,
    editTerbuka, editNama, setEditNama, editKategori, setEditKategori,
    bukaEdit, tutupEdit, simpanEdit, langkahKe,
  };
}
