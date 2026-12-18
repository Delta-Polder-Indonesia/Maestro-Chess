import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Chess } from "chess.js";
import { EngineCatur } from "../modul/analisis/mesin.js";

const KUNCI_TAMPILAN_PANAH_MESIN = "chessclub.tampilanPanahMesin";

/** Preferensi panah dibagi oleh Papan Interaktif dan Teka-Teki. */
export function bacaTampilanPanahMesin() {
  try {
    return globalThis.localStorage?.getItem(KUNCI_TAMPILAN_PANAH_MESIN) !== "0";
  } catch {
    return true;
  }
}

/**
 * Probabilitas menang Putih dari skor centipawn — kurva logistik ala Lichess.
 * +100 cp ≈ 64%, +300 cp ≈ 85%, −50 cp ≈ 43%, dst.
 */
function probMenangPutih(cp) {
  const persen = 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
  return Math.min(100, Math.max(0, persen)) / 100;
}

/** Deret langkah UCI ("e2e4", "e7e8q", …) → deret SAN pada posisi `fen`. */
export function sanDariUci(fen, daftarUci) {
  const game = new Chess(fen);
  const san = [];
  for (const u of daftarUci) {
    let pindah;
    try {
      pindah = game.move({
        from: u.slice(0, 2),
        to: u.slice(2, 4),
        promotion: u.length > 4 ? u[4] : undefined,
      });
    } catch {
      pindah = null;
    }
    if (!pindah) break;
    san.push(pindah.san);
  }
  return san;
}

/**
 * Ubah keluaran "info" UCI menjadi bentuk siap tampil. Skor UCI selalu
 * relatif terhadap pihak yang melangkah — di sini dinormalisasi menjadi
 * sudut pandang Putih agar konsisten dengan bilah evaluasi.
 *
 * Mate 0 = pihak bergilir SUDAH mati: pemenang adalah lawannya. Tanda
 * kemenangan tak bisa dikodekan di angka 0 (`0 × arah = 0`), jadi `cpPutih`
 * dan `teksSkor` memakai `giliran` posisi — tanpa ini mate-0 selalu terbaca
 * sebagai kemenangan Hitam. (Hook di bawah melewatkan posisi terminal,
 * jadi cabang ini pertahanan-lapis, bukan jalur hidup — dikunci uji.)
 */
export function susunHasilEngine(info, fen, giliran) {
  const arah = giliran === "w" ? 1 : -1;
  let teksSkor;
  let cpPutih;
  let matePutih = null;
  if (info.mate !== null && info.mate !== undefined) {
    matePutih = info.mate * arah;
    if (Number(info.mate) === 0) {
      const putihMenang = giliran !== "w";
      cpPutih = putihMenang ? 10000 : -10000;
      teksSkor = `${putihMenang ? "+" : "-"}M0`;
    } else {
      cpPutih = matePutih > 0 ? 10000 : -10000;
      teksSkor = `${matePutih > 0 ? "+" : "-"}M${Math.abs(matePutih)}`;
    }
  } else {
    cpPutih = Math.round(info.cp * arah);
    teksSkor = `${cpPutih >= 0 ? "+" : "-"}${(Math.abs(cpPutih) / 100).toFixed(2)}`;
  }
  return {
    // Identitas posisi: pemanggil yang menahan hasil ini (mis. bilah
    // evaluasi mode Manusia vs Mesin) wajib membandingkan `fen` ini dengan
    // FEN yang sedang tampil sebelum memakainya — hasil basi dari posisi
    // lama tidak boleh dikira evaluasi posisi baru hanya karena depth/objek
    // lebih baru.
    fen,
    teksSkor,
    cpPutih,
    matePutih,
    poinPutih: probMenangPutih(cpPutih),
    pvSan: sanDariUci(fen, info.pv),
    pvUci: info.pv,
    kedalaman: info.kedalaman,
  };
}

/**
 * Hook analisis Stockfish untuk satu posisi FEN yang berubah-ubah.
 *
 * Dipakai halaman Papan Interaktif dan Teka-Teki. Satu-satunya penggerak
 * adalah `fen` (plus tombol nyala dan durasi analisis): setiap posisi baru
 * otomatis dianalisis; pencarian lama dihentikan dengan rapi lewat antrean
 * di dalam EngineCatur. Worker (±7 MB) hanya diunduh saat pertama
 * dinyalakan dan dibuang sepenuhnya saat komponen dilepas.
 *
 * @param {string} fen posisi saat ini (boleh string kosong saat belum siap)
 * @param {object} [opsi] pengaturan engine (semua opsional; kosong = bawaan):
 *   `url`, `hash`, `threads`, `skill` — mengubah engine (worker dibuat ulang);
 *   `kedalaman` (depth, null = tanpa batas kedalaman), `multiPv` — per analisis;
 *   `tampilPanahMesin` + `setTampilPanahMesin` — preferensi panah dikendalikan
 *   pemanggil (mis. Pengaturan Workspace), bila tidak ada dipakai state lokal.
 */
