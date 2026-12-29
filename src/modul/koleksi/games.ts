import { Chess } from 'chess.js'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, put, type GameRow, type GameSource } from './db'
import { uid } from '../papan/util'
import { latestOpening } from '../analisis/openings'
import { variantPgn } from '../permainan/pgn'
import { stamp } from './stamp'
import { bacaJurnalMigrasiVarian, daftarPartaiVarianNative, idTargetMigrasiVarian, simpanPartaiVarian } from './repository/partaiVarian.js'

interface SaveGameBase {
  source: GameSource
  white: string
  black: string
  whiteElo?: number
  blackElo?: number
  result: GameRow['result']
  userColor?: 'w' | 'b'
  botId?: string
  timeControl?: string
  termination?: string
  /** layar asal permainan; dipakai layar File untuk mengelompokkan riwayat main */
  konteks?: string
}

/** A variant game: chess.js can't hold it, so its moves come as the rules library gave them. */
export interface VariantRecord {
  /** catalog id */
  id: string
  /** the name Fairy-Stockfish knows it by, for the PGN's Variant header */
  name: string
  startFen: string
  /** UCI */
  moves: string[]
  /** Fairy-Stockfish's SAN, for the PGN */
  sans: string[]
}

export type SaveGameInput = SaveGameBase & ({ chess: Chess; variant?: undefined } | { variant: VariantRecord; chess?: undefined })

const pgnDate = (date: Date) => `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}`

export async function saveGame(input: SaveGameInput): Promise<GameRow> {
  const date = new Date()
  const headers: [string, string][] = [
    ['Event', input.source === 'bot' ? 'Open Chess vs bot' : 'Open Chess'],
    ['Site', 'Open Chess'],
    ['Date', pgnDate(date)],
    ['White', input.white],
    ['Black', input.black],
    ['Result', input.result],
  ]
  if (input.whiteElo) headers.push(['WhiteElo', String(input.whiteElo)])
  if (input.blackElo) headers.push(['BlackElo', String(input.blackElo)])
  if (input.timeControl) headers.push(['TimeControl', input.timeControl])
  if (input.termination) headers.push(['Termination', input.termination])
  let pgn: string
  let opening: string | undefined
  if (input.variant) {
    const v = input.variant
    headers.push(['Variant', v.name], ['SetUp', '1'], ['FEN', v.startFen])
    pgn = variantPgn(headers, v.sans, v.startFen, input.result)
  } else {
    const c = input.chess
    for (const [k, value] of headers) c.setHeader(k, value)
    // the openings book is standard chess: variant games have none
    opening = await openingName(c)
    pgn = c.pgn()
  }
  const row: Omit<GameRow, 'updatedAt'> = {
    id: uid(),
    source: input.source,
    pgn,
    white: input.white,
    black: input.black,
    whiteElo: input.whiteElo,
    blackElo: input.blackElo,
    result: input.result,
    userColor: input.userColor,
    botId: input.botId,
    timeControl: input.timeControl,
    date: Date.now(),
    ...(input.konteks ? { konteks: input.konteks } : {}),
    opening,
    ...(input.variant ? { variant: input.variant.id, moves: input.variant.moves, sans: input.variant.sans, startFen: input.variant.startFen, termination: input.termination } : {}),
  }
  if (input.variant) return simpanPartaiVarian({ ...row, variant: input.variant, updatedAt: stamp() }) as Promise<GameRow>
  return put<GameRow>('games', row)
}

/** Deepest named opening reached in the game. */
export async function openingName(c: Chess): Promise<string | undefined> {
  const o = await latestOpening(c.history({ verbose: true }).slice(0, 30).map((m) => m.after))
  return o && `${o.eco} ${o.name}`
}

