import type { ReactNode, KeyboardEvent as ReactKeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { IkonAcakPapan } from '../../../components/svg/catur/IkonAcakPapan.jsx'
import { IkonGiliranPapan } from '../../../components/svg/catur/IkonGiliranPapan.jsx'
import { PieceIcon } from '../../board/PieceIcon'
import { useSettings } from '../../settings'
import { botName, type Bot } from './bots'
import { BotAvatar } from './BotAvatar'
import { STANDARD_BOTS, STANDARD_GROUPS } from './standardBots'

/** The look of a bot button: ringed when it is the picked one, tinted on hover otherwise. */
export const pickedClass = (picked: boolean) => (picked ? 'bg-raise-2 ring-2 ring-accent' : 'hover:bg-raise')

/** The bots by group, each with its portrait and rating: where a game picks its opponent. */
export function BotGrid({ selected, onSelect }: { selected: Bot; onSelect: (bot: Bot) => void }) {
  const { t } = useTranslation()
  const lang = useSettings((s) => s.lang)
  return (
    // groups of three sit two to a row, so the whole list fits a desktop panel without scrolling
    <div className="grid grid-cols-2 gap-x-2 gap-y-3 sm:gap-x-4">
      {STANDARD_GROUPS.map((g) => (
        <div key={g} className="min-w-0">
          <h2 className="mb-1 px-1 text-sm font-bold text-fg-3">{t(`bots.group.${g}`)}</h2>
          <div className="grid grid-cols-3 gap-1">
            {STANDARD_BOTS.filter((b) => b.group === g).map((b) => (
              <button
                key={b.id}
                onClick={() => onSelect(b)}
                className={`flex min-w-0 flex-col items-center gap-1 rounded-lg p-1 transition-transform duration-150 active:scale-[0.97] ${pickedClass(
                  b.id === selected.id,
                )}`}
                aria-pressed={b.id === selected.id}
              >
                <BotAvatar bot={b} size={40} />
                <span className="w-full truncate text-center text-xs font-semibold">{botName(b, lang)}</span>
                <span className="tabular -mt-1 text-xs text-fg-3">{b.elo}</span>
              </button>
            ))}
          </div>
        </div>
      ))}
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
    // the colour as three square 24×24 icon buttons, like the site's options bar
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
            className={`relative grid h-6 w-6 place-items-center rounded-borderRoundness border border-border bg-backgroundDropdown transition-colors hover:bg-backgroundBoxBoxHover before:absolute before:-inset-1.5 before:content-[''] ${
              picked ? 'ring-1 ring-foregroundGrey' : 'opacity-80'
            }`}
          >
            {o.pihak ? <IkonGiliranPapan pihak={o.pihak} size="20" /> : <IkonAcakPapan size="20" />}
          </button>
        )
      })}
    </div>
  )
}
