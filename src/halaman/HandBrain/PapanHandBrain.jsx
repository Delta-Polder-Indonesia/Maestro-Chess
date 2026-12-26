import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { ConfigContext } from "../../modul/sesi/preferensi.js";
import useUkuranPapan from "../../components/chess/useUkuranPapan.js";
import PapanInteraktif from "../TekaTeki/papan/papanInteraktif.jsx";
import { useTandaBantu } from "../TekaTeki/logika/tandaBantu.js";

const KOORDINAT = { no: "tidak", edge: "tepi", all: "semua" };
/** Adapter interaksi khusus pembatasan jenis; renderer/gestur/animasi tetap Maestro. */
export default function PapanHandBrain({ papan, jenis, langkah, akhir, aktif, selesai, onLangkah, onSalahJenis }) {
  const wadah = useRef(null);
  const ukuran = useUkuranPapan(wadah, aktif, 0);
  const config = useContext(ConfigContext);
  const [terpilih, setTerpilih] = useState(null);
  const { tanda, tandaPetak, tandaPanah, hapusSemuaTanda } = useTandaBantu();
  const fen = papan.fen();
  const orientasi = papan.turn();
  const terkunci = !aktif || selesai;
  useEffect(() => { setTerpilih(null); hapusSemuaTanda(); }, [fen, aktif, hapusSemuaTanda]);
  const sasaran = useMemo(() => langkah.filter((m) => m.from === terpilih), [langkah, terpilih]);
  const petakSkak = useMemo(() => {
    if (!papan.isCheck()) return null;
    return papan.board().flat().find((p) => p?.type === "k" && p.color === papan.turn())?.square ?? null;
  }, [papan]);
  function pilih(sq, lapor = true) {
    if (terkunci) return;
    const bidak = papan.get(sq);
    if (!bidak || bidak.color !== papan.turn()) { setTerpilih(null); return; }
    if (bidak.type !== jenis) { setTerpilih(null); if (lapor) onSalahJenis(); return; }
    setTerpilih(sq);
  }
  function jalan(from, to) {
    if (terkunci || !from || !to || from === to) return;
    setTerpilih(null); onLangkah(from, to);
  }
  function klik(sq) {
    if (terkunci) return;
    if (terpilih === sq) { setTerpilih(null); return; }
    if (terpilih && papan.get(sq)?.color !== papan.turn()) { jalan(terpilih, sq); return; }
    pilih(sq);
  }
  return <div ref={wadah} className="flex aspect-square w-full min-w-0 shrink-0 items-start justify-center lg:aspect-auto lg:min-h-0 lg:w-auto lg:flex-1" data-uji="hand-brain-papan">
    <div style={{ width: ukuran, height: ukuran }}>
      <PapanInteraktif fen={fen} orientasi={orientasi} boardOrientation={config?.boardOrientation?.[0]} terpilih={terpilih}
        sasaran={sasaran.map((m) => m.to)} sasaranTangkap={sasaran.filter((m) => m.captured).map((m) => m.to)}
        langkahAkhir={akhir} petakSkak={petakSkak} terkunci={terkunci} membeku={terkunci}
        setBidak={config?.pieceSet?.[0] ?? "cburnett"} tema={config?.boardTheme?.[0] ?? 0}
        tampilKoordinat={KOORDINAT[config?.coordinates?.[0] ?? "edge"] ?? "tepi"}
        tampilTitikLangkah={config?.showLegalMoves?.[0] ?? true} sorotLangkahAkhir={config?.moveHighlight?.[0] ?? true}
        animasi={(config?.animateMoves?.[0] ?? true) && config?.animationSpeed?.[0] !== "disabled"}
        hapusTandaSaatKlik={config?.eraseArrowsOnClick?.[0] ?? true}
        onKlik={klik} onPilih={pilih} onMulaiSeret={(sq) => pilih(sq, false)} onJatuh={jalan}
        onSelesaiSeret={(from, to, klikUlang) => {
          if (terkunci) return;
          if (from === to) { if (klikUlang) setTerpilih(null); else pilih(from); }
          else jalan(from, to);
        }}
        onBatalSeret={() => setTerpilih(null)} onBatalPilih={() => setTerpilih(null)}
        tanda={tanda} onTandaPetak={tandaPetak} onTandaPanah={tandaPanah} onHapusTanda={hapusSemuaTanda} />
    </div>
  </div>;
}
