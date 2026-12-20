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
import type { Bot } from './bots'
import type { ChallengeKind } from './challenges'
import { Avatar } from '../../board/PlayerBar'
import boris_happy_svg from '../../assets/bots/boris-happy.svg'
import boris_neutral_svg from '../../assets/bots/boris-neutral.svg'
import boris_sad_svg from '../../assets/bots/boris-sad.svg'
import elena_happy_svg from '../../assets/bots/elena-happy.svg'
import elena_neutral_svg from '../../assets/bots/elena-neutral.svg'
import elena_sad_svg from '../../assets/bots/elena-sad.svg'
import ivan_happy_svg from '../../assets/bots/ivan-happy.svg'
import ivan_neutral_svg from '../../assets/bots/ivan-neutral.svg'
import ivan_sad_svg from '../../assets/bots/ivan-sad.svg'
import kira_happy_svg from '../../assets/bots/kira-happy.svg'
import kira_neutral_svg from '../../assets/bots/kira-neutral.svg'
import kira_sad_svg from '../../assets/bots/kira-sad.svg'
import lola_happy_svg from '../../assets/bots/lola-happy.svg'
import lola_neutral_svg from '../../assets/bots/lola-neutral.svg'
import lola_sad_svg from '../../assets/bots/lola-sad.svg'
import marga_happy_svg from '../../assets/bots/marga-happy.svg'
import marga_neutral_svg from '../../assets/bots/marga-neutral.svg'
import marga_sad_svg from '../../assets/bots/marga-sad.svg'
import noa_happy_svg from '../../assets/bots/noa-happy.svg'
import noa_neutral_svg from '../../assets/bots/noa-neutral.svg'
import noa_sad_svg from '../../assets/bots/noa-sad.svg'
import oscar_happy_svg from '../../assets/bots/oscar-happy.svg'
import oscar_neutral_svg from '../../assets/bots/oscar-neutral.svg'
import oscar_sad_svg from '../../assets/bots/oscar-sad.svg'
import pip_happy_svg from '../../assets/bots/pip-happy.svg'
import pip_neutral_svg from '../../assets/bots/pip-neutral.svg'
import pip_sad_svg from '../../assets/bots/pip-sad.svg'
import rafa_happy_svg from '../../assets/bots/rafa-happy.svg'
import rafa_neutral_svg from '../../assets/bots/rafa-neutral.svg'
import rafa_sad_svg from '../../assets/bots/rafa-sad.svg'
import rival_0_happy_svg from '../../assets/bots/rival-0-happy.svg'
import rival_0_neutral_svg from '../../assets/bots/rival-0-neutral.svg'
import rival_0_sad_svg from '../../assets/bots/rival-0-sad.svg'
import rival_1_happy_svg from '../../assets/bots/rival-1-happy.svg'
import rival_1_neutral_svg from '../../assets/bots/rival-1-neutral.svg'
import rival_1_sad_svg from '../../assets/bots/rival-1-sad.svg'
import rival_10_happy_svg from '../../assets/bots/rival-10-happy.svg'
import rival_10_neutral_svg from '../../assets/bots/rival-10-neutral.svg'
import rival_10_sad_svg from '../../assets/bots/rival-10-sad.svg'
import rival_11_happy_svg from '../../assets/bots/rival-11-happy.svg'
import rival_11_neutral_svg from '../../assets/bots/rival-11-neutral.svg'
import rival_11_sad_svg from '../../assets/bots/rival-11-sad.svg'
import rival_2_happy_svg from '../../assets/bots/rival-2-happy.svg'
import rival_2_neutral_svg from '../../assets/bots/rival-2-neutral.svg'
import rival_2_sad_svg from '../../assets/bots/rival-2-sad.svg'
import rival_3_happy_svg from '../../assets/bots/rival-3-happy.svg'
import rival_3_neutral_svg from '../../assets/bots/rival-3-neutral.svg'
import rival_3_sad_svg from '../../assets/bots/rival-3-sad.svg'
import rival_4_happy_svg from '../../assets/bots/rival-4-happy.svg'
import rival_4_neutral_svg from '../../assets/bots/rival-4-neutral.svg'
import rival_4_sad_svg from '../../assets/bots/rival-4-sad.svg'
import rival_5_happy_svg from '../../assets/bots/rival-5-happy.svg'
import rival_5_neutral_svg from '../../assets/bots/rival-5-neutral.svg'
import rival_5_sad_svg from '../../assets/bots/rival-5-sad.svg'
import rival_6_happy_svg from '../../assets/bots/rival-6-happy.svg'
import rival_6_neutral_svg from '../../assets/bots/rival-6-neutral.svg'
import rival_6_sad_svg from '../../assets/bots/rival-6-sad.svg'
import rival_7_happy_svg from '../../assets/bots/rival-7-happy.svg'
import rival_7_neutral_svg from '../../assets/bots/rival-7-neutral.svg'
import rival_7_sad_svg from '../../assets/bots/rival-7-sad.svg'
import rival_8_happy_svg from '../../assets/bots/rival-8-happy.svg'
import rival_8_neutral_svg from '../../assets/bots/rival-8-neutral.svg'
import rival_8_sad_svg from '../../assets/bots/rival-8-sad.svg'
import rival_9_happy_svg from '../../assets/bots/rival-9-happy.svg'
import rival_9_neutral_svg from '../../assets/bots/rival-9-neutral.svg'
import rival_9_sad_svg from '../../assets/bots/rival-9-sad.svg'
import stockfish_happy_webp from '../../assets/bots/stockfish-happy.webp'
import stockfish_neutral_webp from '../../assets/bots/stockfish-neutral.webp'
import stockfish_sad_webp from '../../assets/bots/stockfish-sad.webp'
import teo_happy_svg from '../../assets/bots/teo-happy.svg'
import teo_neutral_svg from '../../assets/bots/teo-neutral.svg'
import teo_sad_svg from '../../assets/bots/teo-sad.svg'
import vera_happy_svg from '../../assets/bots/vera-happy.svg'
import vera_neutral_svg from '../../assets/bots/vera-neutral.svg'
import vera_sad_svg from '../../assets/bots/vera-sad.svg'

