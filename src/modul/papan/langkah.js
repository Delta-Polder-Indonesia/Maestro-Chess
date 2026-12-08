import { Chess } from "chess.js";

/** Klasifikasi intent dari daftar langkah chess.js, tanpa mengubah posisi. */
export function periksaIntentLangkah(game, { from, to, promotion } = {}) {
  if (!game || !from || !to) return { jenis: "ilegal", langkah: [] };
  let langkah;
  try { langkah = game.moves({ square: from, verbose: true }).filter((m) => m.to === to); }
  catch { return { jenis: "ilegal", langkah: [] }; }
  if (!langkah.length) return { jenis: "ilegal", langkah };
  const promosi = langkah.some((m) => m.promotion);
  if (promosi && !promotion) return { jenis: "promosi", langkah };
  if (promotion && promosi && !langkah.some((m) => m.promotion === promotion)) return { jenis: "ilegal", langkah };
  return { jenis: "legal", langkah };
}

/** Terapkan intent pada snapshot baru. Kesalahan chess.js diteruskan ke adapter. */
export function buatTransisiLangkah(fen, intent) {
  const game = new Chess(fen);
  const hasil = game.move(intent);
  return { game, hasil, fen: game.fen() };
}
