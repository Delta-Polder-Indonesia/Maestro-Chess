import { useState, type ReactNode, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { IkonAcakPapan } from '../../../components/svg/catur/IkonAcakPapan.jsx'
import { IkonGiliranPapan } from '../../../components/svg/catur/IkonGiliranPapan.jsx'
import { PieceIcon } from '../../board/PieceIcon'
import { useSettings } from '../../settings'
import { botName, type Bot, type BotGroup } from './bots'
import { BotAvatar } from './BotAvatar'
import { STANDARD_BOTS, STANDARD_GROUPS } from './standardBots'

export const pickedClass = (picked: boolean) => (picked ? 'bg-raise-2 ring-2 ring-accent' : 'hover:bg-raise')

/** Expandable rating categories with square portrait tiles, following the supplied Play Bots reference. */
export function BotGrid({ selected, onSelect }: { selected: Bot; onSelect: (bot: Bot) => void }) {
  const { t } = useTranslation()
  const lang = useSettings((s) => s.lang)
  const [openGroup, setOpenGroup] = useState<BotGroup>(selected.group)
  return (
    <div className="flex flex-col gap-2.5">
      {STANDARD_GROUPS.map((group) => {
        const bots = STANDARD_BOTS.filter((bot) => bot.group === group)
        if (!bots.length) return null
        const expanded = openGroup === group
        const representative = bots[0]
        return (
          <section className="bot-category" key={group}>
            <button
              type="button"
              className="flex w-full items-center gap-3 px-3 py-2.5 text-left"
              aria-expanded={expanded}
              onClick={() => setOpenGroup(expanded ? ('' as BotGroup) : group)}
            >
              <BotAvatar bot={representative} size={38} />
              <span className="min-w-0 flex-1 truncate text-sm font-bold text-fg">{t(`bots.group.${group}`)}</span>
              <span className="shrink-0 text-xs font-medium text-fg-2">{bots.length}</span>
              <span className={`bot-category-chevron ${expanded ? 'is-open' : ''}`} aria-hidden="true">⌄</span>
            </button>
            <div className={`bot-category-content ${expanded ? 'is-open' : ''}`}>
              <div className="grid grid-cols-3 gap-2 px-3 pb-3 pt-1.5 sm:grid-cols-4">
                {bots.map((bot) => (
                  <button
                    type="button"
                    key={bot.id}
                    onClick={() => { onSelect(bot); setOpenGroup(group) }}
                    className={`bot-portrait-tile ${bot.id === selected.id ? 'is-selected' : ''}`}
                    aria-pressed={bot.id === selected.id}
                    title={`${botName(bot, lang)} · ${bot.elo}`}
                  >
                    <BotAvatar bot={bot} size={64} className="bot-portrait-image" />
                    <span className="bot-portrait-caption">
                      <span className="truncate">{botName(bot, lang)}</span>
                      <span className="font-mono text-[10px] tabular-nums text-fg-3">{bot.elo}</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </section>
        )
      })}
    </div>
  )
}

/** A bot as a full-width row: portrait, name and a second line. Lists of clones and challenges. */
export function BotRow({
  bot, selected, onSelect, name, detail, wrapName = false, tabularDetail = false,
}: {
  bot: Bot; selected: Bot; onSelect: (bot: Bot) => void; name: ReactNode; detail: ReactNode
  wrapName?: boolean; tabularDetail?: boolean
}) {
  const picked = bot.id === selected.id
  return (
    <button onClick={() => onSelect(bot)} className={`flex w-full items-center gap-3 rounded-lg p-2 text-left transition-transform duration-150 active:scale-[0.99] ${pickedClass(picked)}`} aria-pressed={picked}>
      <BotAvatar bot={bot} size={40} />
      <span className="min-w-0 flex-1">
        <span className={`block ${wrapName ? '' : 'truncate '}text-ui font-bold leading-tight`}>{name}</span>
        <span className={`${tabularDetail ? 'tabular ' : ''}block text-xs leading-snug text-fg-2`}>{detail}</span>
      </span>
    </button>
  )
}

export type ColorChoice = 'w' | 'r' | 'b'
const PILIHAN_WARNA: { value: ColorChoice; nama: string; pihak?: 'w' | 'b' }[] = [
  { value: 'w', nama: 'common.white', pihak: 'w' }, { value: 'r', nama: 'common.random' }, { value: 'b', nama: 'common.black', pihak: 'b' },
]

export function ColorPicker({ value, onChange, fixed }: { value: ColorChoice; onChange: (c: ColorChoice) => void; fixed?: 'w' | 'b' }) {
  const { t } = useTranslation()
  if (fixed) return <div className="flex min-h-11 items-center justify-center gap-2 rounded-lg bg-panel-2 px-3 text-ui font-bold text-fg-2"><PieceIcon piece="k" color={fixed} size={24} />{t(fixed === 'w' ? 'play.youPlayWhite' : 'play.youPlayBlack')}</div>
  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
    if (!step) return
    e.preventDefault(); e.stopPropagation()
    const next = (PILIHAN_WARNA.findIndex((option) => option.value === value) + step + PILIHAN_WARNA.length) % PILIHAN_WARNA.length
    onChange(PILIHAN_WARNA[next].value)
    ;(e.currentTarget.children[next] as HTMLElement | undefined)?.focus()
  }
  return (
    <div className="flex items-center gap-1.5" role="radiogroup" aria-label={t('play.color')} onKeyDown={onKeyDown}>
      {PILIHAN_WARNA.map((option) => {
        const picked = option.value === value
        return <button key={option.value} type="button" role="radio" aria-checked={picked} aria-label={t(option.nama)} title={t(option.nama)} tabIndex={picked ? 0 : -1} onClick={() => onChange(option.value)} className={`color-picker-button ${picked ? 'is-selected' : ''}`}>
          {option.pihak ? <IkonGiliranPapan pihak={option.pihak} size="22" /> : <IkonAcakPapan size="22" />}
        </button>
      })}
    </div>
  )
}
