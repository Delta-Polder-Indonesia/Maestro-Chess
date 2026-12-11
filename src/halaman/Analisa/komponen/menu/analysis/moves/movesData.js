export const RATING_TEXT_COLORS = {
  forced: "",
  brilliant: "text-highlightBrilliant",
  great: "text-highlightGreat",
  best: "text-highlightBest",
  critical: "text-highlightBest",
  excellent: "text-highlightExcellent",
  good: "text-highlightGood",
  book: "text-highlightBook",
  inaccuracy: "text-highlightInaccuracy",
  mistake: "text-highlightMistake",
  miss: "text-highlightMiss",
  blunder: "text-highlightBlunder"
};

export function getLastBookMove(moves) {
  for (let i = moves.length - 1; i >= 0; i--) {
    if (moves[i].moveRating === "book") return i;
  }
  return -1;
}

/** Opening terakhir pada jalur hingga posisi terpilih, bukan kelanjutan masa depan. */
export function namaPembukaanPadaPosisi(moves = [], moveNumber = 0, customLine) {
  function cari(daftar, akhir) {
    for (let i = Math.min(akhir, daftar.length - 1); i >= 0; i--) {
      const entri = daftar[i];
      if (entri?.moveRating === "book" && typeof entri.comment === "string" && entri.comment.trim()) return entri.comment.trim();
    }
    return "";
  }
  if (customLine?.moveNumber >= 0) {
    const nama = cari(customLine.moves ?? [], customLine.moveNumber);
    if (nama) return nama;
  }
  return cari(moves, moveNumber);
}
