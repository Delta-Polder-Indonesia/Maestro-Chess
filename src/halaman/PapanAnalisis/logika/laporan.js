/**
 * Laporan akurasi Papan Analisis (adopsi ReportPanel En Croissant).
 *
 * Alur: setiap posisi pada jalur yang sedang terbuka dianalisis BERURUTAN oleh
 * worker engine terpisah dari analisa live, lalu hasilnya dirangkum menjadi
 * akurasi + ACPL per warna dan satu deret grafik evaluasi.
 *
 * Konvensi skor mengikuti modul bersama `src/modul/analisis/akurasi.js`:
 * eval UCI selalu relatif pihak yang bergilir di posisi itu. Untuk menilai satu
 * langkah, eval SEBELUM langkah dipakai apa adanya (pihak yang bergilir =
 * pemain), sedangkan eval SESUDAH langkah dibalik tandanya (pihak yang bergilir
 * = lawan). Akurasi memakai harmonic mean, ACPL memakai rata-rata aritmetik —
 * angka yang sama dengan laporan lichess/En Croissant.
 *
 * Semua fungsi ekspor murni kecuali hook; worker laporan dibuat saat diminta
 * dan ditutup saat selesai atau dibatalkan.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { Chess } from "chess.js";
import { EngineCatur, cariEngine } from "../../../modul/analisis/mesin.js";
import { isSacrifice } from "../../../modul/analisis/penilaian.js";
import {
  CP_AWAL,
  akurasiLangkah,
  anotasiLangkah,
  cpBaku,
  kerugianLangkah,
  nilaiGrafikCp,
  rataHarmonik,
  rataRataAngka,
} from "../../../modul/analisis/akurasi.js";
import { batasPencarian } from "./analisaPapan.js";
import { cariNamaPembukaan } from "../../../modul/analisis/buku.js";
import { nilaiJalurReport } from "./penilaianReport.js";
import { evaluasiTerminalJalur } from "./peraturan.js";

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

/** WDL UCI permille berasal dari sudut pemain yang bergilir. */
export function wdlEngine(wdl, giliran) {
  if (!Array.isArray(wdl) || wdl.length !== 3 || wdl.some((n) => !Number.isFinite(n) || n < 0)) return null;
  const total = wdl.reduce((a, b) => a + b, 0);
  if (!Number.isFinite(total) || total <= 0) return null;
  const [menang, seri, kalah] = wdl.map((n) => n / total);
  return giliran === "b" ? { putih: kalah, seri, hitam: menang } : { putih: menang, seri, hitam: kalah };
}

function daftarSebelum(riwayat, i) { return i > 0 ? riwayat[i - 1] : null; }

/** Grafik terisi hanya untuk posisi yang sudah memiliki evaluasi. */
export function susunGrafik(riwayat, evaluasi = []) {
  return (Array.isArray(riwayat) ? riwayat : []).map((entri, i) => {
    const giliran = giliranDariFen(entri?.fen);
    // Skor lower/upperbound bukan evaluasi titik; jangan menggambar 0 atau WDL sementara.
    const info = evaluasi[i]?.adaBatas ? null : evaluasi[i];
    const mentah = evalMentah(info);
    const tanda = giliran === "b" ? -1 : 1;
    const mate = mentah?.[0] === "mate" ? Number(mentah[1]) : null;
    const cp = mate !== null ? cpBaku(mentah, giliran === "b") : mentah ? Number(mentah[1]) * tanda : null;
    const nilai = mate !== null ? (mate === 0 ? -1 : Math.sign(mate)) * tanda : Number.isFinite(cp) ? nilaiGrafikCp(cp) : null;
    const evalTeks = mate !== null ? (mate === 0 ? "#" : `${mate * tanda > 0 ? "+" : "-"}M${Math.abs(mate)}`)
      : Number.isFinite(cp) ? `${cp > 0 ? "+" : ""}${(cp / 100).toFixed(2)}` : null;
    const [, pemain, , , , nomor] = (daftarSebelum(riwayat, i)?.fen ?? "").split(" ");
    return { indeks: i, san: entri?.san ?? null, nomor: Number(nomor) || null, pemain, nag: entri?.nag ?? "", cp, nilai, evalTeks, wdl: wdlEngine(info?.wdl, giliran) };
  });
}

