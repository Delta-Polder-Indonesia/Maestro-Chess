import type { LiveGame } from '../../modul/koleksi/liveGame'

/** The route inside the hash; the workspace only owns variant and review links. */
export function hashRoute(hash: string): string | null {
  return hash.startsWith('#') && hash.length > 1 ? hash.slice(1) : null
}

export function isVariantRoute(path: string | null): boolean {
  return !!path && /^\/(variants|review)(\/|$|[?#])/.test(path)
}

/** Mirrors the active tab's route without dropping Next's history state or the page's base path. */
export function writeVariantHash(path: string | null, replace = false) {
  if (typeof window === 'undefined' || !window.location || !window.history) return
  const hash = path ? `#${path}` : ''
  if (window.location.hash === hash) return
  const url = `${window.location.pathname}${window.location.search}${hash}`
  if (replace) window.history.replaceState(window.history.state, '', url)
  else window.history.pushState(window.history.state, '', url)
}

/** How a variant game is set up: against a bot with a colour, or two players at one screen. */
export interface VariantGameOptions {
  bot?: string
  color?: string
  tc: string
  twoPlayers?: boolean
  autoFlip?: boolean
  resume?: boolean
}

/** Where a variant game is played. */
export function variantGameUrl(variantId: string, o: VariantGameOptions): string {
  const q = new URLSearchParams()
  if (o.twoPlayers) q.set('vs', 'human')
  else {
    if (o.bot) q.set('bot', o.bot)
    if (o.color) q.set('color', o.color)
  }
  q.set('tc', o.tc)
  if (o.twoPlayers && o.autoFlip) q.set('flip', '1')
  if (o.resume) q.set('resume', '1')
  return `/variants/${variantId}/play?${q}`
}

/** Where the saved variant game in progress is continued, with its clock and seats. */
export function variantResumeUrl(live: LiveGame): string {
  return variantGameUrl(live.variantId ?? '', {
    bot: live.botId,
    color: live.userColor,
    tc: live.tc,
    twoPlayers: live.twoPlayers,
    autoFlip: live.autoFlip,
    resume: true,
  })
}
