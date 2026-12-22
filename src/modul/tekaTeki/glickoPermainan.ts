/** Glicko-2 adapter for the saved puzzle/league rating format (Glickman, 2012). */
import { hitungHasilGlicko, hitungRdJeda, RATING_AWAL, SATU_HARI } from './glicko.js'

export interface Glicko {
  rating: number
  rd: number
  vol: number
  /** when it was last updated (ms); older ratings are less certain */
  at?: number
}

export const DEFAULT_GLICKO: Glicko = { ...RATING_AWAL }

/** RD after days without play; the legacy format treats epoch 0 as absent and keeps fractional RD. */
export function idleRd(g: Glicko, now = Date.now()): number {
  if (!g.at) return g.rd
  return hitungRdJeda(g.rd, g.vol, Math.max(0, (now - g.at) / SATU_HARI))
}

export function updateGlicko(player: Glicko, oppRating: number, oppRd: number, score: 0 | 0.5 | 1, now = Date.now()): Glicko {
  const hasil = hitungHasilGlicko(
    { ...player, rd: idleRd(player, now) },
    [{ rating: oppRating, rd: oppRd, skor: score }],
    { jepitHarapan: false, batasiVol: false, bulatkanRd: false },
  )
  return { ...hasil, at: now }
}
