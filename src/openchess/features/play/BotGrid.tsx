import { useState } from 'react'
import type { ReactNode, KeyboardEvent as ReactKeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { CaretDown } from '@phosphor-icons/react'
import { IkonAcakPapan } from '../../../components/svg/catur/IkonAcakPapan.jsx'
import { IkonGiliranPapan } from '../../../components/svg/catur/IkonGiliranPapan.jsx'
import { PieceIcon } from '../../board/PieceIcon'
import { useSettings } from '../../settings'
import { botName, type Bot } from './bots'
import { BotAvatar } from './BotAvatar'
import { STANDARD_BOTS, STANDARD_GROUPS } from './standardBots'

/** The look of a bot button: ringed when it is the picked one, tinted on hover otherwise. */
export const pickedClass = (picked: boolean) => (picked ? 'bg-raise-2 ring-2 ring-accent' : 'hover:bg-raise')

/**
 * Chess.com-style category list: one compact row per group, with its portrait and
 * count. Expanding a category reveals the selectable bots without changing the
 * selected opponent or the fixed setup controls.
 */
export function BotGrid({ selected, onSelect }: { selected: Bot; onSelect: (bot: Bot) => void }) {
  const { t } = useTranslation()
  const lang = useSettings((s) => s.lang)
  const [expanded, setExpanded] = useState<string | null>(selected.group)

  return (
    <div className="flex flex-col gap-1">
      {STANDARD_GROUPS.map((group) => {
        const bots = STANDARD_BOTS.filter((bot) => bot.group === group)
        const representative = bots[0]
        if (!representative) return null
        const open = expanded === group
        return (
          <section key={group} className="min-w-0 overflow-hidden rounded-md">
            <button
              type="button"
              onClick={() => setExpanded((current) => current === group ? null : group)}
              aria-expanded={open}
              className={`flex min-h-[56px] w-full items-center gap-3 px-2 py-1.5 text-left transition-colors ${open ? 'bg-raise-2' : 'bg-panel-2 hover:bg-raise'}`}
            >
              <BotAvatar bot={representative} size={48} />
              <span className="min-w-0 flex-1 truncate text-sm font-bold text-fg">{t(`bots.group.${group}`)}</span>
              <span className="shrink-0 text-xs tabular-nums text-fg-3">{t('play.botCount', { count: bots.length, defaultValue: '{{count}} bots' })}</span>
              <CaretDown size={16} className={`shrink-0 text-fg-3 transition-transform duration-150 ${open ? 'rotate-180' : ''}`} />
            </button>
            {open && (
              <div className="grid grid-cols-1 gap-1 px-1 py-2">
                {bots.map((bot) => (
                  <button
                    key={bot.id}
                    type="button"
                    onClick={() => onSelect(bot)}
                    aria-pressed={bot.id === selected.id}
                    className={`flex min-h-12 w-full items-center gap-3 rounded-md px-2 py-1.5 text-left transition-colors ${pickedClass(bot.id === selected.id)}`}
                  >
                    <BotAvatar bot={bot} size={40} />
                    <span className="min-w-0 flex-1 truncate text-sm font-semibold text-fg">{botName(bot, lang)}</span>
                    <span className="shrink-0 font-mono text-xs tabular-nums text-fg-3">{bot.elo}</span>
                  </button>
                ))}
              </div>
            )}
          </section>
        )
      })}
    </div>
  )
}

/** A bot as a full-width row: portrait, name and a second line. Lists of clones and challenges. */
export function BotRow({
  bot,
  selected,
  onSelect,
  name,
  detail,
  wrapName = false,
  tabularDetail = false,
}: {
  bot: Bot
  selected: Bot
  onSelect: (bot: Bot) => void
  name: ReactNode
  detail: ReactNode
  /** long names (challenges) wrap instead of being cut */
  wrapName?: boolean
  tabularDetail?: boolean
}) {
  const picked = bot.id === selected.id
  return (
    <button
      onClick={() => onSelect(bot)}
      className={`flex w-full items-center gap-3 rounded-lg p-2 text-left transition-transform duration-150 active:scale-[0.99] ${pickedClass(picked)}`}
      aria-pressed={picked}
    >
      <BotAvatar bot={bot} size={40} />
      <span className="min-w-0 flex-1">
        <span className={`block ${wrapName ? '' : 'truncate '}text-ui font-bold leading-tight`}>{name}</span>
        <span className={`${tabularDetail ? 'tabular ' : ''}block text-xs leading-snug text-fg-2`}>{detail}</span>
      </span>
    </button>
  )
}

export type ColorChoice = 'w' | 'r' | 'b'

/** A colour option: the icon, with its name for screen readers and as a tooltip. */
const PILIHAN_WARNA: { value: ColorChoice; nama: string; pihak?: 'w' | 'b' }[] = [
  { value: 'w', nama: 'common.white', pihak: 'w' },
  { value: 'r', nama: 'common.random' },
  { value: 'b', nama: 'common.black', pihak: 'b' },
]

/**
 * White, random or black, as square 24×24 icon buttons (the kings of the piece
 * set). `fixed` is a side the game imposes (a challenge that always gives the
 * user White): then it is a statement, not a choice.
 */
export function ColorPicker({ value, onChange, fixed }: { value: ColorChoice; onChange: (c: ColorChoice) => void; fixed?: 'w' | 'b' }) {
  const { t } = useTranslation()
  if (fixed)
    return (
      <div className="flex min-h-11 items-center justify-center gap-2 rounded-lg bg-panel-2 px-3 text-ui font-bold text-fg-2">
        <PieceIcon piece="k" color={fixed} size={24} />
        {t(fixed === 'w' ? 'play.youPlayWhite' : 'play.youPlayBlack')}
      </div>
    )
  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
    if (!step) return
    e.preventDefault()
    e.stopPropagation()
    const i = PILIHAN_WARNA.findIndex((o) => o.value === value)
    const next = (i + step + PILIHAN_WARNA.length) % PILIHAN_WARNA.length
    onChange(PILIHAN_WARNA[next].value)
    ;(e.currentTarget.children[next] as HTMLElement | undefined)?.focus()
  }
  return (
    <div className="flex items-center gap-2" role="radiogroup" aria-label={t('play.color')} onKeyDown={onKeyDown}>
      {PILIHAN_WARNA.map((o) => {
        const picked = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={picked}
            aria-label={t(o.nama)}
            title={t(o.nama)}
            tabIndex={picked ? 0 : -1}
            onClick={() => onChange(o.value)}
            className={`relative grid h-6 w-6 place-items-center rounded-borderRoundness border border-border bg-backgroundDropdown transition-colors hover:bg-backgroundBoxBoxHover before:absolute before:-inset-1.5 before:content-[''] ${picked ? 'ring-1 ring-foregroundGrey' : 'opacity-80'}`}
          >
            {o.pihak ? <IkonGiliranPapan pihak={o.pihak} size="20" /> : <IkonAcakPapan size="20" />}
          </button>
        )
      })}
    </div>
  )
}