async function gabungkanPartai(lama: GameRow[]): Promise<GameRow[]> {
  const [native, jurnal] = await Promise.all([
    daftarPartaiVarianNative().catch(() => []),
    bacaJurnalMigrasiVarian().catch(() => []),
  ])
  const checkpoint = Array.isArray(jurnal) ? jurnal : []
  const terhapus = new Set(checkpoint.filter((j: { deleted?: boolean; status?: string }) => j.deleted || j.status === 'terhapus').map((j: { id: string }) => j.id))
  const hasil = new Map<string, GameRow>()
  const alias = new Set<string>()
  const idLegacy = new Set(lama.map((row) => row.id))
  for (const row of (Array.isArray(native) ? native : []) as GameRow[]) {
    if (row.legacyId) alias.add(row.legacyId)
    else if (row.fingerprint) {
      const entri = checkpoint.find((j: { legacyId?: string; targetId?: string; fingerprint?: string }) => j.legacyId && j.targetId === row.id && j.fingerprint === row.fingerprint)
      if (entri?.legacyId) alias.add(entri.legacyId)
    }
    hasil.set(row.id, row)
  }
  for (const row of lama) {
    if (row.variant) {
      if (terhapus.has(row.id) || alias.has(row.id)) continue
      if (hasil.has(row.id)) {
        // ID native dan ID mentah Dexie dapat sama, tetapi identitasnya berbeda.
        // Jangan menimpa salah satunya; gunakan target migration sebagai ID tampilan.
        let id = idTargetMigrasiVarian(row.id)
        if (hasil.has(id) || idLegacy.has(id)) {
          let urutan = 0
          do { id = `variant:open-chess:__maestro-legacy__:${urutan++}:${encodeURIComponent(row.id)}` } while (hasil.has(id) || idLegacy.has(id))
        }
        hasil.set(id, { ...row, id, legacyId: row.id })
        continue
      }
    }
    if (!hasil.has(row.id)) hasil.set(row.id, row)
  }
  return [...hasil.values()]
}

export async function recentGames(limit = 20): Promise<GameRow[]> {
  // filter before limit so tombstones don't eat into the page
  const lama = await db.games.orderBy('date').reverse().filter((r) => !r.deleted).toArray()
  const semua = await gabungkanPartai(lama)
  return semua.filter((r) => !r.deleted).sort((a, b) => b.date - a.date).slice(0, Math.max(0, limit))
}

/** The newest games, live; undefined while loading. */
export function useRecentGames(limit = 20): GameRow[] | undefined {
  return useLiveQuery(() => recentGames(limit), [limit])
}

/** Games the user played and reviewed: what the training profile and the mistake puzzles read. */
export function reviewedUserGames(): Promise<GameRow[]> {
  return db.games.filter((g) => !g.deleted && !!g.review && !!g.userColor && !g.variant).toArray()
}

/** Games against one bot, deleted ones included: callers skip tombstones themselves. */
export async function gamesVsBot(botId: string): Promise<GameRow[]> {
  const lama = await db.games.where('[source+botId]').equals(['bot', botId]).toArray()
  return (await gabungkanPartai(lama)).filter((g) => g.source === 'bot' && g.botId === botId)
}

/** What the daily goals read of a game. */
export type GameDay = Pick<GameRow, 'id' | 'date' | 'result' | 'deleted' | 'source'>

/**
 * Every game against a bot as the daily goals see it, deleted ones included. Rows are streamed and cut down
 * to those fields, so the PGNs and reviews of a long history are never all in memory at once.
 */
export async function botGameDays(): Promise<GameDay[]> {
  const out: GameDay[] = []
  const lama = await db.games.where('source').equals('bot').toArray()
  for (const g of await gabungkanPartai(lama)) {
    if (g.source === 'bot') out.push({ id: g.id, date: g.date, result: g.result, deleted: g.deleted, source: g.source })
  }
  return out
}

/** Games saved since `date` (ms), deleted ones included. */
export async function gamesSince(date: number): Promise<GameRow[]> {
  const lama = await db.games.where('date').aboveOrEqual(date).toArray()
  return (await gabungkanPartai(lama)).filter((g) => g.date >= date)
}
