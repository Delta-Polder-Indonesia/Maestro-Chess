/**
 * Penilaian langkah ala PeshkaChess (`evalNext` di scripts.js upstream).
 *
 * MAESTRO MULTI-PV TIDAK AKAN PERNAH MENUTUPI SEMUA LANGKAH LEGAL: posisi
 * pembuka punya ~30 langkah sah, MultiPV maksimum 5. Karena itu, seperti
 * PeshkaChess, setiap posisi anak dari setiap langkah legal dicari satu per
 * satu di worker Stockfish KEDUA (pekerja analisa utama tidak dipakai
 * bergantian — bilah evaluasi tidak boleh berkedip). Baris hasilnya:
 * langkah, SAN, FEN anak, nilai dari sudut pandang pihak yang melangkah,
 * kedalaman, PV anak (langkah balasan lawan), dan pvtext dua langkah.
 *
 * Semua fungsi murni di bagian atas supaya bisa dikunci uji Node; hook
 * `usePenilaianAnak` di bagian bawah yang menyambungkannya ke engine.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { Chess } from "chess.js";
import { EngineCatur, cariEngine } from "../../../modul/analisis/mesin.js";
import { pvKeSan, teksPv, kualitasBaris, skorPutih } from "./analisaPapan.js";

/**
 * Semua langkah legal dari `fen` beserta FEN anaknya. PeshkaChess mengerjakannya
 * dengan genMoves buatan sendiri; di sini chess.js adalah sumber aturan, sama
 * seperti seluruh papan.
 */
export function susunLangkah(fen) {
  try {
    const game = new Chess(fen);
    return game.moves({ verbose: true }).map((m) => {
      const anak = new Chess(fen);
      anak.move({ from: m.from, to: m.to, promotion: m.promotion });
      // Posisi anak sudah terminal (skakmat/seri): tidak ada pencarian
      // engine yang masuk akal — nilainya diketahui langsung dari aturan.
      let terminal = null;
      try {
        if (anak.isCheckmate()) terminal = "mat";
        else if (anak.isStalemate() || anak.isDraw() || anak.isThreefoldRepetition?.() || anak.isInsufficientMaterial?.()) terminal = "seri";
      } catch { terminal = null; }
      return {
        uci: m.from + m.to + (m.promotion ?? ""),
        from: m.from,
        to: m.to,
        san: m.san,
        promosi: m.promotion ?? null,
        fenAnak: anak.fen(),
        terminal,
      };
    });
  } catch {
    return [];
  }
}

/**
 * Info UCI posisi anak (sudut pandang lawan yang bergilir di sana) → nilai cp
 * dari sudut pandang pihak yang melangkah di akar. Mate dipetakan ke sentinel
 * besar: |sentinel| = 10000 − |mate| (mate lebih dekat lebih kuat); mate 0
 * (sisi anak skakmat) berarti langkah akar menang, jadi +10000.
 */
export function nilaiAkarDariInfo(info) {
  const mateMentah = info?.mate;
  const cpMentah = info?.cp;
  const mate = mateMentah === null || mateMentah === undefined ? NaN : Number(mateMentah);
  const cp = cpMentah === null || cpMentah === undefined ? NaN : Number(cpMentah);
  if (Number.isFinite(mate)) {
    if (mate === 0) return 10000;
    return -Math.sign(mate) * (10000 - Math.min(999, Math.abs(Math.trunc(mate))));
  }
  return Number.isFinite(cp) ? -Math.trunc(cp) : null;
}

/**
 * Peringkat tampilan: baris selesai terurut nilai cp menurun (terbaik dulu),
 * baris belum selesai menyusul dalam urutan langkah, supaya tabel langsung
 * stabil sejak pencarian anak pertama beres.
 */
export function urutkanNilai(baris) {
  const selesai = baris.filter((b) => b.selesai).sort((a, b) => (b.nilaiCp ?? 0) - (a.nilaiCp ?? 0));
  const menunggu = baris.filter((b) => !b.selesai);
  return [...selesai, ...menunggu];
}

function mateDariNilai(nilaiCp) {
  const sisa = 10000 - Math.abs(Math.trunc(nilaiCp));
  // 10000 berarti langkah akar baru saja memberi mat di anak: dari akar itu
  // mate dalam satu langkah, bukan mate 0 (akar sudah kalah).
  return (nilaiCp > 0 ? 1 : -1) * (sisa || 1);
}

/** Teks angka singkat untuk chip di petak (gaya PeshkaChess, "-0.17"/"0.25"/"M3"). */
export function teksChip(nilaiCp) {
  if (nilaiCp === null || nilaiCp === undefined || !Number.isFinite(nilaiCp)) return "";
  if (Math.abs(nilaiCp) >= 9000) {
    const mate = mateDariNilai(nilaiCp);
    return `${mate > 0 ? "" : "-"}M${Math.abs(mate)}`;
  }
  const pawn = nilaiCp / 100;
  return pawn > 0 ? `${pawn.toFixed(2)}` : pawn.toFixed(2);
}

