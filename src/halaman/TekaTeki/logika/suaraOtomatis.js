import { Chess } from "chess.js";
import { mainkanSuara, suaraLangkah, SUARA } from "../../../lib/suara.js";

/** Bunyi satu langkah otomatis dari posisi sebelum langkah, tanpa mengubah sesi. */
export function bunyikanLangkahOtomatis(fen, langkah, lawan = true) {
  try {
    const game = new Chess(fen);
    const gerak = game.move(langkah);
    if (gerak) mainkanSuara(suaraLangkah(gerak, game, { lawan }));
  } catch { /* langkah atau audio gagal tidak boleh menghentikan sesi */ }
}

/** Langkah salah hanya berbunyi ilegal; langkah benar mengikuti aturan papan. */
export function bunyikanLangkahPemain(fen, langkah, benar) {
  try {
    if (!benar) { mainkanSuara(SUARA.ilegal); return; }
    bunyikanLangkahOtomatis(fen, langkah, false);
  } catch { /* bunyi tidak boleh menggagalkan penilaian */ }
}
