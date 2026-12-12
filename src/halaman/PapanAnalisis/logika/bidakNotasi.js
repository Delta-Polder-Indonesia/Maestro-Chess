import { Chess } from "chess.js";

/** Bidak yang bergerak, dibaca dari langkah legal pada salinan posisi. */
export function bidakDariNotasi(fen, san, langkahSebelum) {
  if (!fen || !san) return null;
  try {
    const posisi = new Chess(fen);
    if (langkahSebelum) posisi.move(langkahSebelum);
    const langkah = posisi.move(san);
    return langkah ? { piece: langkah.piece, color: langkah.color } : null;
  } catch {
    return null;
  }
}
