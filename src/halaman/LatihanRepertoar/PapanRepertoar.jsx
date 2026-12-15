import { useRef } from "react";
import useUkuranPapan from "../../components/chess/useUkuranPapan.js";
import PapanTekaTeki from "../TekaTeki/papan/papanTekaTeki.jsx";

/** Adapter yang sama dengan Papan Analisis, memakai preferensi papan Maestro. */
export default function PapanRepertoar({ fen, warna = "w", aktif, terkunci = true, onLangkah, langkahAkhir, petunjuk, kontrolTanda = null }) {
  const ref = useRef(null);
  const ukuran = useUkuranPapan(ref, aktif, 0);
  return <div ref={ref} className="aspect-square w-full">
    <PapanTekaTeki fen={fen} pihak={warna} ukuran={ukuran} terkunci={!aktif || terkunci} onLangkah={onLangkah} langkahAkhir={langkahAkhir} petunjuk={petunjuk} kontrolTanda={kontrolTanda} />
  </div>;
}
