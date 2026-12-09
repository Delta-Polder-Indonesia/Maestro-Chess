/**
 * Logika murni "Bantuan Langkah" (assisted play ala Fritz) — diadopsi dari
 * ChessClub (`src/lib/bantuanSeret.js`): saat pengguna MENGANGKAT bidak dan
 * menggesernya melintasi petak tujuan, engine menilai posisi hipotetis
 * (posisi SEANDAINYA langkah itu dimainkan) lalu:
 *   - mewarnai petak tujuan: hijau = aman, kuning = diperebutkan,
 *     merah = merugikan (blunder/kalah material);
 *   - menggambar panah langkah balasan terbaik lawan dari posisi hipotetis itu
 *     (bestmove posisi tersebut = langkah lawan — "lawan mau ke mana").
 *
 * Semua fungsi murni di bagian atas supaya bisa dikunci uji Node; hook
 * `useBantuanSeret` di bagian bawah yang menyambungkannya ke engine — pekerja
 * Stockfish KEDUA yang khusus, supaya analisa utama (bilah evaluasi + panah
 * mesin) di worker bersama tidak pernah dihentikan atau berkedip.
 *
 * Perbedaan dengan versi ChessClub: bukan `window.setTimeout` (supaya modul
 * bisa diuji tanpa DOM), nilai terbaik posisi sekarang dikirim pemanggil, dan
 * worker kedua memakai engine yang SEDANG dipilih pengguna (idEngine), bukan
 * mesin bawaan yang dipaksa.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Chess } from "chess.js";
import { EngineCatur, cariEngine, ENGINE_BAKU } from "../../../modul/analisis/mesin.js";

/**
 * Ambang selisih nilai (centipawn, dari sudut pandang pelangkah) antara
 * langkah terbaik dan langkah yang sedang dipertimbangkan.
 * Selisih ≤ 50 cp → hijau; ≤ 150 cp → kuning; di atasnya → merah.
 * Mengikuti semantik Assisted Play Fritz: "green says go, red says no".
 */
export const AMBANG_BANTUAN = { hijau: 50, kuning: 150 };
/** Kedalaman maksimum pencarian kilat (berhenti pada batas pertama tercapai). */
export const KEDALAMAN_BANTUAN = 8;
/** Batas waktu pencarian kilat (ms) — dijaga kecil agar terasa "saat diseret". */
export const MOVETIME_BANTUAN = 300;
/** Jeda sebelum engine dipanggil: menyeret cepat tidak memicu kueri tiap petak. */
export const JEDA_BANTUAN_MS = 200;
/** Batas cache klien (FEN hipotetis) supaya memori tetap kecil. */
const CACHE_MAKS = 400;

/**
 * Apakah langkah `from`→`to` pada `fen` adalah PROMOSI (pion mencapai baris
 * terakhir)? Murni dan tanpa melempar — FEN/langkah tidak sah → `false`.
 *
 * Selama seret, pilihan bidak promosi belum ada (pemilih promosi baru muncul
 * sesudah bidak dilepas) — karena itu bantuan untuk petak itu dilewati, bukan
 * dinilai dengan menteri yang belum tentu dipilih.
 */
export function promosiLangkah(fen, from, to) {
  if (!fen || !from || !to) return false;
  try {
    const game = new Chess(fen);
    return game
      .moves({ verbose: true })
      .some((m) => m.from === from && m.to === to && (m.flags.includes("p") || m.promotion));
  } catch {
    return false;
  }
}

/**
 * FEN posisi setelah `from`→`to` dimainkan pada `fen`, atau `null` bila
 * langkahnya tidak sah. Promosi memakai menteri secara bawaan (`promosi`).
 */
export function susunFenHipotetis(fen, from, to, promosi = "q") {
  if (!fen || !from || !to) return null;
  let game;
  try {
    game = new Chess(fen);
  } catch {
    return null;
  }
  let pindah;
  try {
    pindah = game.move({ from, to, promotion: promosi });
  } catch {
    pindah = null;
  }
  return pindah ? game.fen() : null;
}

