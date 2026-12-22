export interface TimeControl {
  id: string
  /** the screen name: plain minutes for a base-only clock, "minutes + increment" otherwise; screens name the no-clock option with t('play.noTime') instead */
  label: string
  /** seconds; 0 = no clock */
  base: number
  /** seconds added per move */
  inc: number
}

/** One way to write every clock: minutes + seconds added per move. */
const clockLabel = (min: number, inc: number) => `${min} + ${inc}`

export const TIME_CONTROLS: TimeControl[] = [
  { id: 'none', label: '∞', base: 0, inc: 0 },
  { id: '1+0', label: '1 min', base: 60, inc: 0 },
  { id: '1+1', label: clockLabel(1, 1), base: 60, inc: 1 },
  { id: '2+1', label: clockLabel(2, 1), base: 120, inc: 1 },
  { id: '3+2', label: clockLabel(3, 2), base: 180, inc: 2 },
  { id: '5+0', label: '5 min', base: 300, inc: 0 },
  { id: '5+5', label: clockLabel(5, 5), base: 300, inc: 5 },
  { id: '10+0', label: '10 min', base: 600, inc: 0 },
  { id: '15+10', label: clockLabel(15, 10), base: 900, inc: 10 },
  { id: '30+0', label: '30 min', base: 1800, inc: 0 },
  { id: '10+5', label: clockLabel(10, 5), base: 600, inc: 5 },
  { id: '20+0', label: '20 min', base: 1200, inc: 0 },
  { id: '60+0', label: '60 min', base: 3600, inc: 0 },
]

/** How the picker lays the presets out: a speed class per section, its clocks left to right (Rapid takes two rows). */
export const TIME_GROUPS: { id: 'bullet' | 'blitz' | 'rapid'; controls: string[] }[] = [
  { id: 'bullet', controls: ['1+0', '1+1', '2+1'] },
  { id: 'blitz', controls: ['3+2', '5+0', '5+5'] },
  { id: 'rapid', controls: ['10+0', '15+10', '30+0', '10+5', '20+0', '60+0'] },
]

/** A preset, or any "minutes+increment" id (custom clocks); unknown ids mean no clock. */
export function timeControl(id: string | null | undefined): TimeControl {
  const preset = TIME_CONTROLS.find((c) => c.id === id)
  if (preset) return preset
  const m = /^(\d{1,3})\+(\d{1,2})$/.exec(id ?? '')
  if (m) {
    const min = Math.min(180, Math.max(1, Number(m[1])))
    const inc = Math.min(60, Number(m[2]))
    return { id: `${min}+${inc}`, label: clockLabel(min, inc), base: min * 60, inc }
  }
  return TIME_CONTROLS[0]
}
