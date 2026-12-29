/**
 * Pengait data layar "File": riwayat permainan lokal (Main Catur / Play Bots).
 *
 * Semuanya dibaca dari penyimpanan file (`src/modul/berkas/*`): layar Database
 * report analisa tidak dilibatkan. Sekali per kunjungan aplikasi modul ini
 * menjalankan `pindahkanRiwayatLama()` untuk merapikan salinan lama yang masih
 * tersisa sebagai koleksi Database, lalu daftar berkas diambil dari tabel
 * `games`.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { daftarBerkasRiwayat, daftarPartaiBerkas, ambilPgnPartai } from "../../../modul/berkas/riwayatMain.js";
import { pindahkanRiwayatLama } from "../../../modul/berkas/pindahkanLama.js";
import { barisNotasi, fenKeGrid, riwayatDariPgn, posisiAwal } from "../../../modul/berkas/posisiPapan.js";
import { BERKAS_VARIAN } from "../../../modul/berkas/kelompok.js";
import { bacaPratinjauMigrasi, bacaStatusMigrasi, imporPartaiVarianLamaDariLama } from "../../../modul/berkas/varian.js";

const JUMLAH_PARTAI = 50;

/** Pemindahan dijalankan sekali per muat modul, kegagalan tidak menghentikan layar. */
let janjiPindah = null;
function pindahSekali() {
  if (!janjiPindah) janjiPindah = Promise.resolve().then(() => pindahkanRiwayatLama()).catch(() => ({ galat: true }));
  return janjiPindah;
}

/**
 * Posisi papan + notasi satu partai, dari teks PGN.
 *
 * `fen` selalu grid 8×8 (bukan string FEN) karena papan hanya tahu menggambar
 * grid; PGN yang tidak terbaca (mis. varian) jatuh ke posisi awal dan ditandai
 * `galat` sehingga layar bisa memberi keterangan.
 */
export function bacaRiwayatPartai(partai) {
  const riwayat = riwayatDariPgn(partai?.pgn || "");
  // `riwayatDariPgn` sudah menjaga `fen[0]` = posisi awal PGN itu (header FEN),
  // jadi tidak perlu dipaksa ke posisi awal catur saat galat: papan varian atau
  // PGN rusak tetap menggambar posisi yang benar, hanya langkahnya berhenti.
  const grid = riwayat.fen.map((fen) => fenKeGrid(fen));
  return {
    san: riwayat.san,
    baris: barisNotasi(riwayat.san),
    fen: grid,
    galat: riwayat.galat,
    ply: 0,
  };
}

