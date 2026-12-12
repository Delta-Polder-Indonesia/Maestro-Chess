import { createPortal } from "react-dom";
import { Chess } from "chess.js";
import { PieceSVG } from "../../../../components/svg/index.js";

/** Adopsi pola ChessClub: papan view-only setelah langkah, portal di luar panel scroll. */
export default function PratinjauNotasi({ gerak, rect, tema, setBidak, orientasi = "w" }) {
  if (typeof document === "undefined" || typeof window === "undefined") return null;
  let posisi;
  try { posisi = new Chess(gerak.fen); } catch { return null; }
  const ukuran = Math.min(250, window.innerWidth - 16, window.innerHeight - 16);
  if (ukuran <= 0) return null;
  const left = Math.max(8, Math.min(rect.left + rect.width / 2 - ukuran / 2, window.innerWidth - ukuran - 8));
  const top = rect.bottom + 8 + ukuran <= window.innerHeight - 8 ? rect.bottom + 8 : Math.max(8, rect.top - ukuran - 8);
  const petak = Array.from({ length: 64 }, (_, i) => {
    const row = Math.floor(i / 8), col = i % 8;
    const sq = `${"abcdefgh"[orientasi === "b" ? 7 - col : col]}${orientasi === "b" ? row + 1 : 8 - row}`;
    const bidak = posisi.get(sq);
    const akhir = sq === gerak.from || sq === gerak.to;
    const skak = posisi.isCheck() && bidak?.type === "k" && bidak.color === posisi.turn();
    return <div key={sq} data-petak-preview={sq} className="relative flex items-center justify-center" style={{ backgroundColor: (row + col) % 2 === 0 ? tema.white : tema.black }}>
      {akhir ? <span data-preview-akhir={sq} className="absolute inset-0 opacity-50" style={{ backgroundColor: tema.highlight }} /> : null}
      {skak ? <span data-preview-skak={sq} className="absolute inset-0 bg-lossRed opacity-60" /> : null}
      {bidak ? <PieceSVG piece={bidak.type} color={bidak.color} set={setBidak} size={`${ukuran / 8}px`} className="relative" draggable={false} /> : null}
    </div>;
  });
  return createPortal(<div aria-hidden="true" data-uji="pratinjau-notasi" data-fen={gerak.fen} className="pointer-events-none fixed z-[950] grid grid-cols-8 grid-rows-8 overflow-hidden rounded border border-border shadow-lg" style={{ top, left, width: ukuran, height: ukuran }}>{petak}</div>, document.body);
}
