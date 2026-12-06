/**
 * Laporan akurasi Papan Analisis (adopsi ReportPanel En Croissant).
 *
 * Alur: setiap posisi pada jalur yang sedang terbuka dianalisis BERURUTAN oleh
 * worker engine yang sama dengan analisa live, lalu hasilnya dirangkum menjadi
 * akurasi + ACPL per warna dan satu deret grafik evaluasi.
 *
 * Konvensi skor mengikuti modul bersama `src/modul/analisis/akurasi.js`:
 * eval UCI selalu relatif pihak yang bergilir di posisi itu. Untuk menilai satu
 * langkah, eval SEBELUM langkah dipakai apa adanya (pihak yang bergilir =
 * pemain), sedangkan eval SESUDAH langkah dibalik tandanya (pihak yang bergilir
 * = lawan). Akurasi memakai harmonic mean, ACPL memakai rata-rata aritmetik —
 * angka yang sama dengan laporan lichess/En Croissant.
 *
 * Semua fungsi ekspor murni kecuali hook; hook hanya membaca engine lewat
 * konteks yang diberikan pemanggil, tidak membuat worker sendiri.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import {
  akurasiLangkah,
  cpBaku,
  kerugianLangkah,
  nilaiGrafikCp,
  peluangMenang,
  rataHarmonik,
  rataRataAngka,
} from "../../../modul/analisis/akurasi.js";
import { batasPencarian } from "./analisaPapan.js";

/** Keadaan awal/akhir laporan; `data` null berarti belum ada hasil. */
const AWAL = Object.freeze({ status: "kosong", selesai: 0, total: 0, data: null, galat: "" });

/** Giliran dari FEN: "w" atau "b". */
function giliranDariFen(fen) {
  return String(fen ?? "").split(" ")[1] === "b" ? "b" : "w";
}

/**
 * Info UCI (`{cp, mate}`) → eval mentah `["cp", "34"]` / `["mate", "2"]`.
 * `null` bila posisi ini belum punya angka — JANGAN diubah menjadi 0, karena
 * eval yang belum ada tidak sama dengan posisi seimbang.
 */
function evalMentah(info) {
  if (!info || typeof info !== "object") return null;
  if (info.mate !== null && info.mate !== undefined && info.mate !== "") {
    const angka = Number(info.mate);
    if (Number.isFinite(angka)) return ["mate", String(angka)];
  }
  if (info.cp !== null && info.cp !== undefined && info.cp !== "") {
    const angka = Number(info.cp);
    if (Number.isFinite(angka)) return ["cp", String(angka)];
  }
  return null;
}

/**
 * Perkiraan WDL dari keunggulan cp (0–1 per komponen, dipakai grafik).
 * Bukan angka WDL engine; ini proyeksi kurva peluang menang yang sama dengan
 * akurasi, sehingga jumlah ketiganya selalu 1.
 */
export function wdlDariCp(cp) {
  if (!Number.isFinite(cp)) return null;
  const peluang = Math.min(100, Math.max(0, peluangMenang(cp))) / 100;
  const seri = 1 - Math.abs(2 * peluang - 1);
  const putih = Math.max(0, peluang - seri / 2);
  const hitam = Math.max(0, 1 - peluang - seri / 2);
  return { putih, seri, hitam };
}

/**
 * Rangkum satu jalur + eval per posisi menjadi laporan siap tampil.
 *
 * @param {Array} riwayat entri langkah (`fen`, `san`, `nag`, `komentar`).
 * @param {Array} evaluasi `info` engine untuk posisi 0..n-1 (pihak bergilir).
 * @returns {{deret: Array, langkah: Array, putih: object, hitam: object}}
 */
export function susunLaporan(riwayat, evaluasi = []) {
  const daftar = Array.isArray(riwayat) ? riwayat : [];
  const deret = [];
  const langkah = [];
  const akumulasi = {
    w: { akurasi: [], kerugian: [] },
    b: { akurasi: [], kerugian: [] },
  };

  for (let i = 0; i < daftar.length; i += 1) {
    const giliran = giliranDariFen(daftar[i]?.fen);
    // cp dari sudut PUTIH untuk grafik; `cpBaku(…, true)` membalik bila hitam
    // yang bergilir di posisi tersebut.
    const cpPutih = cpBaku(evalMentah(evaluasi[i]), giliran === "b");
    deret.push({
      indeks: i,
      san: daftar[i]?.san ?? null,
      cp: cpPutih,
      nilai: Number.isFinite(cpPutih) ? nilaiGrafikCp(cpPutih) : null,
      wdl: wdlDariCp(cpPutih),
    });
  }

  for (let i = 1; i < daftar.length; i += 1) {
    // Sebelum langkah: pihak yang bergilir adalah pemain itu sendiri.
    const sebelum = cpBaku(evalMentah(evaluasi[i - 1]));
    // Sesudah langkah: pihak yang bergilir adalah lawan → balik tandanya.
    const sesudah = cpBaku(evalMentah(evaluasi[i]), true);
    const akurasi = akurasiLangkah(sebelum, sesudah);
    const kerugian = kerugianLangkah(sebelum, sesudah);
    const pemain = giliranDariFen(daftar[i - 1]?.fen);
    const wadah = akumulasi[pemain] ?? akumulasi.w;
    if (Number.isFinite(akurasi)) wadah.akurasi.push(akurasi);
    if (Number.isFinite(kerugian)) wadah.kerugian.push(kerugian);
    langkah.push({
      indeks: i,
      san: daftar[i]?.san ?? null,
      pemain,
      akurasi,
      kerugian,
      nag: daftar[i]?.nag ?? "",
    });
  }

  const ringkas = (wadah) => ({
    akurasi: rataHarmonik(wadah.akurasi),
    acpl: rataRataAngka(wadah.kerugian),
    jumlah: wadah.akurasi.length,
  });

  return { deret, langkah, putih: ringkas(akumulasi.w), hitam: ringkas(akumulasi.b) };
}

