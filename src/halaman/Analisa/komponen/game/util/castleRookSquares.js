export function getCastleRookFromSquare(castle, whiteMoving) {
  if (!castle) return;
  return { col: castle === "k" ? 7 : 0, row: whiteMoving ? 7 : 0 };
}
export function getCastleRookToSquare(castle, whiteMoving) {
  if (!castle) return;
  return { col: castle === "k" ? 5 : 3, row: whiteMoving ? 7 : 0 };
}