export function useRiwayatMain() {
  const [status, setStatus] = useState("memuat");
  const [daftar, setDaftar] = useState([]);
  const [terpilih, setTerpilih] = useState(null);
  const [partai, setPartai] = useState([]);
  const [statusPartai, setStatusPartai] = useState("diam");
  const [aktifId, setAktifId] = useState(null);
  const [riwayat, setRiwayat] = useState(() => bacaRiwayatPartai(null));
  const [galat, setGalat] = useState(false);
  /*
   * Migrasi partai varian lama. Fiturnya dulu menempel di layar Database; ia
   * ikut dipindah ke sini karena yang dipertaruhkan adalah penyimpanan
   * permainan, bukan report analisa. Hanya dimuat saat berkas Variants dibuka.
   */
  const [varian, setVarian] = useState({ status: null, pratinjau: null, memuat: false, mengimpor: false, galat: false });

  /* --- daftar berkas --- */
  useEffect(() => {
    let hidup = true;
    (async () => {
      await pindahSekali();
      try {
        const hasil = await daftarBerkasRiwayat();
        if (!hidup) return;
        setDaftar(hasil);
        setGalat(false);
        setStatus("siap");
      } catch {
        if (hidup) { setDaftar([]); setGalat(true); setStatus("siap"); }
      }
    })();
    return () => { hidup = false; };
  }, []);

  /* --- daftar partai berkas terpilih --- */
  useEffect(() => {
    if (!terpilih) { setPartai([]); setStatusPartai("diam"); return undefined; }
    let hidup = true;
    setStatusPartai("memuat");
    (async () => {
      try {
        const hasil = await daftarPartaiBerkas(terpilih, { limit: JUMLAH_PARTAI });
        if (!hidup) return;
        setPartai(hasil.partai);
        // Partai terbaru dibuka lebih dulu supaya papan tidak kosong.
        setAktifId((lama) => (hasil.partai.some((item) => item.id === lama) ? lama : hasil.partai[0]?.id ?? null));
        setStatusPartai("siap");
      } catch {
        if (hidup) { setPartai([]); setStatusPartai("galat"); setAktifId(null); }
      }
    })();
    return () => { hidup = false; };
  }, [terpilih]);

  /* --- status migrasi varian (hanya untuk berkas Variants) --- */
  useEffect(() => {
    if (terpilih !== BERKAS_VARIAN.id) return undefined;
    let hidup = true;
    void bacaStatusMigrasi().then((status) => {
      if (hidup) setVarian((lama) => ({ ...lama, status }));
    });
    return () => { hidup = false; };
  }, [terpilih]);

  /* --- papan + notasi partai aktif --- */
  useEffect(() => {
    if (!aktifId) { setRiwayat(bacaRiwayatPartai(null)); return undefined; }
    let hidup = true;
    (async () => {
      const baris = await ambilPgnPartai(aktifId).catch(() => null);
      if (hidup) setRiwayat(bacaRiwayatPartai(baris));
    })();
    return () => { hidup = false; };
  }, [aktifId]);

  const batasPly = riwayat.san.length;
  const pilih = useCallback((id) => setTerpilih((lama) => (lama === id ? null : id)), []);
  const bukaPartai = useCallback((id) => {
    setAktifId(id);
    setRiwayat((lama) => ({ ...lama, ply: 0 }));
  }, []);
  const lompat = useCallback((tujuan) => {
    setRiwayat((lama) => ({ ...lama, ply: Math.max(0, Math.min(lama.san.length, tujuan)) }));
  }, []);
  const pratinjauVarian = useCallback(async () => {
    setVarian((lama) => ({ ...lama, memuat: true, galat: false }));
    try {
      const hasil = await bacaPratinjauMigrasi();
      setVarian((lama) => ({ ...lama, pratinjau: hasil, memuat: false }));
    } catch {
      setVarian((lama) => ({ ...lama, pratinjau: null, memuat: false, galat: true }));
    }
  }, []);

  const imporVarian = useCallback(async () => {
    const siap = (varian.pratinjau ?? []).filter((p) => p.status !== "sudah" && p.status !== "terhapus").map((p) => p.id);
    if (!siap.length) return;
    setVarian((lama) => ({ ...lama, mengimpor: true, galat: false }));
    try {
      const hasil = await imporPartaiVarianLamaDariLama({ ids: siap });
      setVarian({ status: hasil, pratinjau: null, memuat: false, mengimpor: false, galat: false });
      await muatUlangRef.current?.();
    } catch {
      setVarian((lama) => ({ ...lama, mengimpor: false, galat: true }));
    }
  }, [varian.pratinjau]);

  const tutupVarian = useCallback(() => setVarian((lama) => ({ ...lama, pratinjau: null })), []);

  const muatUlang = useCallback(async () => {
    const hasil = await daftarBerkasRiwayat().catch(() => []);
    setDaftar(hasil);
  }, []);

  const muatUlangRef = useRef(null);
  muatUlangRef.current = muatUlang;

  return {
    status, galat, daftar, terpilih, pilih,
    partai, statusPartai, aktifId, bukaPartai,
    varian, pratinjauVarian, imporVarian, tutupVarian,
    barisNotasi: riwayat.baris, ply: riwayat.ply, batasPly, lompat,
    grid: riwayat.fen[Math.min(riwayat.ply, riwayat.fen.length - 1)] ?? posisiAwal(),
    muatUlang,
  };
}
