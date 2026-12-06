/* Adaptor papan Analisa ke dialog promosi bersama. */
import DialogPromosi from "../../../../../components/chess/DialogPromosi.jsx";

export default function Coronation({ white, tujuan, coroningWhite, pieceSet, t, aktif, clearCoronation, coronate }) {
  return <DialogPromosi
    warna={coroningWhite ? "w" : "b"}
    tujuan={tujuan}
    orientasi={white ? "w" : "b"}
    setBidak={pieceSet}
    t={t}
    aktif={aktif}
    onPilih={coronate}
    onBatal={clearCoronation}
  />;
}
