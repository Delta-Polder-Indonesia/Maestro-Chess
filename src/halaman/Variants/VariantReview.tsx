import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { BoardLayout, GameHeading, GameMoves, GameNav, GameSidePanel, PlayerBar, sideBar, useBoardKeys } from '../../components/chess/permainan.js'
import { useBoardPrefs } from '../../components/chess/useBoardPrefs'
import { orientasiEfektif } from '../../modul/papan/geometri.js'
import { BoardScreenSkeleton, ErrorNotice, NotFound, PageHeader } from '../../components/ui/permainan.js'
import { getGame } from '../../modul/analisis/review/analyze'
import type { GameRow } from '../../modul/koleksi/db'
import { moveNumbering } from '../../modul/papan/permainan.js'
import { playerName, type Side } from '../../modul/permainan/index.js'
import { variantById, type Variant } from './catalog'
import { parsePosition } from './fen'
import { variantMaterial } from './material'
import { parseVariantGame, type VariantParsed } from './review'
import { loadRules, type Rules } from './rules'
import { VariantPositionBoard } from './VariantPositionBoard'
import { variantHref, variantLinkClick, type VariantNavigation } from './links'

interface Saved { row: GameRow; variant: Variant; rules: Rules; parsed: VariantParsed }
type State = { id: string; kind: 'loading' | 'missing' | 'error' } | { id: string; kind: 'ready'; saved: Saved }

/** The saved variant game, replayed with the same rules as play; an absent or deleted ID has a deliberate fallback. */
export default function VariantReview({ aktif = true, id, onNavigasi }: { aktif?: boolean; id?: string; onNavigasi?: VariantNavigation }) {
  const { t } = useTranslation()
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState<State | null>(null)

  useEffect(() => {
    if (!id) return undefined
    const gameId = id
    let live = true
    setState({ id: gameId, kind: 'loading' })
    async function read() {
      try {
        const row = await getGame(gameId)
        if (!live) return
        const variant = row?.variant ? variantById(row.variant) : undefined
        if (!row || !variant) {
          setState({ id: gameId, kind: 'missing' })
          return
        }
        const rules = await loadRules()
        if (!live) return
        const parsed = parseVariantGame(row, variant, rules)
        if (row.moves && parsed.moves.length !== row.moves.length) throw new Error('Langkah partai Varian tidak dapat diputar')
        setState({ id: gameId, kind: 'ready', saved: { row, variant, rules, parsed } })
      } catch (error) {
        if (!live) return
        console.error('Gagal membuka tinjauan Varian:', error)
        setState({ id: gameId, kind: 'error' })
      }
    }
    void read()
    return () => { live = false }
  }, [id, attempt])

  if (!id || (state?.id === id && state.kind === 'missing')) {
    return <NotFound aktif={aktif} title={t('review.notFound')} action={<a href={variantHref('/variants')} className="btn btn-primary" onClick={onNavigasi ? (event) => variantLinkClick(event, () => onNavigasi('/variants')) : undefined}>{t('variants.title')}</a>} />
  }
  if (state?.id === id && state.kind === 'error') {
    return (
      <>
        <PageHeader title={t('review.title')} back="/variants" onBack={() => onNavigasi?.('/variants', { replace: true })} />
        <div className="px-4 lg:px-6"><ErrorNotice text={t('common.error')} onRetry={() => setAttempt((n) => n + 1)} /></div>
      </>
    )
  }
  if (state?.id !== id || state.kind !== 'ready') return <BoardScreenSkeleton />
  return <SavedReview key={id} saved={state.saved} aktif={aktif} onNavigasi={onNavigasi} />
}

function SavedReview({ saved, aktif, onNavigasi }: { saved: Saved; aktif: boolean; onNavigasi?: VariantNavigation }) {
  const { t } = useTranslation()
  const boardPrefs = useBoardPrefs()
  const { row, variant, rules, parsed } = saved
  const [ply, setPly] = useState(0)
  const [orientationFallback, setOrientation] = useState<Side>(row.userColor ?? 'w')
  const orientation = orientasiEfektif(boardPrefs.boardOrientation, orientationFallback) as Side
  const numbering = useMemo(() => moveNumbering(parsed.startFen), [parsed.startFen])
  const fen = parsed.fens[ply]
  const position = useMemo(() => parsePosition(fen), [fen])
  const material = useMemo(() => variantMaterial(variant, position), [variant, position])
  const last = ply > 0 ? parsed.moves[ply - 1] : null
  const goto = (n: number) => setPly(Math.max(0, Math.min(parsed.moves.length, n)))
  const flip = () => setOrientation((o) => o === 'w' ? 'b' : 'w')
  useBoardKeys({ ply, total: parsed.moves.length, goto, flip, active: aktif })
  const bar = (side: Side) => (
    <PlayerBar
      name={playerName(side === 'w' ? row.white : row.black, row.source, t)}
      rating={side === 'w' ? row.whiteElo : row.blackElo}
      {...sideBar(side, material)}
    />
  )
  return (
    <>
      <PageHeader title={t('review.title')} back="/variants" onBack={() => onNavigasi?.('/variants', { replace: true })} />
      <BoardLayout
        top={bar(orientation === 'w' ? 'b' : 'w')}
        bottom={bar(orientation)}
        boardRatio={position.width / position.height}
        board={
          <VariantPositionBoard
            rules={rules} variant={variant} fen={fen} orientation={orientation}
            lastMove={last ? [last.from, last.to] : null}
            outcome={ply === parsed.moves.length ? parsed.over : null}
          />
        }
        side={
          <GameSidePanel
            heading={<GameHeading title={t(`variants.v.${variant.id}.name`)} aside={row.result !== '*' && <span className="tabular shrink-0 text-sm font-semibold text-fg-2">{row.result}</span>} />}
            moves={<GameMoves sans={parsed.moves.map((m) => m.san)} ply={ply} onSelect={goto} qualities={row.review?.moves.map((m) => m.quality)} {...numbering} ordered />}
            nav={<GameNav ply={ply} total={parsed.moves.length} goto={goto} flip={flip} ordered />}
            actions={null}
          />
        }
      />
    </>
  )
}
