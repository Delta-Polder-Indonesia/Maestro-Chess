export function getMoves(game, moveNumber, customLine, returnedToNormalGame) {
  const previousMove = (() => {
    if (customLine.moveNumber === 0) {
      return game[moveNumber];
    }
    if (customLine.moveNumber > 0) {
      return customLine.moves[customLine.moveNumber - 1];
    }
    return game[moveNumber - 1];
  })();
  const move2 = (() => {
    if (customLine.moveNumber >= 0) {
      return customLine.moves[customLine.moveNumber];
    }
    return game[moveNumber];
  })();
  const nextMove = (() => {
    if (customLine.moveNumber >= 0) {
      return customLine.moves[customLine.moveNumber + 1];
    }
    // The first manual move is still the next position after rewinding a FEN
    // line. Keep its full FEN/capture/castle data for backward animation.
    if (game.length === 1 && customLine.moves.length > 0) {
      return customLine.moves[0];
    }
    if (returnedToNormalGame) {
      return { ...game[moveNumber], movement: returnedToNormalGame };
    }
    return game[moveNumber + 1];
  })();
  return { previousMove, move: move2, nextMove };
}
