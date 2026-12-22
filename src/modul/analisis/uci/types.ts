/** Shared UCI contract, independent of the worker implementation. */
export interface Score {
  /** centipawns from White's point of view */
  cp?: number
  /** mate in N from White's point of view (negative: Black mates) */
  mate?: number
}

export interface PvLine {
  multipv: number
  depth: number
  score: Score
  pv: string[]
}

export interface SearchResult {
  bestmove: string | null
  lines: PvLine[]
  depth: number
  /** Set when another search or stop() ended it; a time limit is not a stop. */
  stopped?: true
}

export interface SearchOptions {
  depth?: number
  movetime?: number
  multipv?: number
  /** UCI_Elo limiting (1320-3190) */
  elo?: number
  /** Skill Level 0-20 */
  skill?: number
  /** UCI moves from startFen, so the engine sees repetitions. */
  history?: { startFen: string; moves: string[] }
  onInfo?: (lines: PvLine[], depth: number) => void
}
