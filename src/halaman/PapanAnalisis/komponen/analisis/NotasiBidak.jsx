import { useMemo } from "react";
import { PieceSVG } from "../../../../components/svg/index.js";
import { bidakDariNotasi } from "../../logika/bidakNotasi.js";

/** Ikon melengkapi, bukan mengganti SAN maupun nama aksesibel tombol. */
export default function NotasiBidak({ fen, san, langkahSebelum, setBidak = "cburnett" }) {
  const bidak = useMemo(() => bidakDariNotasi(fen, san, langkahSebelum), [fen, san, langkahSebelum]);
  return (
    <span className="inline-flex w-[5.5rem] items-center gap-1 whitespace-nowrap align-middle text-center">
      {bidak ? <span aria-hidden="true" className={`pointer-events-none inline-flex size-6 shrink-0 items-center justify-center rounded-[3px] ${bidak.color === "b" ? "bg-backgroundWhiteClock" : "bg-backgroundBlackClock"}`}>
        <PieceSVG piece={bidak.piece} color={bidak.color} set={setBidak} size="20px" draggable={false} />
      </span> : <span aria-hidden="true" className="inline-flex size-6 shrink-0" />}
      <span className="w-[3.75rem] shrink-0 text-center">{san || "—"}</span>
    </span>
  );
}
