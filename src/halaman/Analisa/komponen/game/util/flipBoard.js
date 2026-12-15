export function flipBoard(board) {
  for (const row of board) {
    row.reverse();
  }
  board.reverse();
}
