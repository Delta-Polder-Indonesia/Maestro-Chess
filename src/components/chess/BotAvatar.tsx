import {
  Alarm,
  ArrowsDownUp,
  Coin,
  Copy,
  Crosshair,
  DiceThree,
  Equals,
  Feather,
  FlipHorizontal,
  ForkKnife,
  Scales,
  SmileyAngry,
  Star,
  ThumbsDown,
  TrendDown,
  TrendUp,
  Warning,
  type Icon,
} from '@phosphor-icons/react'
import type { Bot } from '../../modul/permainan/bots'
import type { ChallengeKind } from '../../modul/permainan/botTypes'
import { Avatar } from './PlayerBar'
import { berkasPublik } from '../../lib/asets.js'
import type { Mood } from '../../modul/permainan/types'
export type { Mood } from '../../modul/permainan/types'

/** Standard bot portraits from CarakterBots; the source has no separate mood variants. */
const NEUTRAL_PORTRAITS: Readonly<Record<string, string>> = {
  pip: 'FajarNugroho.png',
  lola: 'NadiaPutri.png',
  teo: 'DimasSaputra.png',
  marga: 'AyuLestari.png',
  ivan: 'BudiSantoso.png',
  noa: 'DewiAnggraini.png',
  rafa: 'AndiKurniawan.png',
  kira: 'SitiRahmawati.png',
  oscar: 'Rizky_Pratama.png',
  vera: 'IntanPermata.png',
  boris: 'ArifHidayat.png',
  elena: 'FitriHandayani.png',
  stockfish: 'Engine.png',
}

/** Legacy expressions and league rivals remain available; all public paths use Maestro's base path. */
const PORTRAITS = new Set([
  ...Object.keys(NEUTRAL_PORTRAITS),
  ...Array.from({ length: 12 }, (_, i) => `rival-${i}`),
])

function portrait(id: string, mood: Mood): string | undefined {
  if (id === 'maia') return berkasPublik('images/bots/maia/avatar.svg')
  if (!PORTRAITS.has(id)) return undefined
  const neutral = mood === 'neutral' && Object.hasOwn(NEUTRAL_PORTRAITS, id) ? NEUTRAL_PORTRAITS[id] : undefined
  return berkasPublik(`images/bots/${neutral ?? `${id}-${mood}.${id === 'stockfish' ? 'webp' : 'svg'}`}`)
}

/** The same portrait a native player bar can use without mounting a second avatar. */
export function botPortrait(bot: Bot, mood: Mood = 'neutral'): string | undefined {
  const face = bot.avatar ?? bot.id
  return portrait(face, mood) ?? portrait(face, 'neutral')
}

/** The challenges share Stockfish's portrait: a mark of each rule distinguishes them. */
const CHALLENGE_MARK: Record<ChallengeKind, Icon> = {
  drain: TrendDown,
  climb: TrendUp,
  punishBest: Star,
  punishWorst: ThumbsDown,
  punishCheck: Feather,
  drawfish: Equals,
  checkfish: Crosshair,
  glutton: ForkKnife,
  clumsy: Warning,
  top3: DiceThree,
  halving: Coin,
  captureSwing: ArrowsDownUp,
  mirror: Copy,
  noQueen: Scales,
  symmetry: FlipHorizontal,
  panic: Alarm,
  grudge: SmileyAngry,
}

/** Bot portrait on the bot's colour; the expression follows the game through `mood`. */
export function BotAvatar({ bot, size = 40, mood = 'neutral', className = '' }: { bot: Bot; size?: number; mood?: Mood; className?: string }) {
  const src = botPortrait(bot, mood)
  // clones have no portrait: the same initial tile as any other player
  if (!src) return <Avatar label={bot.name} hue={bot.hue} size={size} className={className} />
  // a borrowed portrait (the challenge Stockfishes share Stockfish's portrait) is framed in the bot's own colour;
  // league rivals' portraits come from a shared pool but are their own face
  const borrowed = !!bot.avatar && !bot.league
  const Mark = bot.challenge && size >= 32 ? CHALLENGE_MARK[bot.challenge] : undefined
  const mark = Math.round(size * 0.42)
  return (
    <span
      className={`relative inline-block shrink-0 overflow-hidden ${className}`}
      style={{
        width: size,
        height: size,
        borderRadius: bot.id === 'maia' ? 5 : Math.max(6, size * 0.16),
        background: bot.id === 'maia' ? '#2d2d2d' : `linear-gradient(160deg, hsl(${bot.hue} 45% 62%), hsl(${bot.hue} 45% 40%))`,
      }}
      aria-hidden
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- Public portraits are static and eagerly loaded without an image optimizer. */}
      <img src={src} alt="" width={size} height={size} draggable={false} className="absolute inset-0 h-full w-full object-cover" />
      {/* a hairline edge keeps light portraits apart from a light panel */}
      <span className="absolute inset-0 inset-ring inset-ring-fg/10" style={{ borderRadius: 'inherit' }} />
      {borrowed && (
        <span
          className="absolute inset-0"
          style={{ borderRadius: 'inherit', boxShadow: `inset 0 0 0 ${Math.max(2, Math.round(size * 0.07))}px hsl(${bot.hue} 75% 58%)` }}
        />
      )}
      {Mark && (
        <span
          className="player-avatar-mark absolute bottom-0 right-0 grid place-items-center bg-panel text-fg"
          style={{ width: mark, height: mark, borderTopLeftRadius: Math.max(4, size * 0.12) }}
        >
          <Mark size={Math.round(mark * 0.68)} weight="bold" />
        </span>
      )}
    </span>
  )
}