/**
 * Nilai cp akar → bentuk evaluasi `[tipe, nilai]` (mate disensor kembali ke
 * bilangan mate, dipakai bilah evaluasi dan teks skor), atau null bila belum
 * dinilai.
 */
export function evaluasiDariNilai(nilaiCp) {
  if (nilaiCp === null || nilaiCp === undefined || !Number.isFinite(nilaiCp)) return null;
  if (Math.abs(nilaiCp) >= 9000) return ["mate", String(mateDariNilai(nilaiCp))];
  return ["cp", String(Math.trunc(nilaiCp))];
}

/** {cp|mate} object untuk helper skor teks putih-vs-hitam. */
function objekEvaluasiDariNilai(nilaiCp) {
  if (nilaiCp === null || nilaiCp === undefined || !Number.isFinite(nilaiCp)) return {};
  if (Math.abs(nilaiCp) >= 9000) return { mate: mateDariNilai(nilaiCp) };
  return { cp: Math.trunc(nilaiCp) };
}

/**
 * Peta uci → chip petak (teks angka + SAN + titik mutu), hanya untuk baris
 * yang sudah dinilai. Promosi non-ratu dibuang, sama seperti PeshkaChess
 * (hanya chip Q yang ditampilkan agar petak tidak bertumpuk).
 */
export function petaChip(baris) {
  const selesaiCp = (baris ?? []).filter((b) => b.selesai && b.nilaiCp !== null && b.nilaiCp !== undefined).map((b) => b.nilaiCp);
  const terbaikCp = selesaiCp.length ? Math.max(...selesaiCp) : 0;
  const peta = {};
  for (const b of baris ?? []) {
    if (!b.selesai || b.nilaiCp === null || b.nilaiCp === undefined || !Number.isFinite(b.nilaiCp)) continue;
    if (b.promosi && b.promosi !== "q") continue;
    peta[b.uci] = {
      teks: teksChip(b.nilaiCp),
      san: b.san,
      mutu: kualitasBaris(b.nilaiCp, terbaikCp),
      promosi: b.promosi ?? null,
      from: b.from,
      to: b.to,
      uci: b.uci,
    };
  }
  return peta;
}

/** Baris penilaian anak (UCI) → PV relatif posisi akar (langkah akar dulu). */
export function pvDariAkar(b) {
  return [b.uci, ...(Array.isArray(b.pv) ? b.pv : [])];
}

/**
 * Baris penilaian anak → bentuk baris yang dipakai tabel analisa panel
 * (kolom langkah / evaluasi / balasan / kedalaman + titik mutu), terurut
 * terbaik dulu seperti `showEvals` PeshkaChess.
 */
export function barisUntukPanel(baris, giliran) {
  return urutkanNilai(baris ?? []).map((b, i) => {
    const evaluasi = evaluasiDariNilai(b.nilaiCp);
    const pvAkar = b.selesai ? pvDariAkar(b) : [];
    return {
      peringkat: i + 1,
      langkah: b.san,
      skor: b.nilaiCp === null || b.nilaiCp === undefined ? "" : skorPutih(objekEvaluasiDariNilai(b.nilaiCp), giliran),
      evaluasi,
      balasan: b.balasan ?? "",
      pvtext: b.pvtext ?? "",
      kedalaman: b.depth ?? 0,
      nilaiCp: b.nilaiCp ?? null,
      pv: pvAkar,
      teks: b.teks ?? "",
      from: b.from,
      to: b.to,
      uci: b.uci,
      promosi: b.promosi ?? null,
      selesai: !!b.selesai,
    };
  });
}

/**
 * Hook penilaian semua langkah legal (PeshkaChess `evalNext`).
 *
 * - `aktif` hanya true saat engine siap dan editor posisi tertutup.
 * - Pencarian anak berurutan satu per satu di worker KEDUA (dibuat malas);
 *   nomor permintaan membuang hasil dari posisi lama.
 * - `baris` langsung terisi dengan entri kosong (nilaiCp null) saat posisi
 *   berganti, terisi bertahap begitu tiap anak selesai.
 */