export function useEngineCatur(fen, opsi = {}) {
  const {
    url,
    hash,
    threads,
    skill,
    kedalaman = null,
    multiPv = 1,
    tampilPanahMesin: panahKendali,
    setTampilPanahMesin: setPanahKendali,
  } = opsi;
  const [engineNyala, setEngineNyala] = useState(false);
  const [statusEngine, setStatusEngine] = useState("mati"); // mati | memuat | siap | gagal
  const [kecepatanEngine, setKecepatanEngine] = useState(800); // movetime (ms)
  const [hasilEngine, setHasilEngine] = useState(null);
  const [panahLokal, setPanahLokal] = useState(bacaTampilanPanahMesin);
  const tampilPanahMesin = panahKendali ?? panahLokal;
  const setTampilPanahMesin = setPanahKendali ?? setPanahLokal;
  // Identitas engine: bila berganti, worker lama dibuang dan worker baru dibuat.
  const kunciEngine = `${url ?? ""}|${hash ?? ""}|${threads ?? ""}|${skill ?? ""}`;

  useEffect(() => {
    try {
      globalThis.localStorage?.setItem(
        KUNCI_TAMPILAN_PANAH_MESIN,
        tampilPanahMesin ? "1" : "0"
      );
    } catch {
      /* localStorage tidak tersedia atau penuh — preferensi tetap berlaku sesi ini. */
    }
  }, [tampilPanahMesin]);

  const engineRef = useRef(null);
  // Nomor generasi permintaan analisis: dinaikkan setiap kali efek di bawah
  // dijalankan ulang (fen berganti, engine dinyala/dimatikan, atau kecepatan
  // berubah), APA PUN cabang yang diambil. Callback `padaInfo`/`padaSelesai`
  // milik permintaan lama membandingkan nomor generasi miliknya dengan nilai
  // ref TERKINI sebelum memakai hasilnya — bukan sekadar membandingkan FEN.
  // Perbandingan FEN saja tidak cukup: undo lalu redo bisa membuat posisi
  // yang sama persis muncul lagi, dan hasil generasi LAMA untuk FEN itu
  // tidak boleh dikira mewakili permintaan BARU untuk FEN yang sama.
  const requestIdRef = useRef(0);

  // Ganti engine/hash/threads/skill, atau unmount → worker dibuang. Dideklarasikan
  // SEBELUM efek analisis di bawah agar cleanup-nya jalan lebih dulu.
  useEffect(
    () => () => {
      engineRef.current?.tamat();
      engineRef.current = null;
    },
    [kunciEngine]
  );

  useEffect(() => {
    const requestId = ++requestIdRef.current;
    if (!engineNyala || !fen) return undefined;

    // Posisi akhir (skakmat/remis) tidak perlu dianalisis.
    let selesai;
    try {
      selesai = new Chess(fen).isGameOver();
    } catch {
      selesai = false;
    }
    if (selesai) {
      engineRef.current?.setop();
      setHasilEngine(null);
      return undefined;
    }

    const giliran = fen.split(" ")[1] === "b" ? "b" : "w";
    const engine = (engineRef.current ||= new EngineCatur({ url, hash, threads, skill }));

    const minta = () => {
      // Posisi berganti → hapus panah lama agar tidak menyesatkan sebelum
      // balasan pertama engine tiba.
      setHasilEngine(null);
      engine.analisis(fen, {
        movetime: kecepatanEngine,
        kedalaman,
        multiPv,
        padaInfo: (info) => {
          if (requestIdRef.current !== requestId) return;
          setHasilEngine(susunHasilEngine(info, fen, giliran));
        },
        padaSelesai: (uci) => {
          if (requestIdRef.current !== requestId) return;
          setHasilEngine((lama) => (lama ? { ...lama, bestUci: uci } : lama));
        },
      });
    };

    let hidup = true;
    engine
      .mulai()
      .then(() => {
        if (!hidup) return;
        setStatusEngine("siap");
        minta();
      })
      .catch(() => {
        if (hidup) setStatusEngine("gagal");
      });

    return () => {
      hidup = false;
      engine.setop();
    };
  }, [engineNyala, fen, kecepatanEngine, kunciEngine, kedalaman, multiPv, hash, skill, threads, url]);

  /** Apakah posisi saat ini sudah selesai (untuk pesan di panel engine). */
  const permainanSelesai = useMemo(() => {
    if (!fen) return false;
    try {
      return new Chess(fen).isGameOver();
    } catch {
      return false;
    }
  }, [fen]);

  /** Panah saran engine (biru) — terpisah dari tanda buatan pengguna. */
  const panahMesin = useMemo(() => {
    if (!engineNyala || !hasilEngine) return null;
    // Hasil yang masih tampil bisa milik posisi SEBELUMNYA (analisis baru
    // belum menjawab, efek pembersihannya berjalan sesudah paint). Panah dari
    // posisi lama di atas papan baru adalah artefak menyesatkan — syaratkan
    // `fen` hasil sama dengan posisi yang sedang tampil.
    if (hasilEngine.fen && hasilEngine.fen !== fen) return null;
    const u = hasilEngine.bestUci || hasilEngine.pvUci?.[0];
    if (!u || u.length < 4) return null;
    return { from: u.slice(0, 2), to: u.slice(2, 4), warna: "biru" };
  }, [engineNyala, hasilEngine, fen]);

  const nyalakanEngine = useCallback(() => {
    setEngineNyala(true);
    setStatusEngine((s) => (s === "siap" ? s : "memuat"));
  }, []);

  const matikanEngine = useCallback(() => {
    setEngineNyala(false);
    setStatusEngine("mati");
    setHasilEngine(null);
    engineRef.current?.setop();
  }, []);

  return {
    engineNyala,
    statusEngine,
    kecepatanEngine,
    setKecepatanEngine,
    hasilEngine,
    permainanSelesai,
    panahMesin,
    tampilPanahMesin,
    setTampilPanahMesin,
    nyalakanEngine,
    matikanEngine,
  };
}
