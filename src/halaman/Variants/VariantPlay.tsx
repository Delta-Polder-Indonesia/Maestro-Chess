import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Flag, Handshake } from '@phosphor-icons/react'
import Refresh from '../../components/svg/ikon/refresh.jsx'
import { IkonPengaturan, IkonSilangKecil } from '../../components/svg/ikon/IkonKontrolPanel.jsx'
import IkonBantuan from '../../components/svg/ikon/IkonBantuan.jsx'
import { ActionButton, ActionRow, AssistToggles, BoardLayout, BotAvatar, BotCard, BotFailedAlert, BotTitle, EndActions, EvalBar, EvalStrip, GameAnnouncer, GameHeading, GameMoves, GameNav, GameOverDialog, GameSidePanel, HintButton, PlayerBar, ResignSidesSheet, SideAvatar, endAnnouncement, sideBar, useBoardKeys, useBotChat, useBotTurn, useFreshMoves, useGameEnd, useLiveGameAutosave } from '../../components/chess/permainan.js'
import { useGameSound } from '../../lib/suaraPermainan'
import { PLAYER, botAcceptsDraw, botMood, botName, takebackPlies, timeControl, useClock, userOutcome, type GameEnd, type Mood, type Side } from '../../modul/permainan/index.js'
import { isUciMove, moveNumbering, parseUci } from '../../modul/papan/permainan.js'
import { clearLiveGame, loadLiveGame, saveGame } from '../../modul/koleksi/permainan.js'
import { BoardScreenSkeleton, ConfirmSheet, NotFound, Sheet, toast } from '../../components/ui/permainan.js'
import { useGameAssist, useGameLanguage } from '../../modul/sesi/permainan'
import { useBoardPrefs } from '../../components/chess/useBoardPrefs'
import { orientasiEfektif } from '../../modul/papan/geometri.js'
import { gradeBadge, winPercent } from '../../modul/analisis/permainan.js'
import { strengthFor, variantById, type Variant } from './catalog'
import { FairyEngine } from './fairyEngine'
import { VARIANT_NO_ASSIST } from './assist'
import { castlingRook, parsePosition, type Position, type VariantMove } from './fen'
import { variantMaterial } from './material'
import { rivalById } from './rival'
import { loadRules, type Rules } from './rules'
import { useVariantAssist } from './useVariantAssist'
import { useVariantGame } from './useVariantGame'
import { VariantBoard, pieceNameKey, type BoardShape } from './VariantBoard'
import { variantHref, type VariantNavigation } from './links'

/** The variant from the URL, once the rules library has loaded. */
export default function VariantPlay({ scope, aktif = true, id, params = new URLSearchParams(), onNavigasi, onPengaturan }: { scope?: string; aktif?: boolean; id?: string; params?: URLSearchParams; onNavigasi?: VariantNavigation; onPengaturan?: () => void }) {
  const { t } = useTranslation()
  const savedGame = params.get('game')
  const variant = variantById(id)
  const [rules, setRules] = useState<Rules | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let live = true
    setFailed(false)
    loadRules().then(
      (r) => live && setRules(r),
      () => live && setFailed(true),
    )
    return () => {
      live = false
    }
  }, [attempt])

  // a saved game used to be stepped through here; it is reviewed like any other game now, and old links still land on it
  useEffect(() => {
    if (savedGame) onNavigasi?.(`/review/${encodeURIComponent(savedGame)}`, { replace: true })
  }, [savedGame, onNavigasi])
  if (savedGame) return null
  if (!variant) return <NotFound aktif={aktif} href={variantHref('/')} onHome={() => onNavigasi?.('/')} />
  if (failed)
    return (
      <div className="flex flex-col items-start gap-3 p-6">
        <p className="text-fg-2">{t('variants.loadFailed')}</p>
        <button className="btn" onClick={() => setAttempt((n) => n + 1)}>
          {t('common.retry')}
        </button>
      </div>
    )
  if (!rules) return <BoardScreenSkeleton />
  return <Game key={variant.id} variant={variant} rules={rules} scope={scope} aktif={aktif} params={params} onNavigasi={onNavigasi} onPengaturan={onPengaturan} />
}

