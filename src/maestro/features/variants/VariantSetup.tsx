import { useMemo, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { Users, SlidersHorizontal, CaretDown } from '@phosphor-icons/react'
import { ConfirmSheet, PageHeader, Sheet, Toggle } from '../../ui/kit'
import { KELAS_TOMBOL_SEKUNDER, KELAS_TOMBOL_UTAMA_PANEL } from '../../../halaman/TekaTeki/komponen/gayaPanelTekaTeki.js'
import { NotFound } from '../../ui/NotFound'
import { gamesVsBot } from '../../db/games'
import type { Bot } from '../play/bots'
import { BotGrid, ColorPicker, type ColorChoice } from '../play/BotGrid'
import { AssistToggles } from '../play/AssistToggles'
import { clearLiveGame } from '../play/liveGame'
import { SetupLayout } from '../play/SetupLayout'
import { TimeControlPicker } from '../play/TimeControlPicker'

import { recordOf, wdlGames } from '../profile/gameFilter'
import { VARIANT_NO_ASSIST } from './assist'
import { variantById, type Variant } from './catalog'
import { parsePosition } from './fen'
import { variantGameUrl } from './links'
import { VariantResumeCard, useVariantLive } from './ResumeCard'
import { rememberRival, rememberSetup, savedAutoFlip, savedClock, savedColor, savedRival } from './rival'
import { VariantBoard } from './VariantBoard'

/** Before a variant game: who to play, with which colour and clock, laid out as the Play screen. */
export default function VariantSetup() {
  const { id } = useParams()
  const variant = variantById(id)
  if (!variant) return <NotFound />
  return <Setup key={variant.id} variant={variant} />
}

/** The user's results against one bot in one variant. */
function useVariantRecord(variantId: string, botId: string) {
  return useLiveQuery(async () => recordOf(await gamesVsBot(botId), variantId), [variantId, botId])
}

function Setup({ variant }: { variant: Variant }) {
  const { t } = useTranslation()
  const nav = useNavigate()
  const [selected, setSelected] = useState<Bot>(savedRival)
  const [color, setColor] = useState<ColorChoice>(() => savedColor(variant))
  const [tc, setTc] = useState(savedClock)
  const [autoFlip, setAutoFlip] = useState(savedAutoFlip)
  // each choice is remembered as it is made, as on Play
  const pickRival = (bot: Bot) => {
    setSelected(bot)
    rememberRival(bot)
  }
  const pickColor = (c: ColorChoice) => {
    setColor(c)
    rememberSetup(variant, { color: c })
  }
  const pickClock = (id: string) => {
    setTc(id)
    rememberSetup(variant, { tc: id })
  }
  const pickFlip = (v: boolean) => {
    setAutoFlip(v)
    rememberSetup(variant, { autoFlip: v })
  }
  // "new game" after a game between two players comes back to its own options
  const [params] = useSearchParams()
  const [sheet, setSheet] = useState<'local' | null>(params.get('vs') === 'human' ? 'local' : null)
  // Opening options collapses the rival list, letting the control row slide up below the profile.
  const [bukaOpsi, setBukaOpsi] = useState(false)
  const opsiDrawerRef = useRef<HTMLDivElement>(null)
  const { live, discard, sheet: discardSheet } = useVariantLive()
  // a new game would replace the saved one: what to start once that is confirmed
  const [replacing, setReplacing] = useState<{ go: () => void } | null>(null)
  const record = useVariantRecord(variant.id, selected.id)
  const position = useMemo(() => parsePosition(variant.fen), [variant.fen])
  const name = t(`variants.v.${variant.id}.name`)
  const shape = `${t(`variants.family.${variant.family}.name`)} · ${position.width}×${position.height}`

  const guard = (go: () => void) => (live ? setReplacing({ go }) : go())
  const start = () =>
    guard(() => {
      clearLiveGame('variant')
      nav(variantGameUrl(variant.id, { bot: selected.id, color, tc }))
    })
  const startLocal = () => {
    setSheet(null)
    guard(() => {
      clearLiveGame('variant')
      nav(variantGameUrl(variant.id, { tc, twoPlayers: true, autoFlip }))
    })
  }

  const preview = (
    // a picture of the start position: the game is played on the next screen
    <div className="pointer-events-none" aria-hidden inert>
      <VariantBoard position={position} fairy={variant.fairy} marks={variant.marks} orientation={color === 'b' ? 'b' : 'w'} preview />
    </div>
  )

  return (
    <SetupLayout
      header={
        <PageHeader
          title={name}
          back="/variants"
          right={
            <button className={`${KELAS_TOMBOL_SEKUNDER} inline-flex items-center justify-center gap-1.5 px-3`} onClick={() => setSheet('local')} aria-haspopup="dialog">
              <Users size={18} weight="bold" /> {t('play.local')}
            </button>
          }
        />
      }
      notices={
        <>
          {live && (
            <div className="shrink-0 px-4 pb-3 lg:px-6">
              <VariantResumeCard live={live} onDiscard={discard} />
            </div>
          )}
          {/* phones have no room for the big board: the start position is what is being chosen, so it shows small */}
          <div className="shrink-0 px-4 pb-3 lg:hidden">
            <div className="flex items-center gap-3 rounded-[5px] border border-border bg-backgroundBox p-3">
              <div className="w-24 shrink-0">{preview}</div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-foreground">{shape}</p>
                <p className="mt-1 text-[11px] leading-4 text-foregroundGrey">{t('variants.ratingNote')}</p>
              </div>
            </div>
          </div>
        </>
      }
      bot={selected}
      preview={preview}
      // the rule is what the game is about: it takes the place of the bot's own story
      about={t(`variants.v.${variant.id}.rule`)}
      extra={
        <>
          {record && wdlGames(record) > 0 && (
            <p className="mt-1 font-mono text-[11px] tabular-nums text-foregroundGrey">{t('play.record', record)}</p>
          )}
          <div className="max-lg:hidden">
            <p className="mt-1 text-xs font-medium text-foreground">{shape}</p>
            <p className="mt-1 text-[11px] leading-4 text-foregroundGrey">{t('variants.ratingNote')}</p>
          </div>
        </>
      }
      list={<BotGrid selected={selected} onSelect={pickRival} />}
      optionsExpanded={bukaOpsi}
      optionsDrawerRef={opsiDrawerRef}
      optionsHeader={
        <div className="flex h-[68px] w-[300px] shrink-0 flex-row flex-nowrap items-center justify-between px-3 pb-3 pt-4">
          <button
            className={`${KELAS_TOMBOL_SEKUNDER} grid h-10 w-[172px] shrink-0 min-w-0 grid-cols-[120px_12px] grid-rows-[24px] items-center justify-center gap-x-3 rounded-[5px] px-3 pb-2 pl-4 pr-3 pt-2 font-sans text-[13px] font-semibold leading-normal text-white${bukaOpsi ? ' ring-1 ring-foregroundGrey' : ''}`}
            onClick={() => {
              if (!bukaOpsi) opsiDrawerRef.current?.scrollTo({ top: 0 })
              setBukaOpsi((value) => !value)
            }}
            aria-expanded={bukaOpsi}
            aria-label={t('play.options')}
          >
            <span className="inline-flex min-w-0 items-center gap-1.5 truncate">
              <SlidersHorizontal size={18} className="shrink-0" />
              <span className="truncate">{t('play.options')}</span>
            </span>
            <CaretDown size={12} className={`shrink-0 transition-transform duration-200${bukaOpsi ? ' -rotate-180' : ''}`} />
          </button>
          <ColorPicker value={color} onChange={pickColor} />
        </div>
      }
      optionsDrawer={
        <div className="space-y-4">
          <TimeControlPicker value={tc} onChange={pickClock} />
          {/* Fairy-Stockfish gives no threats or lines here: only the helps it can give, as in the game */}
          <div className="border-t border-line pt-4">
            <AssistToggles hide={VARIANT_NO_ASSIST} />
          </div>
        </div>
      }
      footer={
        // the Play action stays anchored in the bottom footer while the options section grows above it
        <button className={`${live ? KELAS_TOMBOL_SEKUNDER : KELAS_TOMBOL_UTAMA_PANEL} w-full`} onClick={start}>
          {t('play.play')}
        </button>
      }
    >
      {/* two players at one screen: the options of a two-player game, then the same board */}
      <Sheet open={sheet === 'local'} onClose={() => setSheet(null)} title={t('play.local')} motion="slide">
        <div className="mb-1.5 text-xs font-bold text-foreground">{t('play.time')}</div>
        <TimeControlPicker value={tc} onChange={pickClock} />
        <Toggle checked={autoFlip} onChange={pickFlip} label={t('play.autoFlip')} />
        <button className={`${KELAS_TOMBOL_UTAMA_PANEL} mt-2 w-full`} onClick={startLocal}>
          {t('play.play')}
        </button>
      </Sheet>
      {discardSheet}
      <ConfirmSheet
        open={!!replacing}
        title={t('play.newGame')}
        body={t('variants.replaceSaved', { variant: live ? t(`variants.v.${live.variantId}.name`) : name })}
        confirmLabel={t('play.discard')}
        onConfirm={() => {
          const go = replacing?.go
          setReplacing(null)
          go?.()
        }}
        onCancel={() => setReplacing(null)}
      />
    </SetupLayout>
  )
}
