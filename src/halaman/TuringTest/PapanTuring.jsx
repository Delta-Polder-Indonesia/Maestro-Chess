import { useRef, useContext, useEffect } from "react";
import { ConfigContext } from "../../modul/sesi/preferensi.js";
import useUkuranPapan from "../../components/chess/useUkuranPapan.js";
import PapanInteraktif from "../TekaTeki/papan/papanInteraktif.jsx";
import { useTandaBantu } from "../TekaTeki/logika/tandaBantu.js";
const KOORDINAT = { no: "tidak", edge: "tepi", all: "semua" };
export default function PapanTuring({ fen, akhir, aktif }) {
  const ref = useRef(null); const ukuran = useUkuranPapan(ref, aktif, 0);
  const config = useContext(ConfigContext);
  const { tanda, tandaPetak, tandaPanah, hapusSemuaTanda } = useTandaBantu();
  useEffect(() => { hapusSemuaTanda(); }, [fen, hapusSemuaTanda]);
  return <div ref={ref} className="flex aspect-square w-full min-w-0 shrink-0 items-start justify-center lg:aspect-auto lg:min-h-0 lg:w-auto lg:flex-1" data-uji="turing-papan"><div style={{ width: ukuran, height: ukuran }}>
    <PapanInteraktif fen={fen} orientasi="w" boardOrientation={config?.boardOrientation?.[0]} langkahAkhir={akhir} terkunci membeku={!aktif}
      setBidak={config?.pieceSet?.[0] ?? "cburnett"} tema={config?.boardTheme?.[0] ?? 0}
      tampilKoordinat={KOORDINAT[config?.coordinates?.[0] ?? "edge"] ?? "tepi"}
      sorotLangkahAkhir={config?.moveHighlight?.[0] ?? true} animasi={(config?.animateMoves?.[0] ?? true) && config?.animationSpeed?.[0] !== "disabled"}
      hapusTandaSaatKlik={config?.eraseArrowsOnClick?.[0] ?? true}
      tanda={tanda} onTandaPetak={tandaPetak} onTandaPanah={tandaPanah} onHapusTanda={hapusSemuaTanda} />
  </div></div>;
}
