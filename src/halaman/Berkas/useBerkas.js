import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { berkasContoh } from "./contohBerkas.js";
import {
  adalahKeturunan,
  cariEntri,
  daftarPosisi,
  hapusEntri,
  hitungNama,
  indukFolder,
  saringBerkas,
  sisipkan,
} from "./logikaBerkas.js";

/**
 * State halaman Berkas: pohon konsep (folder + anak), saringan (pencarian +
 * pil kategori dengan folder induk ikut terbawa), ekspansi pohon, pilihan +
 * partai + ply pratinjau, seret-pindah antar folder, dan dialog edit/hapus.
 * Semua perubahan lokal — halaman ini gambaran UI, belum menyimpan apa pun.
 */
export function useBerkas() {
  const [daftar, setDaftar] = useState(berkasContoh);
  const [pencarian, setPencarian] = useState("");
  const [kategori, setKategori] = useState(null);
  const [terpilihId, setTerpilihId] = useState(null);
  const [partaiId, setPartaiId] = useState(null);
  const [ply, setPly] = useState(0);
  const [diperluas, setDiperluas] = useState(() => new Set());
  const [editTerbuka, setEditTerbuka] = useState(false);
  const [editNama, setEditNama] = useState("");
  const [editKategori, setEditKategori] = useState("Game");
  const [hapusTerbuka, setHapusTerbuka] = useState(false);
  const [idSedangDiseret, setIdSedangDiseret] = useState(null);
  const [idSorot, setIdSorot] = useState(null);
  const tundaKlikRef = useRef(false);

  const tersaring = useMemo(() => saringBerkas(daftar, { pencarian, kategori }), [daftar, pencarian, kategori]);
  const paksaPerluas = Boolean(pencarian.trim() || kategori);
  const terpilih = terpilihId ? cariEntri(daftar, terpilihId) : null;
  const partai = terpilih?.tipe === "berkas"
    ? (terpilih.pertandingan.find((item) => item.id === partaiId) ?? terpilih.pertandingan[0] ?? null)
    : null;
  const posisi = useMemo(() => daftarPosisi(partai?.san ?? []), [partai]);
  const plyMaks = Math.max(0, posisi.length - 1);

  /* Pilihan yang entri-nya hilang dari pohon (mis. terhapus) dibersihkan —
     pohon menjadi sumber kebenaran, seperti kanonisasi pilihan di En Croissant. */
  useEffect(() => {
    if (terpilihId && !cariEntri(daftar, terpilihId)) {
      setTerpilihId(null);
      setPartaiId(null);
      setPly(0);
    }
  }, [daftar, terpilihId]);

  const perluas = useCallback((id) => {
    if (!id) return;
    setDiperluas((lama) => new Set(lama).add(id));
  }, []);

  const togglePerluas = useCallback((id) => {
    setDiperluas((lama) => {
      const berikut = new Set(lama);
      if (berikut.has(id)) berikut.delete(id);
      else berikut.add(id);
      return berikut;
    });
  }, []);

  /** Klik baris: folder = buka/tutup sekaligus pilih; berkas = pilih. */
  const klikBaris = useCallback((id) => {
    if (tundaKlikRef.current) return;
    const entri = cariEntri(daftar, id);
    if (!entri) return;
    if (entri.tipe === "folder") togglePerluas(id);
    setTerpilihId(id);
    setPartaiId(null);
    setPly(0);
  }, [daftar, togglePerluas]);

  /** Klik chevron: hanya buka/tutup folder, pilihan tak berubah. */
  const klikChevron = useCallback((id) => {
    if (tundaKlikRef.current) return;
    togglePerluas(id);
  }, [togglePerluas]);

  const pilihPartai = useCallback((id) => {
    setPartaiId(id);
    setPly(0);
  }, []);

  const gantiKategori = useCallback((kat) => {
    setKategori((sebelumnya) => (sebelumnya === kat ? null : kat));
  }, []);

  /** Tujuan buat baru: folder terpilih → ke dalamnya; berkas terpilih → saudara;
   *  tak ada pilihan → akar. Folder tujuan ikut terbuka. */
  const targetBuat = useCallback(() => {
    if (!terpilih) return null;
    if (terpilih.tipe === "folder") return terpilih.id;
    return indukFolder(daftar, terpilih.id);
  }, [daftar, terpilih]);

  const tambahBerkas = useCallback(() => {
    const target = targetBuat();
    const id = `berkas:baru-${Date.now()}`;
    setDaftar((lama) => {
      const urut = hitungNama(lama, "berkas_baru_") + 1;
      const nama = `berkas_baru_${urut}`;
      return sisipkan(lama, target, {
        id,
        nama,
        kategori: kategori ?? "Game",
        tipe: "berkas",
        pertandingan: [{ id: `partai:${id}`, label: nama, san: [] }],
      });
    });
    perluas(target);
    setTerpilihId(id);
    setPartaiId(null);
    setPly(0);
  }, [kategori, perluas, targetBuat]);

  const tambahFolder = useCallback(() => {
    const target = targetBuat();
    const id = `folder:baru-${Date.now()}`;
    setDaftar((lama) => {
      const urut = hitungNama(lama, "folder_baru_") + 1;
      return sisipkan(lama, target, { id, nama: `folder_baru_${urut}`, tipe: "folder", children: [] });
    });
    perluas(target);
    setTerpilihId(id);
    setPartaiId(null);
    setPly(0);
  }, [perluas, targetBuat]);

  /* — Seret-pindah (HTML5 DnD): sorot hanya folder sah, jatuhkan dengan
     pengaman tak-ke-dir-sendiri/keturunan; klik ditekan sesaat setelah
     seretan agar seleksi tak ikut berubah. — */
  const seretMulai = useCallback((id) => {
    tundaKlikRef.current = false;
    setIdSedangDiseret(id);
  }, []);

  const seretSelesai = useCallback(() => {
    const pernahMenyeret = idSedangDiseret !== null;
    setIdSedangDiseret(null);
    setIdSorot(null);
    if (pernahMenyeret) {
      tundaKlikRef.current = true;
      setTimeout(() => { tundaKlikRef.current = false; }, 0);
    }
  }, [idSedangDiseret]);

  const sorotTarget = useCallback((targetId) => {
    if (!idSedangDiseret || !targetId) { setIdSorot(null); return; }
    const target = cariEntri(daftar, targetId);
    const sah = target?.tipe === "folder"
      && targetId !== idSedangDiseret
      && !adalahKeturunan(daftar, targetId, idSedangDiseret);
    setIdSorot(sah ? targetId : null);
  }, [daftar, idSedangDiseret]);

  const pindahkan = useCallback((sumberId, targetId) => {
    if (!sumberId || !targetId) return;
    const sumber = cariEntri(daftar, sumberId);
    const target = cariEntri(daftar, targetId);
    if (!sumber || target?.tipe !== "folder") return;
    if (sumberId === targetId || adalahKeturunan(daftar, targetId, sumberId)) return;
    if (indukFolder(daftar, sumberId) === targetId) return;
    setDaftar((lama) => sisipkan(hapusEntri(lama, sumberId), targetId, sumber));
    perluas(targetId);
  }, [daftar, perluas]);

  const jatuhkanKe = useCallback((targetId) => {
    pindahkan(idSedangDiseret, targetId);
    setIdSedangDiseret(null);
    setIdSorot(null);
  }, [idSedangDiseret, pindahkan]);

  /* — Hapus: konfirmasi dulu (tombol tempat sampah / tombol Delete). — */
  const mintaHapus = useCallback(() => {
    if (terpilih) setHapusTerbuka(true);
  }, [terpilih]);

  const konfirmasiHapus = useCallback(() => {
    if (!terpilihId) return;
    setDaftar((lama) => hapusEntri(lama, terpilihId));
    setHapusTerbuka(false);
  }, [terpilihId]);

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
    setDaftar((lama) => lama.map((entri) => ubahDiPohon(entri, terpilihId, (target) => (
      { ...target, nama, ...(target.tipe === "berkas" ? { kategori: editKategori } : {}) }
    ))));
    setEditTerbuka(false);
    return true;
  }, [editNama, editKategori, terpilihId]);

  const langkahKe = useCallback((target) => {
    setPly(Math.min(Math.max(0, target), Math.max(0, posisi.length - 1)));
  }, [posisi.length]);

  return {
    tersaring, terpilih, partai, posisi, ply, plyMaks,
    pencarian, setPencarian, kategori, gantiKategori,
    diperluas, paksaPerluas, klikBaris, klikChevron, pilihPartai,
    tambahBerkas, tambahFolder,
    idSedangDiseret, idSorot, seretMulai, seretSelesai, sorotTarget, jatuhkanKe,
    hapusTerbuka, setHapusTerbuka, mintaHapus, konfirmasiHapus,
    editTerbuka, editNama, setEditNama, editKategori, setEditKategori,
    bukaEdit, tutupEdit, simpanEdit, langkahKe,
  };
}

/** Terapkan pembaruan pada entri ber-id `id` di dalam pohon (rekursif). */
function ubahDiPohon(entri, id, ubah) {
  if (entri.id === id) return ubah(entri);
  if (entri.tipe === "folder") {
    return { ...entri, children: (entri.children ?? []).map((anak) => ubahDiPohon(anak, id, ubah)) };
  }
  return entri;
}