export type Mood = 'neutral' | 'happy' | 'sad'

/** Portraits: Open Peeps SVGs from scripts/build-avatars.mjs, and a photo of a cod for Stockfish (WebP). */
// impor statis (aslinya import.meta.glob Vite) — daftar dibangun dari isi assets/bots
const url = (modul: unknown): string => (typeof modul === 'string' ? modul : (modul as { src: string }).src)
const PORTRAITS: Record<string, string> = {
'../../assets/bots/boris-happy.svg': url(boris_happy_svg),
'../../assets/bots/boris-neutral.svg': url(boris_neutral_svg),
'../../assets/bots/boris-sad.svg': url(boris_sad_svg),
'../../assets/bots/elena-happy.svg': url(elena_happy_svg),
'../../assets/bots/elena-neutral.svg': url(elena_neutral_svg),
'../../assets/bots/elena-sad.svg': url(elena_sad_svg),
'../../assets/bots/ivan-happy.svg': url(ivan_happy_svg),
'../../assets/bots/ivan-neutral.svg': url(ivan_neutral_svg),
'../../assets/bots/ivan-sad.svg': url(ivan_sad_svg),
'../../assets/bots/kira-happy.svg': url(kira_happy_svg),
'../../assets/bots/kira-neutral.svg': url(kira_neutral_svg),
'../../assets/bots/kira-sad.svg': url(kira_sad_svg),
'../../assets/bots/lola-happy.svg': url(lola_happy_svg),
'../../assets/bots/lola-neutral.svg': url(lola_neutral_svg),
'../../assets/bots/lola-sad.svg': url(lola_sad_svg),
'../../assets/bots/marga-happy.svg': url(marga_happy_svg),
'../../assets/bots/marga-neutral.svg': url(marga_neutral_svg),
'../../assets/bots/marga-sad.svg': url(marga_sad_svg),
'../../assets/bots/noa-happy.svg': url(noa_happy_svg),
'../../assets/bots/noa-neutral.svg': url(noa_neutral_svg),
'../../assets/bots/noa-sad.svg': url(noa_sad_svg),
'../../assets/bots/oscar-happy.svg': url(oscar_happy_svg),
'../../assets/bots/oscar-neutral.svg': url(oscar_neutral_svg),
'../../assets/bots/oscar-sad.svg': url(oscar_sad_svg),
'../../assets/bots/pip-happy.svg': url(pip_happy_svg),
'../../assets/bots/pip-neutral.svg': url(pip_neutral_svg),
'../../assets/bots/pip-sad.svg': url(pip_sad_svg),
'../../assets/bots/rafa-happy.svg': url(rafa_happy_svg),
'../../assets/bots/rafa-neutral.svg': url(rafa_neutral_svg),
'../../assets/bots/rafa-sad.svg': url(rafa_sad_svg),
'../../assets/bots/rival-0-happy.svg': url(rival_0_happy_svg),
'../../assets/bots/rival-0-neutral.svg': url(rival_0_neutral_svg),
'../../assets/bots/rival-0-sad.svg': url(rival_0_sad_svg),
'../../assets/bots/rival-1-happy.svg': url(rival_1_happy_svg),
'../../assets/bots/rival-1-neutral.svg': url(rival_1_neutral_svg),
'../../assets/bots/rival-1-sad.svg': url(rival_1_sad_svg),
'../../assets/bots/rival-10-happy.svg': url(rival_10_happy_svg),
'../../assets/bots/rival-10-neutral.svg': url(rival_10_neutral_svg),
'../../assets/bots/rival-10-sad.svg': url(rival_10_sad_svg),
'../../assets/bots/rival-11-happy.svg': url(rival_11_happy_svg),
'../../assets/bots/rival-11-neutral.svg': url(rival_11_neutral_svg),
'../../assets/bots/rival-11-sad.svg': url(rival_11_sad_svg),
'../../assets/bots/rival-2-happy.svg': url(rival_2_happy_svg),
'../../assets/bots/rival-2-neutral.svg': url(rival_2_neutral_svg),
'../../assets/bots/rival-2-sad.svg': url(rival_2_sad_svg),
'../../assets/bots/rival-3-happy.svg': url(rival_3_happy_svg),
'../../assets/bots/rival-3-neutral.svg': url(rival_3_neutral_svg),
'../../assets/bots/rival-3-sad.svg': url(rival_3_sad_svg),
'../../assets/bots/rival-4-happy.svg': url(rival_4_happy_svg),
'../../assets/bots/rival-4-neutral.svg': url(rival_4_neutral_svg),
'../../assets/bots/rival-4-sad.svg': url(rival_4_sad_svg),
'../../assets/bots/rival-5-happy.svg': url(rival_5_happy_svg),
'../../assets/bots/rival-5-neutral.svg': url(rival_5_neutral_svg),
'../../assets/bots/rival-5-sad.svg': url(rival_5_sad_svg),
'../../assets/bots/rival-6-happy.svg': url(rival_6_happy_svg),
'../../assets/bots/rival-6-neutral.svg': url(rival_6_neutral_svg),
'../../assets/bots/rival-6-sad.svg': url(rival_6_sad_svg),
'../../assets/bots/rival-7-happy.svg': url(rival_7_happy_svg),
'../../assets/bots/rival-7-neutral.svg': url(rival_7_neutral_svg),
'../../assets/bots/rival-7-sad.svg': url(rival_7_sad_svg),
'../../assets/bots/rival-8-happy.svg': url(rival_8_happy_svg),
'../../assets/bots/rival-8-neutral.svg': url(rival_8_neutral_svg),
'../../assets/bots/rival-8-sad.svg': url(rival_8_sad_svg),
'../../assets/bots/rival-9-happy.svg': url(rival_9_happy_svg),
'../../assets/bots/rival-9-neutral.svg': url(rival_9_neutral_svg),
'../../assets/bots/rival-9-sad.svg': url(rival_9_sad_svg),
'../../assets/bots/stockfish-happy.webp': url(stockfish_happy_webp),
'../../assets/bots/stockfish-neutral.webp': url(stockfish_neutral_webp),
'../../assets/bots/stockfish-sad.webp': url(stockfish_sad_webp),
'../../assets/bots/teo-happy.svg': url(teo_happy_svg),
'../../assets/bots/teo-neutral.svg': url(teo_neutral_svg),
'../../assets/bots/teo-sad.svg': url(teo_sad_svg),
'../../assets/bots/vera-happy.svg': url(vera_happy_svg),
'../../assets/bots/vera-neutral.svg': url(vera_neutral_svg),
'../../assets/bots/vera-sad.svg': url(vera_sad_svg),
}

function portrait(id: string, mood: Mood): string | undefined {
  return PORTRAITS[`../../assets/bots/${id}-${mood}.svg`] ?? PORTRAITS[`../../assets/bots/${id}-${mood}.webp`]
}

/** The challenges share one photo: a mark of each rule lets the eye find one without reading every name. */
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
  const face = bot.avatar ?? bot.id
  const src = portrait(face, mood) ?? portrait(face, 'neutral')
  // clones have no portrait: the same initial tile as any other player
  if (!src) return <Avatar label={bot.name} hue={bot.hue} size={size} className={className} />
  // a borrowed portrait (the challenge Stockfishes share the cod photo) is framed in the bot's own colour;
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
        borderRadius: Math.max(6, size * 0.16),
        background: `linear-gradient(160deg, hsl(${bot.hue} 45% 62%), hsl(${bot.hue} 45% 40%))`,
      }}
      aria-hidden
    >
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
