/* Port dari Brilliant-Chess (MIT, © 2025 Delo) — jangan sunting massal tanpa cek README. */
import { useEffect, useRef } from "react";
import { BISHOP, BLACK, KNIGHT, QUEEN, ROOK, WHITE } from "chess.js";
import { PieceSVG } from "../../../../../components/svg/index.js";
import { Gambar as Image } from "../../../../../components/ui/index.js";
import { berkasPublik } from "../../../../../lib/asets.js";

function Coronation(props) {
  const { white, column, coroningWhite, squareSize, clearCoronation, coronate, fokusKembali, t, pieceSet } = props;
  const coronationRef = useRef(null);
  const pieces = [
    QUEEN,
    KNIGHT,
    ROOK,
    BISHOP
  ];
  useEffect(() => {
    coronationRef.current?.querySelector("button")?.focus();
  }, []);
  useEffect(() => {
    function clickClearCoronation(e) {
      if (coronationRef.current?.contains(e.target)) return;
      clearCoronation();
    }
    document.addEventListener("mousedown", clickClearCoronation);
    return () => document.removeEventListener("mousedown", clickClearCoronation);
  }, [clearCoronation]);
  const color = coroningWhite ? WHITE : BLACK;
  const top = white && coroningWhite || !white && !coroningWhite;
  return <div ref={coronationRef} role="group" aria-label={t("analisa.papanKeyboard.promosi")} onKeyDown={(e) => {
    if (e.key !== "Escape") return;
    e.preventDefault();
    e.stopPropagation();
    clearCoronation();
    fokusKembali();
  }} className="flex absolute bg-white z-[90] shadow-lg shadow-black/50 cursor-pointer" style={{ flexDirection: top ? "column" : "column-reverse", top: top ? 0 : void 0, bottom: !top ? 0 : void 0, left: white ? column * squareSize : void 0, right: !white ? column * squareSize : void 0 }}>
            {pieces.map((piece) => <button type="button" aria-label={t("analisa.papanKeyboard.pilihPromosi", { bidak: t(`analisa.papanKeyboard.${piece}`) })} onClick={() => {
    coronate(piece);
    fokusKembali();
  }} key={piece} className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-blue-700">
                    <PieceSVG piece={piece} color={color} size={squareSize} set={pieceSet} />
                </button>)}
            <button type="button" aria-label={t("analisa.papanKeyboard.batalPromosi")} onClick={() => { clearCoronation(); fokusKembali(); }} className="bg-neutral-200 w-full flex justify-center items-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-blue-700" style={{ height: squareSize / 2 }}>
                <Image draggable={false} src={berkasPublik("images/analisa/cross.svg")} alt="" aria-hidden="true" width={squareSize / 4.5} height={squareSize / 4.5} />
            </button>
        </div>;
}
export default Coronation;
