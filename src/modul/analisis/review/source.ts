import { sharedEngine, type Score } from '../uci/engine'
import { gameRetryScore } from './retry'
import { chessAnalyst, parseGame, type Analyst, type ParsedGame } from './analyze'
import { CHESS_REVIEW, type ReviewRules } from './rules'

/**
 * A game as the review screen takes it, whatever it was played with: its moves, the rules to play
 * on from any of its positions, and the engine that analyses it. Standard games come from
 * `chessSource`, variant games from their own adapter.
 */
export interface ReviewSource<VariantContext = unknown> {
  parsed: ParsedGame
  rules: ReviewRules
  /** Feature-specific context for a variant board; standard games leave it out. */
  variant?: VariantContext
  /** the engine over this game, ready to evaluate its positions */
  analyst(depth: number): Promise<Analyst>
  /**
   * The score, from White's side, after `uci` is played instead of the game's move number `ply`
   * (`fenAfter` is where it leads). Rejects when the engine fails or is taken by a newer search.
   */
  retryScore(ply: number, uci: string, fenAfter: string): Promise<Score>
  /** stops whatever the engine is searching for this game */
  stop(): void
  /** the screen is gone: frees an engine that is this game's own */
  dispose(): void
}

/** A standard game from its PGN, on the Stockfish the whole app shares. */
export function chessSource(pgn: string): ReviewSource {
  const parsed = parseGame(pgn)
  return {
    parsed,
    rules: CHESS_REVIEW,
    analyst: (depth) => chessAnalyst(parsed, depth),
    retryScore: (ply, uci, fenAfter) => gameRetryScore(parsed, ply, uci, fenAfter),
    stop: () => sharedEngine().stop(),
    dispose: () => {},
  }
}