/**
 * Ubah nilai skor bersudut-pandang Putih menjadi bersudut-pandang pelangkah.
 * Papan memakai sudut pandang Putih (`cpPutih`), sedangkan penilaian kandidat
 * langkah harus dibandingkan dari sisi pemain yang bergerak.
 */
export function nilaiDariSudutPelangkah(cpPutih, sisi) {
  if (cpPutih === null || cpPutih === undefined) return null;
  const cp = Number(cpPutih);
  if (!Number.isFinite(cp)) return null;
  return sisi === "w" ? cp : -cp;
}

/**
 * Info UCI (cp/mate, sudut pandang pihak yang bergilir) → cp perspektif Putih.
 * Mate dipetakan ke sentinel besar (|mate| makin kecil makin kuat), supaya
 * posisi yang matt tidak dibandingkan sebagai 0. `null` bila tidak terbaca.
 */
export function cpPutihDariInfo(info, giliran) {
  const mateMentah = info?.mate;
  const cpMentah = info?.cp;
  const mate = mateMentah === null || mateMentah === undefined ? NaN : Number(mateMentah);
  const cp = cpMentah === null || cpMentah === undefined ? NaN : Number(cpMentah);
  let mentah = null;
  if (Number.isFinite(mate) && mate !== 0) {
    mentah = Math.sign(mate) * (10000 - Math.min(999, Math.abs(Math.trunc(mate))));
  } else if (Number.isFinite(cp)) {
    mentah = Math.trunc(cp);
  }
  if (mentah === null) return null;
  return giliran === "b" ? -mentah : mentah;
}

/**
 * Warna petak bantuan dari perbandingan nilai langkah terbaik posisi sekarang
 * dengan nilai kandidat langkah yang sedang diseret — keduanya SUDAH dalam
 * sudut pandang pelangkah (makin besar makin baik). Selisih dijepit di 0
 * supaya kandidat yang (karena kekurangan kedalaman) terlihat lebih baik dari
 * "terbaik" tidak pernah dihukum.
 */
export function warnaBantuan(nilaiTerbaik, nilaiKandidat, ambang = AMBANG_BANTUAN) {
  // Tanpa pembanding (mis. analisa posisi sekarang belum selesai) petak diberi
  // kuning: jangan mengklaim "aman"/"blunder" tanpa dasar.
  if (nilaiTerbaik === null || nilaiKandidat === null) return "kuning";
  const selisih = Math.max(0, nilaiTerbaik - nilaiKandidat);
  if (selisih <= ambang.hijau) return "hijau";
  if (selisih <= ambang.kuning) return "kuning";
  return "merah";
}

/**
 * Panah balasan lawan dari langkah UCI pertama posisi hipotetis.
 * Di posisi itu giliran lawan, jadi `bestmove`-nya = langkah lawan yang paling
 * menyulitkan kita (persis "Threat/Spy" Fritz).
 */
export function balasanLawan(uci) {
  const u = String(uci || "").trim();
  // "bestmove (none)" / string kosong bukan langkah — jangan digambar.
  if (!/^[a-h][1-8][a-h][1-8]/.test(u)) return null;
  return { from: u.slice(0, 2), to: u.slice(2, 4) };
}

/**
 * Susun hasil siap-tampil dari data mentah satu kandidat langkah.
 *
 * @param {object} p
 * @param {string} p.tujuan              petak tujuan yang diseret
 * @param {string|number|null} p.nilaiKandidat cp PERSPEKTIF PUTIH posisi hipotetis
 * @param {number|null} p.nilaiTerbaik    nilai langkah terbaik posisi sekarang (sudut pandang pelangkah)
 * @param {string} p.sisi                 "w" | "b" — pihak yang melangkah
 * @param {string|null} p.uci             bestmove posisi hipotetis (langkah lawan)
 * @param {number|null} [p.kedalaman]     kedalaman pencarian kandidat
 * @returns {{tujuan:string, warna:string, panah:object|null, nilai:number|null, selisih:number|null}}
 */
