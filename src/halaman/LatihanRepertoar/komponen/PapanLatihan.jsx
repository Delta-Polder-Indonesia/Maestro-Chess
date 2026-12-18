import { useRef } from "react";
import useUkuranPapan from "../../../components/chess/useUkuranPapan.js";
import PapanTekaTeki from "../../TekaTeki/papan/papanTekaTeki.jsx";

/**
 * Papan latihan repertoar: adapter tipis ke pemutar penuh `PapanTekaTeki`
 * (tema/set bidak/kordinat dari Pengaturan, drag-klik, promosi, suara).
 * Wadah yang diukur adalah seluruh kolom papan sehingga sisi = min(lebar,
 * tinggi) dan papan selalu persegi tanpa melimpah.
 */
export default function PapanLatihan({
  fen,
  pihak = "w",
  aktif = true,
  terkunci = false,
  onLangkah,
  langkahAkhir,
}) {
  const ref = useRef(null);
  const ukuran = useUkuranPapan(ref, aktif, 0);
  return (
    <div
      ref={ref}
      data-uji="papan-latihan"
      className="flex h-full w-full min-h-0 items-center justify-center"
    >
      <PapanTekaTeki
        fen={fen}
        pihak={pihak}
        ukuran={ukuran}
        terkunci={!aktif || terkunci}
        onLangkah={onLangkah}
        langkahAkhir={langkahAkhir}
      />
    </div>
  );
}