const NO_MOVES: VariantMove[] = []
const NO_SQUARES: string[] = []
const NO_SHAPES: BoardShape[] = []
const navigasiKosong: VariantNavigation = () => {}
const other = (s: Side): Side => (s === 'w' ? 'b' : 'w')

/** The pieces each side has taken and who is ahead, at the viewed position. */
function useMaterial(variant: Variant, position: Position | null) {
  return useMemo(() => variantMaterial(variant, position), [variant, position])
}

/** SAN without the check, mate and annotation marks, castling written with letters. */
const bareSan = (s: string) => {
  const t = s.trim().replace(/[+#!?]+$/, '')
  return /^0-0(-0)?$/.test(t) ? t.replace(/0/g, 'O') : t
}

/** The legal move a typed text names: SAN as the game records it ("b3", "Nf3", "O-O"), or UCI ("b2b3"). */
function typedMove(text: string, legal: VariantMove[], g: { san(uci: string): string } | null): VariantMove | null {
  const raw = text.trim()
  if (!raw) return null
  const byUci = legal.find((x) => x.uci === raw.toLowerCase())
  if (byUci || !g) return byUci ?? null
  const typed = bareSan(raw)
  const sans = legal.map((x) => ({ move: x, san: bareSan(g.san(x.uci)) }))
  const exact = sans.find((x) => x.san === typed)
  if (exact) return exact.move
  // "nf3" for "Nf3": only when the letters name a single move ("b" is a file as well as a bishop)
  const loose = sans.filter((x) => x.san.toLowerCase() === typed.toLowerCase())
  return loose.length === 1 ? loose[0].move : null
}

/** The variant's name at the top of the panel; first on phones, right under the board. */
function VariantHeading({ variant, aside }: { variant: Variant; aside?: ReactNode }) {
  const { t } = useTranslation()
  return <GameHeading title={t(`variants.v.${variant.id}.name`)} aside={aside} />
}

function TombolPengaturan({ onClick }: { onClick?: () => void }) {
  const { t } = useTranslation()
  return <button type="button" className="btn btn-ghost btn-icon -mr-1 shrink-0" onClick={onClick} aria-label={t('common.settings')} title={t('common.settings')} data-uji="varian-pengaturan"><IkonPengaturan className="h-5 w-5" ariaLabel={undefined} /></button>
}

function Game({ variant, rules, scope, aktif, params, onNavigasi, onPengaturan }: { variant: Variant; rules: Rules; scope?: string; aktif: boolean; params: URLSearchParams; onNavigasi?: VariantNavigation; onPengaturan?: () => void }) {
  const { t } = useTranslation()
  const nav = onNavigasi ?? navigasiKosong
  const setParams = useCallback((ubah: (p: URLSearchParams) => URLSearchParams, opsi?: { replace?: boolean }) => {
    const berikut = ubah(new URLSearchParams(params));
    const search = berikut.toString();
    nav(`/variants/${variant.id}/play${search ? `?${search}` : ''}`, opsi)
  }, [nav, params, variant.id])
  const twoPlayers = params.get('vs') === 'human'
  const autoFlip = twoPlayers && params.get('flip') === '1'
  const lang = useGameLanguage()
  const [assist] = useGameAssist()
  const boardPrefs = useBoardPrefs()
  const play = useGameSound()
  const [assistOpen, setAssistOpen] = useState(false)
  const bantuanRef = useRef<HTMLButtonElement>(null)
  useEffect(() => { if (twoPlayers) setAssistOpen(false) }, [twoPlayers])
  const bot = rivalById(params.get('bot'))
  const tc = timeControl(params.get('tc'))
  const rivalName = botName(bot, lang)

  // the saved game in progress, when coming from "Continue" or reloading: same variant, same seats
  const [resumed] = useState(() => {
    const g = params.get('resume') ? loadLiveGame('variant', scope) : null
    return g && g.variantId === variant.id && !!g.twoPlayers === twoPlayers && (twoPlayers || g.botId === bot.id) ? g : null
  })
  const pickColor = (): Side => {
    // two players at one screen have no colour to draw: the board starts from White's side
    if (twoPlayers) return 'w'
    const c = params.get('color')
    return c === 'w' || c === 'b' ? c : Math.random() < 0.5 ? 'w' : 'b'
  }
  const [userColor, setUserColor] = useState<Side>(() => resumed?.userColor ?? pickColor())
  const botSide = other(userColor)
  const [flipped, setFlipped] = useState(false)
  const game = useVariantGame(rules, variant, resumed?.moves)
  const [confirm, setConfirm] = useState<'resign' | 'draw' | null>(null)
  const [offering, setOffering] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)
  const [hint, setHint] = useState<{ from: string; to: string } | null>(null)
  const botChat = useBotChat(bot, lang)
  const { chat, say } = botChat
  const sayRef = useRef(say)
  sayRef.current = say
  const engine = useRef<FairyEngine | null>(null)
  const fairy = () => (engine.current ??= new FairyEngine())
  const gameGeneration = useRef(0)
  const hintRequest = useRef(0)
  const drawRequest = useRef(0)
  const batalkanPencarian = useCallback(() => {
    hintRequest.current++
    drawRequest.current++
    setOffering(false)
  }, [])
  // aborted games aren't saved, not even as a game in progress
  const aborted = useRef(false)
  const tcText = tc.base ? `${tc.base}+${tc.inc}` : '-'

  const { end, endRef, finish, savedId, dialog, setDialog, reset: resetEnd } = useGameEnd<GameEnd>({
    // two players at one screen: nobody to cheer for
    sound: (e) => {
      if (twoPlayers) return 'end'
      const outcome = userOutcome(e.result, userColor)
      return outcome === 'loss' ? 'lose' : outcome
    },
    onEnd: (e) => {
      gameGeneration.current++
      batalkanPencarian()
      setHint(null)
      clock.stop()
      engine.current?.cancel()
      // a question left open (resign?) is about a game that no longer goes on
      setConfirm(null)
      if (twoPlayers) return
      const outcome = userOutcome(e.result, userColor)
      say(outcome === 'draw' ? 'draw' : outcome === 'win' ? 'lose' : 'win')
    },
    save: (e) => {
      const g = game.current()
      if (!g) return Promise.reject(new Error('no game'))
      const variantRecord = { id: variant.id, name: variant.engine, startFen: g.startFen, moves: [...g.moves], sans: [...g.sans] }
      const common = { variant: variantRecord, result: e.result, timeControl: tcText, termination: e.reason }
      if (twoPlayers) return saveGame({ ...common, source: 'local', white: PLAYER.white, black: PLAYER.black })
      return saveGame({
        ...common,
        source: 'bot',
        white: userColor === 'w' ? PLAYER.you : rivalName,
        black: userColor === 'b' ? PLAYER.you : rivalName,
        whiteElo: userColor === 'w' ? undefined : bot.elo,
        blackElo: userColor === 'b' ? undefined : bot.elo,
        userColor,
        botId: bot.id,
      })
    },
    // until it's in the DB the game stays resumable
    liveKind: 'variant',
    liveScope: scope,
    onSaved: (id) => setSaveFailed(!id),
    dialogDelay: twoPlayers ? 400 : 450,
  })

  // without a draw by insufficient material in every variant's rules, running out of time loses
  const clock = useClock(tc.base, tc.inc, (side) => void finish({ result: side === 'w' ? '0-1' : '1-0', reason: 'timeout' }))

  // a resumed game gets its clock back once its moves are on the board
  const restored = useRef(false)
  useEffect(() => {
    if (!game.ready || restored.current) return
    restored.current = true
    if (resumed?.clock) clock.restore(resumed.clock, game.turn)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.ready])

  const started = useRef(false)
  useEffect(() => {
    if (!aktif || started.current) return
    started.current = true
    play('start')
  }, [aktif, play])
  useEffect(() => {
    const greet = twoPlayers || end ? undefined : setTimeout(() => sayRef.current('greet'), 500)
    return () => clearTimeout(greet)
    // The latest language/bot translator is read by sayRef; this timer belongs
    // to the game, so ending or resetting it cannot leave a stale greeting.
  }, [twoPlayers, end])
  useEffect(() => () => engine.current?.destroy(), [])

  // the bot reacts to captures and checks, without talking on every move
  const moveCount = game.moves.length
  // a takeback, a resumed game or a rematch brings old moves back: those are not moves to comment on
  const fresh = useFreshMoves(moveCount, resumed?.moves?.length ?? 0, (i, count) => {
    if (twoPlayers || endRef.current) return
    const uci = game.moves[i]
    const taken = isUciMove(uci) ? parsePosition(game.fens[i]).pieces.get(parseUci(uci).to) : undefined
    botChat.react({ san: game.sans[i], byBot: game.colorAt(i) === botSide, captured: taken?.letter }, count)
  })

  // before both sides have moved, the game can be dropped without a result
  const canAbort = moveCount < 2

  // autosave after every move, and when the page is hidden or left (clock times)
  const autosave = useLiveGameAutosave('variant', {
    scope,
    position: game.liveFen,
    skip: () => !!endRef.current || aborted.current,
    snapshot: () => {
      const g = game.current()
      if (!g?.moves.length) return null
      return {
        kind: 'variant',
        variantId: variant.id,
        twoPlayers: twoPlayers || undefined,
        botId: twoPlayers ? undefined : bot.id,
        userColor: twoPlayers ? undefined : userColor,
        autoFlip: autoFlip || undefined,
        tc: tc.id,
        sans: [...g.sans],
        moves: [...g.moves],
        clock: clock.enabled ? { w: clock.left('w'), b: clock.left('b') } : undefined,
      }
    },
    onLeave: () => {
      if (!endRef.current && !aborted.current && game.current()?.moves.length) toast(t('variants.saved'))
    },
  })
  // once there is a saved game, mark the URL so a reload picks it up instead of starting over it
  const hasMoves = moveCount > 0
  useEffect(() => {
    if (!hasMoves || endRef.current || (params.get('resume') && (twoPlayers || params.get('color') === userColor))) return
    setParams(
      (p) => {
        p.set('resume', '1')
        if (!twoPlayers) p.set('color', userColor)
        return p
      },
      { replace: true },
    )
  }, [hasMoves, userColor, params, setParams, endRef, twoPlayers])

  // the variant's rules say when it is over
  useEffect(() => {
    if (game.over) void finish(game.over)
  }, [game.over, finish])

  // the bot to move
  const botTurn = useBotTurn({
    position: `${gameGeneration.current}:${game.liveFen}`,
    side: botSide,
    toMove: () => !twoPlayers && game.ready && !endRef.current && !game.over && game.turn === botSide,
    isOver: () => !!endRef.current,
    tempo: bot.tempo,
    clockLeft: () => (clock.enabled ? clock.left(botSide) : undefined),
    think: async () => {
      const g = game.current()
      if (!g) return null
      const strength = strengthFor(bot.elo)
      // the weakest bots are below what the engine's limiter reaches: now and then they play any move
      if (strength.random && Math.random() < strength.random) {
        const legal = g.legalMoves()
        if (legal.length) return legal[Math.floor(Math.random() * legal.length)].uci
      }
      // on a clock the engine never spends more than a fortieth of what is left
      const left = clock.enabled ? clock.left(botSide) : undefined
      const movetime = left !== undefined ? Math.max(100, Math.min(strength.movetime, left / 40)) : strength.movetime
      return fairy().bestMove(variant, g.startFen, [...g.moves], { ...strength, movetime })
    },
    onMove: (uci) => {
      if (game.push(uci)) clock.press(botSide)
    },
  })
  const { thinking } = botTurn

  const flip = () => setFlipped((f) => !f)
  useBoardKeys({ ply: game.ply, total: moveCount, goto: game.goto, flip, active: aktif })

  const userTurn = !end && game.atLive && (twoPlayers || game.turn === userColor)
  const userMoves = userTurn ? game.legal : NO_MOVES

  // the helps, against the bot only: two players at one screen have nobody to be helped against
  const help = useVariantAssist({
    assist,
    on: !twoPlayers,
    variant,
    rules,
    startFen: game.startFen,
    moves: game.moves,
    fens: game.fens,
    sans: game.sans,
    ply: game.ply,
    over: game.over,
    rate: userColor,
    paused: thinking,
  })
  // the clock re-renders this screen every 100ms: the board's props stay the same objects between moves
  const suggested = assist.suggest && userTurn && !twoPlayers ? help.lines[0]?.pv[0] : undefined
  const suggestion = useMemo(() => (suggested && isUciMove(suggested) ? parseUci(suggested) : null), [suggested])
  // the arrows of the standard board: the asked-for hint in pale green, the always-on suggestion in green (the hint wins)
  const arrows = useMemo<BoardShape[]>(() => {
    if (!game.atLive) return NO_SHAPES
    if (hint) return [{ orig: hint.from, dest: hint.to, brush: 'paleGreen' }]
    return suggestion ? [{ orig: suggestion.from, dest: suggestion.to, brush: 'green' }] : NO_SHAPES
  }, [game.atLive, hint, suggestion])
  const shownGrade = gradeBadge(
    game.ply,
    (p) => {
      const uci = game.moves[p - 1]
      const q = assist.feedback ? help.quality(p) : undefined
      return uci && q && isUciMove(uci) ? { square: parseUci(uci).to, quality: q } : null
    },
    (p) => {
      const uci = game.moves[p - 1]
      return isUciMove(uci) && game.position?.pieces.get(parseUci(uci).to)?.color === game.colorAt(p - 1)
    },
  )
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const badge = useMemo(() => shownGrade, [shownGrade?.square, shownGrade?.quality])
  // a castling move slides its rook too, as on the standard board
  const { lastMove, fens, ply, position: shown, slide } = game
  const rookMove = useMemo(() => (slide && lastMove && shown && ply > 0 ? castlingRook(parsePosition(fens[ply - 1]), shown, lastMove) : null), [slide, lastMove, fens, ply, shown])
  const qualityList = game.moves.map((_, i) => help.quality(i + 1))
  const qualityKey = qualityList.join()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const qualities = useMemo(() => qualityList, [game.moves, qualityKey])
  // the bot notices a blunder, as in standard chess
  const lastFeedback = help.quality(moveCount)
  useEffect(() => {
    if (lastFeedback === 'blunder' && !endRef.current && fresh.isFresh(moveCount)) botChat.remark('blunder', 0.7, moveCount)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastFeedback])
  const onUserMove = (m: VariantMove) => {
    if (endRef.current || !game.atLive || game.over) return
    const mover = game.turn
    if (!game.push(m.uci)) return
    batalkanPencarian()
    engine.current?.cancel()
    setHint(null)
    clock.press(mover)
  }

  const showHint = async () => {
    if (twoPlayers || game.turn !== userColor || !game.atLive || endRef.current) return
    const g = game.current()
    if (!g) return
    const fen = g.fen
    const generasi = gameGeneration.current
    const request = ++hintRequest.current
    drawRequest.current++
    setOffering(false)
    // full strength: the hint is the engine's own best move
    const r = await fairy()
      .search(variant, g.startFen, [...g.moves], { movetime: 1000, random: 0 })
      .catch(() => null)
    const now = game.current()
    // Read the live game, not this render's state: neither a move nor a new
    // game may inherit this hint, even when both have the same FEN.
    if (request !== hintRequest.current || generasi !== gameGeneration.current || !r?.move || !isUciMove(r.move) || endRef.current || now?.fen !== fen || now?.turn !== userColor) return
    const { from, to } = parseUci(r.move)
    setHint({ from, to })
  }

  // back to the user's own last move: both plies when the bot has already answered
  const undoPlies = takebackPlies(game.turn, twoPlayers ? null : userColor)
  const takeback = () => {
    if (endRef.current || moveCount < undoPlies) return
    batalkanPencarian()
    // the bot's search is stopped here; its turn is cancelled by the position change
    engine.current?.cancel()
    for (let i = moveCount - undoPlies; i < moveCount; i++) clock.unpress(game.colorAt(i))
    game.undo(undoPlies)
    clock.setTurn(game.colorAt(moveCount - undoPlies))
    setHint(null)
    botTurn.dismiss()
  }

  const offerDraw = async () => {
    if (endRef.current || canAbort) return
    if (twoPlayers) return setConfirm('draw')
    if (thinking || offering) return
    const g = game.current()
    if (!g) return
    const fen = g.fen
    const generasi = gameGeneration.current
    const request = ++drawRequest.current
    hintRequest.current++
    setHint(null)
    setOffering(true)
    let r: Awaited<ReturnType<FairyEngine['search']>> = null
    try {
      r = await fairy().search(variant, g.startFen, [...g.moves], { movetime: 800, random: 0 }, g.turn)
    } catch {
      r = null
    } finally {
      if (request === drawRequest.current) setOffering(false)
    }
    // the position, match, or a newer request may have changed: the offer lapses unanswered
    const now = game.current()
    if (request !== drawRequest.current || generasi !== gameGeneration.current || !r?.score || endRef.current || !now || now.fen !== fen) return
    if (now.moves.length >= 20 && botAcceptsDraw(winPercent(r.score), botSide)) {
      toast(t('play.drawAccepted'))
      void finish({ result: '1/2-1/2', reason: 'agreement' })
    } else toast(t('play.drawDeclined', { name: rivalName }))
  }

  // with two players either side may give up; against the bot, the user
  const resign = (loser: Side) => {
    setConfirm(null)
    if (!endRef.current) void finish({ result: loser === 'w' ? '0-1' : '1-0', reason: 'resign' })
  }
  const decide = () => {
    const kind = confirm
    setConfirm(null)
    if (endRef.current) return
    if (kind === 'resign') resign(userColor)
    else if (kind === 'draw') void finish({ result: '1/2-1/2', reason: 'agreement' })
  }

  // after a game between two players, back to the options of another one
  const setup = `/variants/${variant.id}${twoPlayers ? '?vs=human' : ''}`
  const abort = () => {
    aborted.current = true
    gameGeneration.current++
    batalkanPencarian()
    clock.stop()
    engine.current?.cancel()
    clearLiveGame('variant', scope)
    toast(t('play.aborted'))
    nav(setup)
  }

  const restart = () => {
    // against the bot the colours swap; two players at one screen keep their seats
    const c = twoPlayers ? userColor : other(userColor)
    gameGeneration.current++
    batalkanPencarian()
    engine.current?.cancel()
    fresh.reset()
    resetEnd()
    setSaveFailed(false)
    autosave.forget()
    botTurn.reset()
    botChat.reset()
    setHint(null)
    clearLiveGame('variant', scope)
    game.reset()
    clock.reset()
    setUserColor(c)
    setFlipped(false)
    // the URL must name the new colour, or a reload before the first move would restart with the old one
    setParams(
      (p) => {
        if (!twoPlayers) p.set('color', c)
        p.delete('resume')
        return p
      },
      { replace: true },
    )
    play('start')
  }

  const material = useMaterial(variant, game.position)
  const numbering = useMemo(() => moveNumbering(game.startFen), [game.startFen])
  const { sans, colorAt } = game
  const spoken = useMemo(() => sans.map((san, i) => ({ san, color: colorAt(i) })), [sans, colorAt])
  // the variant's letters are not all standard pieces: "A" may be an archbishop or an amazon
  const pieceName = useMemo(() => (letter: string) => t(pieceNameKey(letter, variant.fairy)), [t, variant.fairy])

  if (!game.ready || !game.position) return <BoardScreenSkeleton />
  const position = game.position

  const botEdge = userColor === 'w' ? -material.diff : material.diff
  // the bot's face follows the game, as in standard chess
  const mood: Mood = twoPlayers ? 'neutral' : botMood(end, userColor, botEdge)
  const sideName = (c: Side) => t(c === 'w' ? 'common.white' : 'common.black')
  const bar = (c: Side) => {
    const isBot = !twoPlayers && c !== userColor
    // three-check: each bar counts the checks its side has given
    const tags = [isBot ? bot.elo : null, position.checksLeft ? t('variants.checksGiven', { n: 3 - position.checksLeft[other(c)] }) : null].filter((x) => x !== null)
    return (
      <PlayerBar
        name={twoPlayers ? sideName(c) : isBot ? rivalName : t('common.you')}
        rating={tags.length ? tags.join(' · ') : undefined}
        {...sideBar(c, material, clock)}
        thinking={isBot && thinking ? t('play.thinking') : undefined}
        // two players at one screen: nothing else says whose turn it is when there is no clock
        turn={twoPlayers && !end && game.atLive && game.turn === c ? t('play.toMove') : undefined}
        avatar={isBot ? <BotAvatar bot={bot} mood={mood} size={44} className="player-avatar" /> : twoPlayers ? <SideAvatar side={c} className="player-avatar" /> : undefined}
        bubble={isBot ? (chat ?? undefined) : undefined}
      />
    )
  }
  // two players may have the board turn to the side to move
  const base: Side = twoPlayers ? (autoFlip ? game.turn : 'w') : userColor
  const orientationFallback = flipped ? other(base) : base
  const orientation = orientasiEfektif(boardPrefs.boardOrientation, orientationFallback) as Side
  const typing = !end
    ? {
        parse: (text: string) => {
          const m = typedMove(text, userMoves, game.current())
          return m ? { from: m.from, to: m.to, promotion: m.promotion } : null
        },
        disabled: !userMoves.length,
        onMove: (from: string, to: string, promotion?: string) => {
          const m = userMoves.find((x) => x.from === from && x.to === to && (x.promotion ?? undefined) === promotion)
          if (m) onUserMove(m)
        },
      }
    : undefined
  const toReview = (id: string) => nav(id ? `/review/${encodeURIComponent(id)}` : '/review')
  const showEval = assist.eval && !twoPlayers

  return (
    <>
      <GameAnnouncer moves={spoken} pieceName={pieceName} result={end ? endAnnouncement(end, twoPlayers ? undefined : userColor, t) : null} />
      <BoardLayout
        above={showEval ? <EvalStrip score={help.score} orientation={orientation} /> : undefined}
        top={bar(other(orientation))}
        bottom={bar(orientation)}
        boardRatio={position.width / position.height}
        evalBar={showEval ? <EvalBar score={help.score} orientation={orientation} /> : undefined}
        board={
          <VariantBoard
            position={position}
            fairy={variant.fairy}
            orientation={orientation}
            moves={userMoves}
            lastMove={game.lastMove}
            slide={game.slide}
            rookMove={rookMove}
            checked={game.atLive ? game.checked : NO_SQUARES}
            marks={variant.marks}
            onMove={onUserMove}
            outcome={end && game.atLive ? end : null}
            premoves={!twoPlayers && !end && game.atLive ? userColor : undefined}
            shapes={arrows}
            badge={badge}
          />
        }
        side={
          <GameSidePanel
            heading={<VariantHeading variant={variant} aside={(tc.base > 0 || twoPlayers) && <div className="flex shrink-0 items-center gap-1">{tc.base > 0 && <span className="tabular shrink-0 text-sm text-fg-3">{tc.label}</span>}{twoPlayers && <TombolPengaturan onClick={onPengaturan} />}</div>} />}
            card={
              !twoPlayers && (
                <BotCard
                  bot={bot}
                  mood={mood}
                  aside={
                    <div className="flex shrink-0 items-center gap-1">
                      <button ref={bantuanRef} type="button" className="btn btn-ghost btn-icon shrink-0" onClick={() => setAssistOpen(true)} aria-label={t('play.assist')} title={t('play.assist')} aria-haspopup="dialog" data-uji="varian-bantuan">
                        <IkonBantuan size={20} />
                      </button>
                      <TombolPengaturan onClick={onPengaturan} />
                    </div>
                  }
                >
                  <BotTitle name={rivalName} elo={bot.elo} />
                </BotCard>
              )
            }
            moves={<GameMoves sans={game.sans} ply={game.ply} onSelect={game.goto} qualities={assist.feedback && !twoPlayers ? qualities : undefined} {...numbering} ordered />}
            nav={<GameNav ply={game.ply} total={moveCount} goto={game.goto} flip={flip} ordered typing={typing} />}
            alert={botTurn.failed && !end && <BotFailedAlert onRetry={botTurn.retry} />}
            actions={
              <ActionRow cols={twoPlayers ? 3 : 4} ordered>
                {end ? (
                  <EndActions savedId={savedId} reviewFailed={saveFailed} onReview={toReview} onRematch={restart} onNew={() => nav(setup)} />
                ) : (
                  <>
                    {!twoPlayers && (
                      <HintButton onClick={showHint} yourTurn={game.turn === userColor} atLive={game.atLive} />
                    )}
                    <ActionButton
                      icon={<Refresh className="h-5 w-5" />}
                      label={t('play.undo')}
                      onClick={takeback}
                      disabled={moveCount < undoPlies}
                      reason={t('play.reasonUndo')}
                    />
                    <ActionButton
                      icon={<Handshake size={22} weight="bold" />}
                      label={t('play.draw')}
                      onClick={offerDraw}
                      disabled={thinking || offering || canAbort}
                      reason={canAbort ? t('play.reasonDraw') : t('play.reasonWait', { name: rivalName })}
                    />
                    {canAbort ? (
                      <ActionButton icon={<IkonSilangKecil className="h-[18px] w-[18px]" strokeWidth={2} ariaLabel={undefined} />} label={t('play.abort')} onClick={abort} />
                    ) : (
                      <ActionButton icon={<Flag size={22} weight="bold" />} label={t('play.resign')} onClick={() => setConfirm('resign')} />
                    )}
                  </>
                )}
              </ActionRow>
            }
          />
        }
      />
      {end && (
        <GameOverDialog
          end={end}
          userColor={twoPlayers ? undefined : userColor}
          open={dialog}
          onClose={() => setDialog(false)}
          onReview={() => toReview(savedId ?? '')}
          reviewReady={!!savedId || saveFailed}
          onRematch={restart}
          onNew={() => nav(setup)}
        />
      )}
      {!twoPlayers && (
        <Sheet open={assistOpen} onClose={() => setAssistOpen(false)} title={t('play.assist')} returnFocus={() => bantuanRef.current}>
          {/* Fairy-Stockfish gives no threats or lines here: only the helps it can give */}
          <AssistToggles hide={VARIANT_NO_ASSIST} />
        </Sheet>
      )}
      {twoPlayers && <ResignSidesSheet open={confirm === 'resign'} onResign={resign} onCancel={() => setConfirm(null)} />}
      <ConfirmSheet
        open={confirm === 'draw' || (!twoPlayers && confirm === 'resign')}
        title={twoPlayers || confirm === 'draw' ? t('play.draw') : t('play.resign')}
        body={twoPlayers || confirm === 'draw' ? t('play.confirmDraw') : t('play.confirmResign')}
        confirmLabel={twoPlayers || confirm === 'draw' ? t('play.acceptDraw') : t('play.resign')}
        danger={!twoPlayers && confirm !== 'draw'}
        onConfirm={decide}
        onCancel={() => setConfirm(null)}
      />
    </>
  )
}