export function susunBantuan({ tujuan, nilaiKandidat, nilaiTerbaik, sisi, uci, kedalaman = null }) {
  const kandidat = nilaiDariSudutPelangkah(nilaiKandidat, sisi);
  const warna = warnaBantuan(nilaiTerbaik, kandidat);
  return {
    tujuan,
    warna,
    panah: balasanLawan(uci),
    nilai: kandidat,
    selisih: nilaiTerbaik === null || kandidat === null ? null : Math.max(0, nilaiTerbaik - kandidat),
    kedalaman,
  };
}

/**
 * Hook "Bantuan Langkah" (assisted play) — mesinnya SENDIRI, terpisah dari
 * analisa utama Papan Analisis (worker bersama `<MesinProvider>`).
 *
 * Kenapa worker terpisah: analisa posisi utama (bilah evaluasi + panah mesin)
 * memakai satu worker bersama; kalau pencarian kilat dipakai bergantian di
 * worker yang sama, analisa utama akan terus dihentikan dan bilah evaluasi
 * berkedip. Worker kedua baru dibuat saat fitur ini benar-benar dipakai
 * (sakelar ON dan seret pertama) dan dibuang begitu sakelarnya dimatikan.
 *
 * Kerapian yang dijaga:
 * - debounce: menyeret cepat melintasi banyak petak tidak membanjiri engine;
 * - cache per-FEN hipotetis: kembali ke petak yang sama = hasil instan;
 * - nomor permintaan: jawaban lambat dari petak lama dibuang, bukan ditampilkan;
 * - promosi: petak baris terakhir dilewati selama pilihan bidak promosi belum
 *   ada, supaya label "aman" tidak salah bidak;
 * - `bersihkan()` dipanggil saat seret berakhir → pencarian dihentikan.
 */
