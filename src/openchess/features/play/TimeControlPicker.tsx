import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { TIME_CONTROLS, TIME_GROUPS } from './timeControl'

/**
 * The clock laid out like the site's right panel: "No clock" first and full width, then the
 * presets grouped by speed class — Bullet, Blitz, Rapid — three to a row; the chosen one is
 * filled green, as on chess.com.
 */
export function TimeControlPicker({
  value,
  onChange,
  onPreset,
  noClockReason,
}: {
  value: string
  onChange: (id: string) => void
  onPreset?: () => void
  /** why "No clock" can't be picked (a challenge that always plays on a clock) */
  noClockReason?: string
}) {
  const { t } = useTranslation()
  const ids = useId()
  // chess.com marks the chosen control with a green ring (cc-button-selected-border), not a filled chip
  const chip = (active: boolean) =>
    `min-h-10 rounded-md px-2 text-ui font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
      active ? 'bg-raise-2 text-fg ring-2 ring-accent' : 'bg-raise text-fg-2 enabled:hover:bg-raise-2'
    }`
  const choose = (id: string) => {
    onChange(id)
    onPreset?.()
  }
  return (
    <div className="space-y-3">
      {noClockReason && (
        <p id={`${ids}-reason`} className="text-sm text-fg-2">
          {noClockReason}
        </p>
      )}
      {/* no clock first and full width: the choice the panel stands on */}
      <button
        onClick={() => choose('none')}
        className={`${chip(value === 'none')} w-full`}
        aria-pressed={value === 'none'}
        disabled={!!noClockReason}
        title={noClockReason || undefined}
        aria-describedby={noClockReason ? `${ids}-reason` : undefined}
      >
        {t('play.noTime')}
      </button>
      {TIME_GROUPS.map((g) => (
        <section key={g.id}>
          <h3 className="mb-1.5 text-xs font-bold text-fg-3">{t(`games.${g.id}`)}</h3>
          <div className="grid grid-cols-3 gap-1.5">
            {g.controls.map((id) => {
              const c = TIME_CONTROLS.find((control) => control.id === id)
              if (!c) return null
              const active = value === c.id
              return (
                <button key={id} onClick={() => choose(c.id)} className={chip(active)} aria-pressed={active}>
                  {c.label}
                </button>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}
