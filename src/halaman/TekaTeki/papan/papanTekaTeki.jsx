/**
 * Pembungkus papan teka-teki: memiliki keadaan interaksi (petak terpilih,
 * sasaran langkah sah, promosi, tanda bantu) dan meneruskan peristiwa drag/klik
 * dari PapanInteraktif ke sesi (`onLangkah`). Tema/set bidak/koordinat dibaca
 * dari ConfigContext (Pengaturan umum), sama seperti papan Analisa.
 *
 * Papan interaktifnya diadopsi dari ChessClub (drag bidak hantu, pointer capture,
 * slop 5px, klik-untuk-jalan, klik-kanan batal seret) — lihat papanInteraktif.jsx.
 *
 * Hover sasaran gaya PeshkaChess (`onHoverSasaran`) dilaporkan baik untuk klik
 * maupun seret, sehingga chip eval dan panah balasan lawan berperilaku seragam.
 */
import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { Chess } from "chess.js";
import { ConfigContext } from "../../../modul/sesi/preferensi.js";
import { buatIntentLangkah, aksiPilihan, orientasiEfektif, periksaIntentLangkah, petaBidak } from "../../../modul/papan/index.js";
import { mainkanSuara, SUARA } from "../../../lib/suara.js";
import PapanInteraktif from "./papanInteraktif.jsx";
import DialogPromosi from "./dialogPromosi.jsx";
import { useTandaBantu } from "../logika/tandaBantu.js";

const KOORDINAT = { no: "tidak", edge: "tepi", all: "semua" };

