import { useRef } from "react";
import useUkuranPapan from "../../components/chess/useUkuranPapan.js";
import PapanTekaTeki from "../TekaTeki/papan/papanTekaTeki.jsx";

/**
 * Adapter Repertoar ke pembungkus papan bersama. Preferensi, seleksi, promosi,
 * tanda, animasi, dan suara tetap berada pada fondasi Teki; fitur hanya
 * memberikan snapshot posisi dan kebijakan jawabannya.
 */
export default function PapanRepertoar({
  fen,
  warna = "w",
  pihak,
  aktif = true,
  terkunci = true,
  onLangkah,
  onJatuh,
  ...lanjutan
}) {
  const ref = useRef(null);
  const ukuran = useUkuranPapan(ref, aktif, 0);
  // `onLangkah` adalah kontrak fondasi ({from,to,promotion?}); `onJatuh` adalah
  // kontrak lama adapter Repertoar (from,to). Keduanya tetap dapat dipakai.
  const kirim = onLangkah ?? (onJatuh
    ? (intent) => onJatuh(intent.from, intent.to, intent.promotion)
    : undefined);

  return (
    <div ref={ref} className="aspect-square w-full">
      <PapanTekaTeki
        {...lanjutan}
        fen={fen}
        pihak={pihak ?? warna}
        ukuran={ukuran}
        terkunci={!aktif || terkunci}
        onLangkah={kirim}
      />
    </div>
  );
}
