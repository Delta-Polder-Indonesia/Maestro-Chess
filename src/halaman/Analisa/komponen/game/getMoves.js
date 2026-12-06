import { Chess, WHITE } from "chess.js";

export { getMoves } from "./util/getMoves.js";

export { getCapturedPieces } from "./util/getCapturedPieces.js";

export { getArrows } from "./util/getArrows.js";

export function getCustomResult(move2) {
  if (!move2?.fen) return "";
  let chess;
  try {
    chess = new Chess(move2.fen);
  } catch (error) {
    console.error("Gagal membaca posisi untuk hasil papan:", error);
    return "";
  }
  const color = move2.color;
  if (chess.isCheckmate()) return color === WHITE ? "0-1" : "1-0";
  if (chess.isDraw()) return "1/2-1/2";
  return "";
}

export { formatPlayerLabel } from "./util/formatPlayerLabel.js";