/**
 * Orkestrasi laporan untuk satu jalur. Dipanggil dari pemilik riwayat supaya
 * analisa live bisa dijeda selama laporan berjalan (keduanya memakai worker
 * yang sama) dan laporan dibatalkan begitu jalurnya berubah.
 */
export function useLaporanPapan({ riwayat, mesin, aktif = true }) {
  const [keadaan, setKeadaan] = useState(AWAL);
  const batalRef = useRef(true);
  const urutRef = useRef(0);
  const engineRef = useRef(null);
  // Kunci hanya FEN: menambah komentar/NAG tidak mengubah hasil analisis.
  const kunci = (Array.isArray(riwayat) ? riwayat : []).map((entri) => entri?.fen ?? "").join("|");

  const hentikan = useCallback(() => {
    batalRef.current = true;
    urutRef.current += 1;
    const engine = engineRef.current;
    engineRef.current = null;
    try {
      engine?.setop?.();
    } catch {
      // Worker sudah berhenti; pembatalan tetap sah.
    }
  }, []);

  useEffect(() => {
    setKeadaan(AWAL);
    return hentikan;
  }, [kunci, hentikan]);

  useEffect(() => {
    if (!aktif && engineRef.current) {
      hentikan();
      setKeadaan(AWAL);
    }
  }, [aktif, hentikan]);

  const batal = useCallback(() => {
    hentikan();
    setKeadaan(AWAL);
  }, [hentikan]);

  const jalankan = useCallback(async () => {
    const engine = mesin?.ambilMesin?.()?.engine;
    if (!aktif || !engine || !Array.isArray(riwayat) || riwayat.length < 2) return;
    const nomor = urutRef.current + 1;
    urutRef.current = nomor;
    batalRef.current = false;
    engineRef.current = engine;
    const total = riwayat.length;
    const batas = batasPencarian(mesin?.opsi ?? {});
    setKeadaan({ status: "jalan", selesai: 0, total, data: null, galat: "" });
    // Hentikan pencarian live lebih dulu, lalu beri satu tick supaya efek
    // pembersihan analisa live (yang juga memanggil `setop`) selesai sebelum
    // pencarian laporan pertama dimulai — kalau tidak, laporan bisa ikut
    // dibatalkan oleh pembersihan itu.
    try {
      engine.setop?.();
    } catch {
      // Tidak ada pencarian aktif; aman dilanjutkan.
    }
    await new Promise((selesai) => setTimeout(selesai, 0));
    if (batalRef.current || urutRef.current !== nomor) return;
    const evaluasi = [];
    try {
      for (let i = 0; i < total; i += 1) {
        if (batalRef.current || urutRef.current !== nomor) return;
        const hasil = await engine.cari({ fen: riwayat[i].fen, multiPv: 1, ...batas });
        if (batalRef.current || urutRef.current !== nomor) return;
        evaluasi.push(hasil?.info ?? {});
        setKeadaan((kini) =>
          urutRef.current === nomor ? { ...kini, selesai: i + 1 } : kini,
        );
      }
      if (batalRef.current || urutRef.current !== nomor) return;
      setKeadaan({
        status: "selesai",
        selesai: total,
        total,
        data: susunLaporan(riwayat, evaluasi),
        galat: "",
      });
    } catch (galat) {
      if (batalRef.current || urutRef.current !== nomor) return;
      setKeadaan({
        status: "gagal",
        selesai: evaluasi.length,
        total,
        data: null,
        galat: String(galat?.message ?? galat ?? ""),
      });
    } finally {
      if (urutRef.current === nomor) engineRef.current = null;
    }
  }, [aktif, mesin, riwayat]);

  return { keadaan, jalankan, batal };
}
