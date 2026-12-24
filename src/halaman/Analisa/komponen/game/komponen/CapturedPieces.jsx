/* Port dari Brilliant-Chess (MIT, © 2025 Delo).
 * Bidak yang dimakan menggunakan SVG Cburnett yang sama dengan papan. */

import { formatAdvantage } from "../util/index.js";
import { PIECES_ORDER } from "../data/index.js";
import { useContext, useMemo } from "react";
import { BISHOP, KNIGHT, PAWN, ROOK } from "chess.js";
import { ChessPiece } from "../../../../../components/chess/ChessPiece.jsx";
import { ConfigContext } from "../../../../../modul/sesi/preferensi.js";

export default function CapturedPieces({ white = false, pieces = [], advantage = 0 }) {
  const config = useContext(ConfigContext);
  const pieceSet = config.pieceSet?.[0] ?? "cburnett";
  // Tampilan material (adopsi En Croissant): "all" = bidak tertangkap + selisih
  // (perilaku semula), "diff" = hanya angka selisih, "none" = sembunyikan.
  const materialDisplay = config.materialDisplay?.[0] ?? "all";
  // Kelompokkan dan urutkan bidak berdasarkan urutan nilai catur
  const sortedGroupedPieces = useMemo(() => {
    const counts = pieces.reduce((acc, piece) => {
      const normalized = piece.toLowerCase();
      acc[normalized] = (acc[normalized] || 0) + 1;
      return acc;
    }, {});

    return Object.entries(counts).sort(
      ([a], [b]) => PIECES_ORDER.indexOf(a) - PIECES_ORDER.indexOf(b)
    );
  }, [pieces]);

  const displayAdvantage = white ? advantage : -advantage;
  const advantageText = formatAdvantage(displayAdvantage);

  if (materialDisplay === "none") return null;

  return (
    <div className="flex flex-row h-full items-end gap-1 group-data-[panel-sejajar=true]/papan:gap-1.5">
      {materialDisplay === "all" ? <div className="flex flex-row h-full w-fit -ml-[3px]">
        {sortedGroupedPieces.map(([piece, count]) => (
          <div key={piece} className="mb-[1px] flex flex-row items-end">
            {Array.from({ length: count }, (_, idx) => {
              const isFirst = idx === 0;
              const pieceChar = white ? piece.toUpperCase() : piece.toLowerCase();

              const marginX =
                piece === PAWN
                  ? "mx-[2px]"
                  : [ROOK, KNIGHT, BISHOP].includes(piece)
                  ? "mx-[1px]"
                  : "";

              const overlapClass = !isFirst ? "-ml-[7px] group-data-[panel-sejajar=true]/papan:-ml-[10px]" : "";

              // null membiarkan CSS responsif mengatur ukuran; inline 45px pada IMG menggeser aset ke bawah.
              return (
                <ChessPiece
                  key={`${piece}-${idx}`}
                  piece={pieceChar}
                  set={pieceSet}
                  size={null}
                  className={`w-[10px] h-[10px] group-data-[panel-sejajar=true]/papan:w-[17px] group-data-[panel-sejajar=true]/papan:h-[17px] ${marginX} ${overlapClass}`}
                />
              );
            })}
          </div>
        ))}
      </div> : null}

      {/* Ukuran angka disamakan proporsinya dengan bidak */}
      {advantageText && (
        <span className="text-foregroundGrey font-medium text-[9px] group-data-[panel-sejajar=true]/papan:text-[12px] leading-none mb-[1px] select-none">
          {advantageText}
        </span>
      )}
    </div>
  );
}