/**
 * Seperti getGameStats En Croissant, mulai dari skor akar atau +15 cp Putih,
 * lalu bandingkan setiap skor yang tersedia dengan skor terakhir yang tersedia.
 * Bila ada celah, hasilnya perkiraan lintas beberapa ply, bukan penilaian murni
 * langkah terakhir. Normalisasi ke Putih dulu agar paritas celah tidak keliru.
 */
export function ringkasAkurasiPapan(riwayat, evaluasi = []) {
  const daftar = Array.isArray(riwayat) ? riwayat : [];
  const akumulasi = { w: { akurasi: [], kerugian: [] }, b: { akurasi: [], kerugian: [] } };
  const root = cpBaku(evalMentah(evaluasi[0]), giliranDariFen(daftar[0]?.fen) === "b");
  let skorPutihSebelum = root ?? CP_AWAL;
  const langkah = daftar.slice(1).map((entri, offset) => {
    const i = offset + 1;
    const pemain = giliranDariFen(daftar[i - 1]?.fen);
    const tanda = pemain === "b" ? -1 : 1;
    const skorPutih = cpBaku(evalMentah(evaluasi[i]), giliranDariFen(entri?.fen) === "b");
    const sebelum = skorPutihSebelum * tanda;
    const sesudah = skorPutih === null ? null : skorPutih * tanda;
    const akurasi = akurasiLangkah(sebelum, sesudah);
    const kerugian = kerugianLangkah(sebelum, sesudah);
    if (Number.isFinite(akurasi)) akumulasi[pemain].akurasi.push(akurasi);
    if (Number.isFinite(kerugian)) akumulasi[pemain].kerugian.push(kerugian);
    if (skorPutih !== null) skorPutihSebelum = skorPutih;
    return { indeks: i, san: entri?.san ?? null, pemain, akurasi, kerugian, sebelum, sesudah };
  });
  const ringkas = (wadah) => ({ akurasi: rataHarmonik(wadah.akurasi), acpl: rataRataAngka(wadah.kerugian), jumlah: wadah.akurasi.length });
  return { langkah, putih: ringkas(akumulasi.w), hitam: ringkas(akumulasi.b) };
}

/** Pilih hasil live, atau hasil report bila live tidak mempunyai skor. */
export function gabungEvaluasi(riwayat, evaluasiLive, evaluasiReport) {
  return (Array.isArray(riwayat) ? riwayat : []).map((entri, i) => {
    const live = evaluasiLive?.[entri.fen];
    const laporan = evaluasiReport?.[i];
    return evalMentah(live) ? live : laporan?.fen === entri.fen ? laporan : null;
  });
}

/** Rangkum report dan klasifikasi tanpa menimpa anotasi pengguna. */
export function susunLaporan(riwayat, evaluasi = []) {
  const daftar = Array.isArray(riwayat) ? riwayat : [];
  const deret = susunGrafik(daftar, evaluasi);
  const ringkasan = ringkasAkurasiPapan(daftar, evaluasi);
  const langkah = ringkasan.langkah.map(({ sebelum, sesudah, ...hasil }) => {
    const i = hasil.indeks;
    // Anotasi tetap membutuhkan pasangan posisi bersebelahan, bukan skor
    // fallback atau skor yang melompati celah dalam statistik agregat.
    sebelum = cpBaku(evalMentah(evaluasi[i - 1]));
    sesudah = cpBaku(evalMentah(evaluasi[i]), true);
    const kandidat = (evaluasi[i - 1]?.kandidat ?? []).map((pv) => ({ ...pv, uci: pv.pv?.[0] ?? "" }));
    let sacrifice = false;
    try {
      if (Number.isFinite(sebelum) && Number.isFinite(sesudah) && kandidat.length > 1) {
        const game = new Chess(daftar[i - 1].fen);
        const gerak = game.move({ from: daftar[i].from, to: daftar[i].to, promotion: daftar[i].promotion });
        if (gerak) sacrifice = isSacrifice(gerak);
      }
    } catch { /* Langkah tidak sah tidak dinilai sebagai pengorbanan. */ }
    const duaLangkahLaluCp = i > 1 ? cpBaku(evalMentah(evaluasi[i - 2]), true) : null;
    const nag = anotasiLangkah({ sebelumCp: sebelum, sesudahCp: sesudah, duaLangkahLaluCp, kandidat, uci: `${daftar[i].from ?? ""}${daftar[i].to ?? ""}${daftar[i].promotion ?? ""}`, sacrifice });
    return { ...hasil, nag };
  });
  return { deret, langkah, putih: ringkasan.putih, hitam: ringkasan.hitam,
    evaluasi: daftar.map((entri, i) => ({ ...evaluasi[i], fen: entri.fen })) };

}

