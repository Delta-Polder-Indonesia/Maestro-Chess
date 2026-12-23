import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Users, CaretDown } from '@phosphor-icons/react'
import IkonJamPapan from '../../components/svg/ikon/IkonJamPapan.jsx'
import { ConfirmSheet, KELAS_TOMBOL_SEKUNDER, KELAS_TOMBOL_UTAMA_PANEL, NotFound, PageHeader, Sheet, Toggle } from '../../components/ui/permainan.js'
import type { Bot, ColorChoice } from '../../modul/permainan/index.js'
import { AssistToggles, BotGrid, ColorPicker, SetupLayout, TimeControlPicker } from '../../components/chess/permainan.js'
import { clearLiveGame } from '../../modul/koleksi/permainan.js'

import { VARIANT_NO_ASSIST } from './assist'
import { variantById, type Variant } from './catalog'
import { parsePosition } from './fen'
import { variantGameUrl, variantHref, type VariantNavigation } from './links'
import { VariantResumeCard, useVariantLive } from './ResumeCard'
import { rememberRival, rememberSetup, savedAutoFlip, savedClock, savedColor, savedRival } from './rival'
import { VariantBoard } from './VariantBoard'

/** Before a variant game: who to play, with which colour and clock, laid out as the Play screen. */
export default function VariantSetup({ scope, id, params, aktif = true, onNavigasi }: { scope?: string; id?: string; params?: URLSearchParams; aktif?: boolean; onNavigasi?: VariantNavigation }) {
  const variant = variantById(id)
  if (!variant) return <NotFound aktif={aktif} href={variantHref('/')} onHome={() => onNavigasi?.('/')} />
  return <Setup key={variant.id} variant={variant} scope={scope} params={params} onNavigasi={onNavigasi} />
}

function Setup({ variant, scope, params, onNavigasi }: { variant: Variant; scope?: string; params?: URLSearchParams; onNavigasi?: VariantNavigation }) {
  const { t } = useTranslation()
  const nav = onNavigasi ?? (() => {})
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
  const vs = params?.get('vs')
  const [sheet, setSheet] = useState<'local' | null>(vs === 'human' ? 'local' : null)
  useEffect(() => { setSheet(vs === 'human' ? 'local' : null) }, [vs])
  // Opening options collapses the rival list, letting the control row slide up below the profile.
  const [bukaOpsi, setBukaOpsi] = useState(false)
  const opsiDrawerRef = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (bukaOpsi) opsiDrawerRef.current?.scrollTo({ top: 0 })
  }, [bukaOpsi])
  const { live, discard, sheet: discardSheet } = useVariantLive(scope)
  // a new game would replace the saved one: what to start once that is confirmed
  const [replacing, setReplacing] = useState<{ go: () => void } | null>(null)
  const position = useMemo(() => parsePosition(variant.fen), [variant.fen])
  const name = t(`variants.v.${variant.id}.name`)

  const guard = (go: () => void) => (live ? setReplacing({ go }) : go())
  const start = () =>
    guard(() => {
      clearLiveGame('variant', scope)
      nav(variantGameUrl(variant.id, { bot: selected.id, color, tc }))
    })
  const startLocal = () => {
    setSheet(null)
    guard(() => {
      clearLiveGame('variant', scope)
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
          onBack={() => nav('/variants', { replace: true })}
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
              <VariantResumeCard live={live} onDiscard={discard} onNavigasi={onNavigasi} />
            </div>
          )}

        </>
      }
      bot={selected}
      preview={preview}
      list={<BotGrid selected={selected} onSelect={pickRival} />}
      optionsExpanded={bukaOpsi}
      optionsDrawerRef={opsiDrawerRef}
      optionsHeader={
        <div className="flex w-full items-center justify-between gap-3">
          <button
            className={`${KELAS_TOMBOL_SEKUNDER} inline-flex h-10 min-w-0 items-center justify-center gap-2 rounded-md px-3 text-sm font-semibold${bukaOpsi ? ' border-accent text-fg' : ''}`}
            onClick={() => setBukaOpsi((value) => !value)}
            aria-expanded={bukaOpsi}
            aria-label={t('play.options')}
          >
            <IkonJamPapan size={17} className="shrink-0 text-fg" />
            <span className="truncate">{t('play.options')}</span>
            <CaretDown size={14} className={`shrink-0 transition-transform duration-200${bukaOpsi ? ' -rotate-180' : ''}`} />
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
