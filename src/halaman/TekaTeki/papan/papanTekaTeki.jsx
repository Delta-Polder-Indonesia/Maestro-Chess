/**
 * Pembungkus papan teka-teki: memiliki keadaan interaksi (petak terpilih,
 * sasaran langkah sah, promosi, tanda bantu) dan meneruskan peristiwa drag/klik
 * dari PapanInteraktif ke sesi (`onLangkah`). Tema/set bidak/koordinat dibaca
 * dari ConfigContext (Pengaturan umum), sama seperti papan Analisa.
 *
 * Papan interaktifnya diadopsi dari ChessClub (drag bidak hantu, pointer capture,
 * slop 5px, klik-untuk-jalan, klik-kanan batal seret) — lihat papanInteraktif.jsx.
 */
import { useContext, useEffect, useMemo, useState } from "react";
import { Chess } from "chess.js";
import { ConfigContext } from "../../../modul/sesi/preferensi.js";
import { mainkanSuara, suaraLangkah, SUARA } from "../../../lib/suara.js";
import PapanInteraktif from "./papanInteraktif.jsx";
import DialogPromosi from "./dialogPromosi.jsx";
import { useTandaBantu } from "../logika/tandaBantu.js";

const KOORDINAT = { no: "tidak", edge: "tepi", all: "semua" };

export default function PapanTekaTeki({
  fen, pihak, ukuran, onLangkah, petunjuk, kesalahan = null, sorotBenar = null,
  langkahAkhir, langkahLuncur, terkunci,
}) {
  const config = useContext(ConfigContext);
  const boardTheme = config?.boardTheme?.[0] ?? 0;
  const pieceSet = config?.pieceSet?.[0] ?? "cburnett";
  const coordinates = config?.coordinates?.[0] ?? "edge";
  const tampilTitikLangkah = config?.showLegalMoves?.[0] ?? true;
  const sorotLangkahAkhir = config?.moveHighlight?.[0] ?? true;
  const animasi = (config?.animateMoves?.[0] ?? true) && config?.animationSpeed?.[0] !== "disabled";
  const promosiOtomatis = config?.autoPromote?.[0] ?? false;
  const hapusTandaSaatKlik = config?.eraseArrowsOnClick?.[0] ?? true;
  // Suara papan mengikuti preferensi bersama yang sama dengan papan Analisa
  // (ConfigContext.boardSounds); tidak ada sistem audio kedua di sini.
  const suaraPapan = config?.boardSounds?.[0] ?? true;
  const [terpilih, setTerpilih] = useState(null);
  const [promosi, setPromosi] = useState(null); // { from, to, warna }
  const { tanda, tandaPetak, tandaPanah, hapusSemuaTanda } = useTandaBantu();

  // Posisi berganti (langkah dimainkan / soal baru) atau papan terkunci →
  // pilihan DAN dialog promosi lama dibersihkan. Dialog yang dibiarkan terbuka
  // akan menempel pada soal berikutnya dan tombolnya mengirim langkah promosi
  // dari soal lama ke posisi yang baru.
  useEffect(() => { setTerpilih(null); setPromosi(null); }, [fen, terkunci]);

  const { sasaran, sasaranTangkap } = useMemo(() => {
    if (!terpilih || !fen || terkunci) return { sasaran: [], sasaranTangkap: [] };
    try {
      const langkah = new Chess(fen).moves({ square: terpilih, verbose: true });
      return {
        sasaran: langkah.map((m) => m.to),
        sasaranTangkap: langkah.filter((m) => m.captured).map((m) => m.to),
      };
    } catch {
      return { sasaran: [], sasaranTangkap: [] };
    }
  }, [fen, terpilih, terkunci]);

  function cobaLangkah(from, to, promo) {
    if (terkunci || !fen || !to || from === to) return;
    let game;
    try { game = new Chess(fen); } catch { return; }
    const bidak = game.get(from);
    const legal = game.moves({ square: from, verbose: true }).some((m) => m.to === to);
    if (!legal) {
      // Langkah ilegal menurut aturan catur: ditolak tanpa mengubah posisi
      // logis maupun visual. Ini berbeda dari langkah legal-tetapi-salah
      // pada solusi, yang dinilai dan diberi umpan balik oleh sesi.
      if (suaraPapan) mainkanSuara(SUARA.ilegal);
      return;
    }
    const butuhPromosi = bidak?.type === "p" && (to[1] === "8" || to[1] === "1");
    if (butuhPromosi && !promo) {
      if (promosiOtomatis) {
        setTerpilih(null);
        bunyikanLangkah(from, to, "q");
        onLangkah({ from, to, promotion: "q" });
        return;
      }
      setPromosi({ from, to, warna: bidak.color });
      return;
    }
    setTerpilih(null);
    bunyikanLangkah(from, to, promo);
    onLangkah(promo ? { from, to, promotion: promo } : { from, to });
  }

  // Bunyi langkah (bergerak/menangkap/rokade/promosi/skak) dipilih dari hasil
  // langkah chess.js pada salinan posisi — posisi logis sesi tidak disentuh.
  function bunyikanLangkah(from, to, promo) {
    if (!suaraPapan) return;
    try {
      const salinan = new Chess(fen);
      const gerak = salinan.move({ from, to, promotion: promo });
      mainkanSuara(suaraLangkah(gerak, salinan));
    } catch { /* suara tidak boleh menggagalkan langkah */ }
  }

  function pilihPetak(sq) {
    if (terkunci || !fen) return;
    try {
      const game = new Chess(fen);
      const bidak = game.get(sq);
      setTerpilih(bidak && bidak.color === game.turn() ? sq : null);
    } catch { setTerpilih(null); }
  }

  function klikPetak(sq) {
    if (terkunci || !fen) return;
    if (terpilih && sasaran.includes(sq)) { cobaLangkah(terpilih, sq); return; }
    if (terpilih === sq) { setTerpilih(null); return; }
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
        orientasi={pihak}
        terpilih={terpilih}
        sasaran={sasaran}
        sasaranTangkap={sasaranTangkap}
        petunjuk={sorotBenar ?? petunjukPapan}
        kesalahan={kesalahan}
        petakSkak={petakSkak}
        langkahAkhir={langkahAkhir}
        langkahLuncur={langkahLuncur}
        terkunci={terkunci}
        setBidak={pieceSet}
        tema={boardTheme}
        tampilKoordinat={KOORDINAT[coordinates] ?? "tepi"}
        tampilTitikLangkah={tampilTitikLangkah}
        sorotLangkahAkhir={sorotLangkahAkhir}
        animasi={animasi}
        hapusTandaSaatKlik={hapusTandaSaatKlik}
        onKlik={klikPetak}
        onPilih={pilihPetak}
        onMulaiSeret={pilihPetak}
        onSelesaiSeret={(from, to, klikUlang) => {
          if (klikUlang) { setTerpilih(null); return; }
          cobaLangkah(from, to);
        }}
        onBatalSeret={() => setTerpilih(null)}
        onBatalPilih={() => setTerpilih(null)}
        onJatuh={cobaLangkah}
        onTandaPetak={tandaPetak}
        onTandaPanah={tandaPanah}
        onHapusTanda={hapusSemuaTanda}
        tanda={tanda}
      />
      {promosi && (
        <DialogPromosi
          warna={promosi.warna}
          onPilih={(tipe) => { const { from, to } = promosi; setPromosi(null); cobaLangkah(from, to, tipe); }}
          onBatal={() => { setPromosi(null); setTerpilih(null); }}
        />
      )}
    </div>
  );
}
