import { useId, useState, type ReactNode, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { IkonAcakPapan } from '../svg/catur/IkonAcakPapan.jsx'
import { IkonGiliranPapan } from '../svg/catur/IkonGiliranPapan.jsx'
import { PieceIcon } from './PieceIcon'
import { useSettings } from '../../modul/sesi/permainan'
import { botName, type Bot, type BotGroup } from '../../modul/permainan/bots'
import { BotAvatar } from './BotAvatar'
import { STANDARD_BOTS, STANDARD_GROUPS } from '../../modul/permainan/standardBots'
import type { ColorChoice } from '../../modul/permainan/types'
export type { ColorChoice } from '../../modul/permainan/types'

export const pickedClass = (picked: boolean) => (picked ? 'bg-raise-2 ring-2 ring-accent' : 'hover:bg-raise')

/** Categories expand independently, just like the reference: opening one never closes another. */
export function BotGrid({ selected, onSelect }: { selected: Bot; onSelect: (bot: Bot) => void }) {
  const { t } = useTranslation()
  const lang = useSettings((s) => s.lang)
  const id = useId()
  const [openGroups, setOpenGroups] = useState<Set<BotGroup>>(() => new Set())

  const toggleGroup = (group: BotGroup) => setOpenGroups((current) => {
    const next = new Set(current)
    if (next.has(group)) next.delete(group)
    else next.add(group)
    return next
  })

  return (
    <div className="bot-category-list min-w-0">
      {STANDARD_GROUPS.map((group) => {
        const bots = STANDARD_BOTS.filter((bot) => bot.group === group)
        if (!bots.length) return null
        const expanded = openGroups.has(group)
        const contentId = `${id}-${group}`
        return (
          <section className="bot-category" key={group}>
            <button type="button" className="bot-category-trigger" aria-expanded={expanded} aria-controls={contentId} onClick={() => toggleGroup(group)}>
              <BotAvatar bot={bots[0]} size={40} className="bot-category-avatar" />
              <span className="bot-category-name">{t(`bots.group.${group}`)}</span>
              <span className="bot-category-count">{bots.length} {lang === 'id' ? 'bot' : 'bots'}</span>
              <span className={`bot-category-chevron ${expanded ? 'is-open' : ''}`} aria-hidden="true">⌄</span>
            </button>
            <div id={contentId} className={`bot-category-content ${expanded ? 'is-open' : ''}`} aria-hidden={!expanded} inert={!expanded}>
              <div className="bot-tile-grid">
                {bots.map((bot) => (
                  <button
                    key={bot.id}
                    type="button"
                    onClick={() => onSelect(bot)}
                    className={`bot-tile ${bot.id === selected.id ? 'selected' : ''}`}
                    aria-pressed={bot.id === selected.id}
                    title={`${botName(bot, lang)} (${bot.elo})`}
                  >
                    <BotAvatar bot={bot} size={80} className="bot-tile-avatar" />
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