export function usePenilaianAnak({ fen, aktif = true, kedalaman = 8, idEngine }) {
  const [baris, setBaris] = useState([]);
  const [status, setStatus] = useState("idle"); // idle | menghitung | siap | gagal
  const engineRef = useRef(null);
  const nomorRef = useRef(0);
  const giliranAkar = String(fen ?? "").split(" ")[1] === "b" ? "b" : "w";
  const batas = Math.max(1, Math.min(24, Math.trunc(Number(kedalaman)) || 8));

  const identitas = useMemo(() => ({ aktif, fen, batas, idEngine }), [aktif, fen, batas, idEngine]);
  const identitasRef = useRef(identitas);
  identitasRef.current = identitas;
  const [hasilUntuk, setHasilUntuk] = useState(null);
  useEffect(() => {
    const nomor = nomorRef.current + 1;
    nomorRef.current = nomor;
    let batal = false;
    const masihAktif = () => !batal && nomorRef.current === nomor && identitasRef.current === identitas;
    setHasilUntuk(identitas);
    const langkah = aktif && fen ? susunLangkah(fen) : [];
    setBaris(langkah.map((l) => ({ ...l, nilaiCp: null, depth: 0, pv: [], pvtext: "", balasan: "", teks: "", selesai: false })));
    if (!aktif || !fen) {
      setStatus("idle");
      return undefined;
    }
    if (langkah.length === 0) {
      setStatus("siap");
      // Posisi terminal tidak perlu mempertahankan worker/WASM anak yang
      // mungkin dipakai oleh posisi sebelumnya.
      const engine = engineRef.current;
      engineRef.current = null;
      try { engine?.tamat(); } catch { /* worker sudah berhenti */ }
      return undefined;
    }
    setStatus("menghitung");

    const jalankan = async () => {
      // Jeda sesaat meredam panah navigasi yang ditekan beruntun.
      await new Promise((selesai) => setTimeout(selesai, 150));
      if (!masihAktif()) return;
      const pilihan = cariEngine(idEngine);
      let engine;
      try {
        engine = (engineRef.current ||= new EngineCatur({ url: pilihan.url, hash: 16, threads: 1 }));
        await engine.mulai();
      } catch {
        if (masihAktif()) setStatus((sebelum) => masihAktif() ? "gagal" : sebelum);
        return;
      }
      for (const item of langkah) {
        if (!masihAktif()) return;
        if (item.terminal) {
          // Skakmat di anak = langkah akar memberi mat; seri = 0.00.
          const nilai = item.terminal === "mat" ? 10000 : 0;
          setBaris((sebelum) =>
            !masihAktif() ? sebelum : sebelum.map((b) =>
              b.uci === item.uci
                ? {
                    ...b,
                    nilaiCp: nilai,
                    depth: 0,
                    pv: [],
                    pvtext: item.san,
                    balasan: "",
                    teks: teksPv(fen, [item.san]),
                    selesai: true,
                  }
                : b,
            ),
          );
          continue;
        }
        try {
          const hasil = await engine.cari({ fen: item.fenAnak, kedalaman: batas });
          if (!masihAktif()) return;
          const pv = hasil.info?.pv ?? [];
          const sanPv = pvKeSan(item.fenAnak, pv);
          setBaris((sebelum) =>
            !masihAktif() ? sebelum : sebelum.map((b) =>
              b.uci === item.uci
                ? {
                    ...b,
                    nilaiCp: nilaiAkarDariInfo(hasil.info),
                    depth: hasil.info?.kedalaman ?? batas,
                    pv,
                    pvtext: sanPv.slice(0, 2).join(" "),
                    balasan: sanPv[0] ?? "",
                    teks: teksPv(fen, [item.san, ...sanPv]),
                    selesai: true,
                  }
                : b,
            ),
          );
        } catch {
          // Satu anak gagal: biarkan nilaiCp null; anak lain tetap dinilai.
        }
      }
      if (masihAktif()) setStatus((sebelum) => masihAktif() ? "siap" : sebelum);
    };
    jalankan();

    return () => {
      batal = true;
      engineRef.current?.setop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aktif, fen, batas, idEngine, identitas]);

  // Panel Papan Analisis sengaja tetap terpasang saat tab kerja lain dibuka.
  // Hentikan dan lepaskan worker anak ketika analisis tidak dibutuhkan agar
  // heap/WASM-nya tidak tertahan untuk setiap panel tersembunyi.
  useEffect(() => {
    if (aktif) return undefined;
    const engine = engineRef.current;
    engineRef.current = null;
    try { engine?.tamat(); } catch { /* worker sudah berhenti */ }
    return undefined;
  }, [aktif]);

  useEffect(
    () => () => {
      const engine = engineRef.current;
      engineRef.current = null;
      try { engine?.tamat(); } catch { /* worker sudah berhenti */ }
    },
    [idEngine],
  );

  const cocok = aktif && hasilUntuk === identitas;
  return { baris: cocok ? baris : [], status: cocok ? status : aktif ? "menghitung" : "idle", giliranAkar, fenAkar: cocok ? fen ?? "" : "" };
}
