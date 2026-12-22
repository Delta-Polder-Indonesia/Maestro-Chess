import type { Move } from 'chess.js'
import type { CloneRow } from '../koleksi/db'
import type { Score } from '../analisis/uci/types'

export type PlayStyle = 'balanced' | 'aggressive' | 'solid' | 'simplifier' | 'tricky'
export type ChallengeKind = 'drain' | 'climb' | 'punishBest' | 'punishWorst' | 'punishCheck' | 'drawfish' | 'checkfish' | 'glutton' | 'clumsy' | 'top3' | 'halving' | 'captureSwing' | 'mirror' | 'noQueen' | 'symmetry' | 'panic' | 'grudge'

export type BotGroup = 'beginner' | 'intermediate' | 'advanced' | 'master' | 'engine' | 'challenge' | 'clone' | 'league'
export type ChatStyle = 'kid' | 'bold' | 'friendly' | 'calm' | 'studious' | 'serious' | 'cool' | 'old' | 'gm' | 'machine'
export type ChatEvent = 'greet' | 'capture' | 'lostPiece' | 'check' | 'blunder' | 'win' | 'lose' | 'draw'

type Lines = { es: string[]; en: string[] }

export interface Bot {
  id: string
  name: string
  elo: number
  group: BotGroup
  hue: number
  bio: { es: string; en: string }
  /** voice for the in-game chat */
  style: ChatStyle
  /** how it likes to play (balanced when unset) */
  playStyle?: PlayStyle
  /** lines of their own; the rest come from the style */
  says?: Partial<Record<ChatEvent, Lines>>
  /** preferred first moves (SAN) as White, and replies to 1.e4 / 1.d4 as Black */
  book?: { white?: string[]; vsE4?: string[]; vsD4?: string[] }
  challenge?: ChallengeKind
  title?: { es: string; en: string }
  /** whose portrait to wear, when not its own */
  avatar?: string
  clone?: CloneRow
  league?: { seed: number; elo: number }
  /** how long it pauses over a move, against the usual (1) */
  tempo?: number
}

export interface BotClock { left: number; inc: number; base?: number }
export interface GameHistory { startFen: string; moves: Pick<Move, 'san' | 'from' | 'to' | 'promotion'>[] }
export interface RankedMove { uci: string; score: Score; value: number; win: number }

/** A rival as stored and linked: who (seed) and at what strength they were met. */
export interface Rival {
  seed: number
  elo: number
}

export const rivalId = (r: Rival) => `league-${r.seed}-${r.elo}`

export function parseRivalId(id: string): Rival | null {
  const m = /^league-(\d+)-(\d+)$/.exec(id)
  return m ? { seed: Number(m[1]), elo: Number(m[2]) } : null
}
