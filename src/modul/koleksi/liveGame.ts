/**
 * The game in progress, saved after every move so leaving the screen, the Android
 * back button or a reload never loses it. One slot per mode and workspace scope; finished games move to the DB.
 */
import type { ChallengePly } from '../permainan/challenges'
import { readJson, removeKey, writeJson, type Store } from '../../lib/penyimpananLokal'

export interface LiveGame {
  kind: 'bot' | 'local' | 'variant'
  /** bot games, and variant games against a bot */
  botId?: string
  /** Play Bots engines with selectable strength, such as Maia */
  botElo?: number
  userColor?: 'w' | 'b'
  /** local games, and variant games between two players */
  autoFlip?: boolean
  tc: string
  /** the start position, when it isn't the usual one */
  fen?: string
  /** SAN moves; in a variant game only shown (Fairy-Stockfish's notation), `moves` is what is replayed */
  sans: string[]
  /** variant games: the catalog id */
  variantId?: string
  /** variant games: the moves in UCI, as the rules library replays them */
  moves?: string[]
  /** variant games: two players at one screen */
  twoPlayers?: boolean
  clock?: { w: number; b: number }
  /** challenge bots: their state after each ply (see challenges.ts) */
  challenge?: ChallengePly[]
  savedAt: number
}

const key = (kind: LiveGame['kind'], scope?: string) => `oc-live-${kind}${scope ? `-${scope}` : ''}`
const memory = new Map<string, string>()
let warned = false
const fallback: Store = { getItem: (k) => memory.get(k) ?? null, setItem: (k, v) => { memory.set(k, v) }, removeItem: (k) => { memory.delete(k) } }

/** A browser tab has its own sessionStorage even when its session state was copied from another tab. */
function store(scope?: string): Store | undefined {
  if (!scope) return undefined
  try {
    return typeof sessionStorage === 'undefined' ? fallback : sessionStorage
  } catch (error) {
    if (!warned) { warned = true; console.warn('Sesi partai Varian tidak tersedia:', error) }
    return fallback
  }
}

const strings = (x: unknown): x is string[] => Array.isArray(x) && x.every((s) => typeof s === 'string')

/** Whether a stored game can be replayed: variant games by their UCI moves, the others by SAN. */
function valid(g: LiveGame, kind: LiveGame['kind']): boolean {
  if (g.kind !== kind || !strings(g.sans)) return false
  if (kind !== 'variant') return g.sans.length > 0
  return typeof g.variantId === 'string' && strings(g.moves) && g.moves.length > 0
}

export function loadLiveGame(kind: LiveGame['kind'], scope?: string): LiveGame | null {
  const g = readJson(key(kind, scope), scope ? store(scope) : undefined)
  return g && typeof g === 'object' && valid(g as LiveGame, kind) ? (g as LiveGame) : null
}

/** Saves the game; an empty one is ignored so opening a new board never wipes a saved game. */
export function saveLiveGame(g: Omit<LiveGame, 'savedAt'>, scope?: string) {
  if (!(g.kind === 'variant' ? g.moves?.length : g.sans.length)) return
  // storage full or blocked: the game just isn't resumable
  writeJson(key(g.kind, scope), { ...g, savedAt: Date.now() }, scope ? store(scope) : undefined)
}

export function clearLiveGame(kind: LiveGame['kind'], scope?: string) {
  removeKey(key(kind, scope), scope ? store(scope) : undefined)
}
