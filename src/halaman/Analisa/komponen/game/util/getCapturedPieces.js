import { WHITE } from "chess.js";

/** Bidak tertangkap pada posisi partai dan jalur kustom yang sedang terlihat. */
export function getCapturedPieces(game, moveNumber, customLine) {
  const captured = { white: [], black: [] };
  for (let i = 0; i <= moveNumber && i < game.length; i++) {
    const move = game[i];
    if (move.capture) captured[move.color === WHITE ? "black" : "white"].push(move.capture);
  }
  for (let i = 0; i <= customLine.moveNumber; i++) {
    const move = customLine.moves[i];
    if (move.capture) captured[move.color === WHITE ? "black" : "white"].push(move.capture);
  }
  return captured;
}