export default function PapanTekaTeki({
  fen, pihak, ukuran, onLangkah, petunjuk, kesalahan = null, sorotBenar = null,
  langkahAkhir, langkahLuncur, terkunci, panahAnalisis = [], panahBalasan = [], tampilkanBidak = true,
  chips = null,
  onMulaiSeret,
  onHoverSasaran,
  atributPetak = null,
  atributPapan = null,
  membeku = false,
  editor = null,
  palet = null,
  resetTanda = 0,
}) {
  const modeEditor = !!editor;
  const config = useContext(ConfigContext);
  const boardTheme = config?.boardTheme?.[0] ?? 0;
  const pieceSet = config?.pieceSet?.[0] ?? "cburnett";
  const coordinates = config?.coordinates?.[0] ?? "edge";
  const tampilTitikLangkah = config?.showLegalMoves?.[0] ?? true;
  const sorotLangkahAkhir = config?.moveHighlight?.[0] ?? true;
  const animasi = (config?.animateMoves?.[0] ?? true) && config?.animationSpeed?.[0] !== "disabled";
  const promosiOtomatis = config?.autoPromote?.[0] ?? false;
  const hapusTandaSaatKlik = config?.eraseArrowsOnClick?.[0] ?? true;
  const orientasiVisual = orientasiEfektif(config?.boardOrientation?.[0], pihak ?? "w");
  // Suara papan mengikuti preferensi bersama yang sama dengan papan Analisa
  // (ConfigContext.boardSounds); tidak ada sistem audio kedua di sini.
  const suaraPapan = config?.boardSounds?.[0] ?? true;
  const [terpilih, setTerpilih] = useState(null);
  const [promosi, setPromosi] = useState(null); // { from, to, warna }
  const [promosiKeluar, setPromosiKeluar] = useState(null);
  const promosiRef = useRef(null);
  useEffect(() => {
    if (!promosiKeluar) return undefined;
    const timer = setTimeout(() => setPromosiKeluar(null), 150);
    return () => clearTimeout(timer);
  }, [promosiKeluar]);
  const { tanda, tandaPetak, tandaPanah, hapusSemuaTanda } = useTandaBantu();
  const resetTandaSebelum = useRef(resetTanda);
  useEffect(() => {
    if (resetTandaSebelum.current === resetTanda) return;
    resetTandaSebelum.current = resetTanda;
    hapusSemuaTanda();
  }, [resetTanda, hapusSemuaTanda]);

  // Posisi berganti (langkah dimainkan / soal baru) atau papan terkunci →
  // pilihan DAN dialog promosi lama dibersihkan. Dialog yang dibiarkan terbuka
  // akan menempel pada soal berikutnya dan tombolnya mengirim langkah promosi
  // dari soal lama ke posisi yang baru.
  useEffect(() => { setTerpilih(null); setPromosi(null); promosiRef.current = null; }, [fen, terkunci, modeEditor]);

  const chipPeta = useMemo(() => {
    if (!terpilih || !chips) return null;
    const out = {};
    for (const dariUci in chips) {
      if (!dariUci.startsWith(terpilih)) continue;
      const chip = chips[dariUci];
      if (!chip) continue;
      if (chip.promosi && chip.promosi !== "q") continue;
      out[dariUci.slice(2, 4)] = chip;
    }
    return out;
  }, [terpilih, chips]);

  const { sasaran, sasaranTangkap } = useMemo(() => {
    if (!terpilih || !fen || terkunci || modeEditor) return { sasaran: [], sasaranTangkap: [] };
    try {
      const langkah = new Chess(fen).moves({ square: terpilih, verbose: true });
      return {
        sasaran: langkah.map((m) => m.to),
        sasaranTangkap: langkah.filter((m) => m.captured).map((m) => m.to),
      };
    } catch {
      return { sasaran: [], sasaranTangkap: [] };
    }
  }, [fen, terpilih, terkunci, modeEditor]);

  function cobaLangkah(from, to, promo) {
    if (editor) { editor.onPindah(from, to); setTerpilih(null); return; }
    if (terkunci || !fen || !to || from === to || (promosiRef.current && !promo)) return;
    let game;
    try { game = new Chess(fen); } catch { return; }
    const bidak = game.get(from);
    const hasilIntent = periksaIntentLangkah(game, { from, to });
    if (hasilIntent.jenis === "ilegal") {
      // Langkah ilegal menurut aturan catur: ditolak tanpa mengubah posisi
      // logis maupun visual. Ini berbeda dari langkah legal-tetapi-salah
      // pada solusi, yang dinilai dan diberi umpan balik oleh sesi.
      if (suaraPapan) mainkanSuara(SUARA.ilegal);
      return;
    }
    const butuhPromosi = hasilIntent.jenis === "promosi";
    if (butuhPromosi && !promo) {
      if (promosiOtomatis) {
        setTerpilih(null);
        onLangkah(buatIntentLangkah(from, to, "q"));
        return;
      }
      const permintaan = { from, to, warna: bidak.color, fen };
      promosiRef.current = permintaan;
      setPromosiKeluar(null);
      setPromosi(permintaan);
      return;
    }
    setTerpilih(null);
    onLangkah(buatIntentLangkah(from, to, promo));
  }

  function pilihPetak(sq) {
    if (editor) { if (!editor.bidak) setTerpilih(petaBidak(fen)[sq] ? sq : null); return; }
    if (terkunci || !fen || promosiRef.current) return;
    try {
      const game = new Chess(fen);
      const bidak = game.get(sq);
      setTerpilih(bidak && bidak.color === game.turn() ? sq : null);
    } catch { setTerpilih(null); }
  }

  function klikPetak(sq) {
    if (editor) {
      if (editor.bidak) { editor.onLetak(sq, editor.bidak); setTerpilih(null); }
      else if (terpilih && terpilih !== sq) { editor.onPindah(terpilih, sq); setTerpilih(null); }
      else if (terpilih === sq) setTerpilih(null);
      else pilihPetak(sq);
      return;
    }
    if (terkunci || !fen || promosiRef.current) return;
    const aksi = aksiPilihan({ terpilih, petak: sq, tujuan: sasaran.includes(sq) });
    if (aksi === "tujuan") { cobaLangkah(terpilih, sq); return; }
    if (aksi === "batal") { setTerpilih(null); return; }
    if (terpilih) {
      try {
        const game = new Chess(fen);
        if (game.get(sq)?.color !== game.turn()) {
          if (suaraPapan) mainkanSuara(SUARA.ilegal);
          setTerpilih(null);
          return;
        }
      } catch { return; }
    }
    pilihPetak(sq);
  }

  // Petak raja yang sedang skak, diturunkan murni dari aturan chess.js
  // (isCheck + raja milik pihak yang sedang giliran) — bukan hitungan visual.
  const petakSkak = useMemo(() => {
    if (!fen) return null;
    try {
      const game = new Chess(fen);
      if (!game.isCheck()) return null;
      for (const baris of game.board()) {
        for (const sel of baris) {
          if (sel?.type === "k" && sel.color === game.turn()) return sel.square;
        }
      }
      return null;
    } catch { return null; }
  }, [fen]);

  // Petunjuk sesi (petak → panah) dipetakan ke sorotan petak asal/tujuan papan.
  const petunjukPapan = useMemo(() => {
    if (petunjuk?.panah) return { from: petunjuk.panah.from, to: petunjuk.panah.to };
    if (petunjuk?.petak) { const kotak = petunjuk.petak; return { from: kotak, to: kotak }; }
    return null;
  }, [petunjuk]);

  if (!fen) {
    return <div style={{ width: ukuran, height: ukuran }} className="animate-pulse rounded-[3px] bg-backgroundBox ring-1 ring-black/10" aria-hidden="true" />;
  }

  // Mode rating memakai sorotan hijau untuk langkah benar dan merah untuk
  // langkah salah; sorotan hijau petunjuk dipakai bila keduanya tidak ada.
  return (
    <div className="relative" style={{ width: ukuran, height: ukuran }}>
      <PapanInteraktif
        fen={fen}
        pratinjauPromosi={promosi && promosi.fen === fen && !terkunci ? { from: promosi.from, to: promosi.to } : null}
        orientasi={pihak}
        boardOrientation={config?.boardOrientation?.[0]}
        terpilih={terpilih}
        sasaran={sasaran}
        sasaranTangkap={sasaranTangkap}
        petunjuk={sorotBenar ?? petunjukPapan}
        kesalahan={kesalahan}
        petakSkak={petakSkak}
        langkahAkhir={langkahAkhir}
        langkahLuncur={langkahLuncur}
        terkunci={terkunci || !!promosi}
        membeku={membeku}
        atributPetak={atributPetak}
        atributPapan={atributPapan}
        modeEditor={modeEditor}
        setBidak={pieceSet}
        tema={boardTheme}
        palet={palet}
        tampilKoordinat={KOORDINAT[coordinates] ?? "tepi"}
        tampilTitikLangkah={tampilTitikLangkah}
        sorotLangkahAkhir={sorotLangkahAkhir}
        animasi={animasi && !editor}
        hapusTandaSaatKlik={hapusTandaSaatKlik}
        onKlik={klikPetak}
        onPilih={pilihPetak}
        onMulaiSeret={editor ? () => {} : (petak) => { pilihPetak(petak); onMulaiSeret?.(petak); }}
        onSelesaiSeret={(from, to, klikUlang) => {
          if (editor) {
            if (to !== from) { editor.onPindah(from, to); setTerpilih(null); }
            else if (editor.bidak) { editor.onLetak(to, editor.bidak); setTerpilih(null); }
            else if (klikUlang) setTerpilih(null);
            else if (terpilih && terpilih !== to) { editor.onPindah(terpilih, to); setTerpilih(null); }
            else setTerpilih(from);
            return;
          }
          if (klikUlang) { setTerpilih(null); return; }
          cobaLangkah(from, to);
        }}
        onBatalSeret={() => setTerpilih(null)}
        onBatalPilih={() => setTerpilih(null)}
        onHapusBidak={editor ? (sq) => { editor.onPindah(sq, null); setTerpilih(null); } : undefined}
        onJatuh={cobaLangkah}
        onTandaPetak={tandaPetak}
        onTandaPanah={tandaPanah}
        onHapusTanda={hapusSemuaTanda}
        tanda={tanda}
        panahAnalisis={panahAnalisis}
        panahBalasan={panahBalasan}
        chips={chipPeta}
        onHoverSasaran={onHoverSasaran}
        tampilkanBidak={tampilkanBidak}
      />
      {(promosi || promosiKeluar) && (
        <DialogPromosi
          warna={(promosi || promosiKeluar).warna}
          tujuan={(promosi || promosiKeluar).to}
          orientasi={orientasiVisual}
          setBidak={pieceSet}
          aktif={!!promosi}
          onPilih={(tipe) => {
            const permintaan = promosiRef.current;
            if (!permintaan) return;
            promosiRef.current = null;
            setPromosiKeluar(permintaan);
            setPromosi(null);
            cobaLangkah(permintaan.from, permintaan.to, tipe);
          }}
          onBatal={() => {
            if (!promosiRef.current) return;
            setPromosiKeluar(promosiRef.current);
            promosiRef.current = null;
            setPromosi(null);
            setTerpilih(null);
          }}
        />
      )}
    </div>
  );
}