/**
 * Orkestrasi laporan untuk satu jalur. Dipanggil dari pemilik riwayat supaya
 * analisa live tetap berjalan dengan worker berbeda dan laporan dibatalkan
 * begitu jalurnya berubah.
 */
export function useLaporanPapan({ riwayat, mesin, aktif = true, buatEngine, kedalaman, kunciPengaturan }) {
  const [keadaan, setKeadaan] = useState(AWAL);
  const batalRef = useRef(true);
  const urutRef = useRef(0);
  const engineRef = useRef(null);
  // Klaim memengaruhi hasil terminal; komentar/NAG tidak mengubah analisis.
  const kunci = (Array.isArray(riwayat) ? riwayat : []).map((entri) => `${entri?.fen ?? ""}:${Boolean(entri?.klaimDraw)}`).join("|");

  const hentikan = useCallback(() => {
    batalRef.current = true;
    urutRef.current += 1;
    const engine = engineRef.current;
    engineRef.current = null;
    try {
      engine?.tamat?.();
    } catch {
      // Worker sudah berhenti; pembatalan tetap sah.
    }
  }, []);

  useEffect(() => {
    setKeadaan(AWAL);
    return hentikan;
  }, [kunci, kunciPengaturan, hentikan]);

  useEffect(() => {
    if ((!aktif || mesin?.status !== "siap") && engineRef.current) {
      hentikan();
      setKeadaan(AWAL);
    }
  }, [aktif, mesin?.status, hentikan]);

  const batal = useCallback(() => {
    hentikan();
    setKeadaan(AWAL);
  }, [hentikan]);

  const jalankan = useCallback(async () => {
    if (!aktif || mesin?.status !== "siap" || engineRef.current || !Array.isArray(riwayat) || riwayat.length < 2) return;
    const opsi = mesin.opsi ?? {};
    const konfigurasi = { url: cariEngine(mesin.idEngine).url, hash: opsi.hash, threads: opsi.threads, skill: opsi.skill, limitStrength: opsi.limitStrength, elo: opsi.elo };
    let engine;
    try { engine = buatEngine ? buatEngine(konfigurasi) : new EngineCatur(konfigurasi); }
    catch (error) {
      setKeadaan({ ...AWAL, status: "gagal", galat: String(error?.message ?? error) });
      return;
    }
    const nomor = urutRef.current + 1;
    urutRef.current = nomor;
    batalRef.current = false;
    engineRef.current = engine;
    const total = riwayat.length;
    const batas = batasPencarian({ ...opsi, kedalaman });
    // Klasifikasi anotasi memerlukan sedikitnya dua kandidat berbeda.
    const multiPv = Math.max(2, opsi.multiPv ?? 3);
    setKeadaan({ status: "jalan", selesai: 0, total, data: null, galat: "" });
    const evaluasi = [];
    const terminal = evaluasiTerminalJalur(riwayat);
    try {
      await engine.mulai();
      for (let i = 0; i < total; i += 1) {
        if (batalRef.current || urutRef.current !== nomor) return;
        let info = terminal[i];
        if (!info) {
          const hasil = await engine.cari({ fen: riwayat[i].fen, multiPv, statistikInfo: true, ...batas });
          info = { ...hasil?.info, bestUci: hasil?.uci, kandidat: hasil?.daftarPv ?? [] };
        }
        if (batalRef.current || urutRef.current !== nomor) return;
        evaluasi.push(info);
        setKeadaan((kini) =>
          urutRef.current === nomor ? { ...kini, selesai: i + 1 } : kini,
        );
      }
      if (batalRef.current || urutRef.current !== nomor) return;
      const openings = typeof window === "undefined" ? undefined : await cariNamaPembukaan();
      if (batalRef.current || urutRef.current !== nomor) return;
      const penilaian = await nilaiJalurReport(riwayat, evaluasi, openings);
      if (batalRef.current || urutRef.current !== nomor) return;
      setKeadaan({
        status: "selesai",
        selesai: total,
        total,
        data: { ...susunLaporan(riwayat, evaluasi), penilaian, kunciJalur: kunci, kunciPengaturan },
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
      if (urutRef.current === nomor) { engineRef.current = null; try { engine.tamat(); } catch { /* already terminated */ } }
    }
  }, [aktif, mesin, riwayat, buatEngine, kedalaman, kunci, kunciPengaturan]);

  return { keadaan, jalankan, batal };
}
