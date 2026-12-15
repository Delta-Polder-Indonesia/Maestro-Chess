import { ChessPiece } from "../../components/chess/ChessPiece.jsx";

/** Gambar memakai set dan warna giliran yang sama dengan papan. */
export default function UndianHandBrain({ jenis, warna, setBidak, statusTeks, ui }) {
  if (!jenis) return null;
  const piece = warna === "w" ? jenis.toUpperCase() : jenis;
  return <div className="flex flex-col items-center gap-3 text-center" data-uji="hand-brain-undian">
    <p role="status" className="text-sm font-semibold text-foreground" data-uji="hand-brain-status">{statusTeks}</p>
    <div role="img" aria-label={ui.jenis[jenis]} className="flex aspect-square w-[150px] max-w-full shrink-0 items-center justify-center rounded-full border-[5px]" style={{ backgroundColor: "#3DA639", borderColor: "#1D511B" }} data-uji="hand-brain-gambar-undian">
      <div className="h-[72%] w-[72%]" aria-hidden="true">
        <ChessPiece piece={piece} set={setBidak} />
      </div>
    </div>
    <p className="text-lg font-semibold text-foreground" data-uji="hand-brain-nama-undian">{ui.jenis[jenis]}</p>
  </div>;
}