export function useBantuanSeret({ aktif, fen, nilaiTerbaik = null, idEngine }) {
  const [bantuan, setBantuan] = useState(null);
  const [status, setStatus] = useState("idle"); // idle | menunggu | menghitung | siap | gagal

  const engineRef = useRef(null);
  const cacheRef = useRef(new Map());
  const jamRef = useRef(null);
  const nomorRef = useRef(0);
  const aktifRef = useRef(aktif);
  aktifRef.current = aktif;
  const nilaiTerbaikRef = useRef(nilaiTerbaik);
  nilaiTerbaikRef.current = nilaiTerbaik;
  const idEngineRef = useRef(idEngine);
  idEngineRef.current = idEngine;

  /** Buang worker bantuan (dipakai saat sakelar dimatikan / komponen dilepas). */
  const matikanEngineBantuan = useCallback(() => {
    engineRef.current?.tamat();
    engineRef.current = null;
  }, []);

  useEffect(() => {
    if (aktif) return undefined;
    // Sakelar dimatikan: hentikan pencarian & buang worker (memori kembali).
    clearTimeout(jamRef.current);
    jamRef.current = null;
    nomorRef.current += 1;
    matikanEngineBantuan();
    setBantuan(null);
    setStatus("idle");
    return undefined;
  }, [aktif, matikanEngineBantuan]);

  useEffect(
    () => () => {
      clearTimeout(jamRef.current);
      matikanEngineBantuan();
    },
    [matikanEngineBantuan],
  );

  /** Hentikan pencarian yang sedang jalan dan sembunyikan bantuan. */
  const bersihkan = useCallback(() => {
    clearTimeout(jamRef.current);
    jamRef.current = null;
    nomorRef.current += 1;
    engineRef.current?.setop();
    setBantuan(null);
    setStatus("idle");
  }, []);

  /**
   * Minta bantuan untuk satu kandidat langkah (dipanggil saat petak tujuan
   * dilintasi selama seret).
   */
  const panggil = useCallback(
    ({ dari, tujuan, promosi }) => {
      if (!aktifRef.current || !fen || !dari || !tujuan || dari === tujuan) return;
      if (promosiLangkah(fen, dari, tujuan) && !promosi) {
        setBantuan(null);
        setStatus("idle");
        return;
      }

      const hipotetis = susunFenHipotetis(fen, dari, tujuan, promosi || "q");
      if (!hipotetis) {
        setBantuan(null);
        return;
      }

      const sisi = fen.split(" ")[1] === "b" ? "b" : "w";
      const tersimpan = cacheRef.current.get(hipotetis);
      if (tersimpan) {
        setBantuan(susunBantuan({ tujuan, ...tersimpan, nilaiTerbaik: nilaiTerbaikRef.current, sisi }));
        setStatus("siap");
        return;
      }

      // Petak baru: sembunyikan hasil petak lama, tunggu jeda sebelum bertanya.
      clearTimeout(jamRef.current);
      nomorRef.current += 1;
      const nomor = nomorRef.current;
      setBantuan(null);
      setStatus("menunggu");
      jamRef.current = setTimeout(async () => {
        jamRef.current = null;
        const pilihan = cariEngine(idEngineRef.current);
        const engine = (engineRef.current ||= new EngineCatur({
          url: pilihan.url,
          hash: 16,
          threads: 1,
          onError: () => {
            if (nomorRef.current === nomor && aktifRef.current) setStatus("gagal");
          },
        }));
        try {
          await engine.mulai();
          // Seret bisa berakhir (atau petak berganti) saat worker masih dimuat;
          // jangan kirim pencarian yang sudah tidak dibutuhkan.
          if (nomor !== nomorRef.current || !aktifRef.current) return;
          setStatus("menghitung");
          const hasil = await engine.cari({
            fen: hipotetis,
            kedalaman: KEDALAMAN_BANTUAN,
            movetime: MOVETIME_BANTUAN,
          });
          if (nomor !== nomorRef.current || !aktifRef.current) return; // hasil basi
          const giliranHipotetis = hipotetis.split(" ")[1] === "b" ? "b" : "w";
          const cpPutih = cpPutihDariInfo(hasil.info, giliranHipotetis);
          const dataKandidat = {
            nilaiKandidat: cpPutih,
            uci: hasil.uci || hasil.info?.pv?.[0] || null,
            kedalaman: hasil.info?.kedalaman ?? null,
          };
          cacheRef.current.set(hipotetis, dataKandidat);
          while (cacheRef.current.size > CACHE_MAKS) {
            cacheRef.current.delete(cacheRef.current.keys().next().value);
          }
          setBantuan(susunBantuan({ tujuan, ...dataKandidat, nilaiTerbaik: nilaiTerbaikRef.current, sisi }));
          setStatus("siap");
        } catch {
          // Pencarian dibatalkan/digantikan bukan kegagalan yang perlu ditampilkan.
          if (nomor === nomorRef.current && aktifRef.current) setStatus("gagal");
        }
      }, JEDA_BANTUAN_MS);
    },
    [fen],
  );

  /** Peta petak→warna untuk papan (hanya satu petak: tujuan yang diseret). */
  const petakBantuan = useMemo(
    () => (bantuan ? { [bantuan.tujuan]: bantuan.warna } : null),
    [bantuan],
  );

  /** Panah langkah lawan — warna merah (ancaman), terpisah dari panah mesin. */
  const panahBantuan = useMemo(
    () => (bantuan?.panah ? { ...bantuan.panah, warna: "merah" } : null),
    [bantuan],
  );

  return { bantuan, status, petakBantuan, panahBantuan, panggil, bersihkan };
}
