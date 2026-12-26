import { useCallback, useContext, useSyncExternalStore } from 'react'
import { DAFTAR_SET_BIDAK } from '../../components/chess/setBidak.js'
import { useI18n } from '../../lib/i18n.jsx'
import { boardThemes } from './boardThemes.js'
import { BANTUAN_BAWAAN, ConfigContext, DAFTAR_KOLEKSI_SUARA, KEDALAMAN_BANTUAN_BAWAAN } from './configKonteks.js'
import { tulis } from './penyimpanan.js'

/** Katalog dan tipe permainan; nilai yang dipakai runtime berasal dari ConfigContext/I18nProvider. */
export const PIECE_SETS = DAFTAR_SET_BIDAK.map((set) => set.id)
export type PieceSet = string
export const SOUND_SETS = DAFTAR_KOLEKSI_SUARA
export type SoundSet = string
export const BOARD_THEMES = boardThemes.map((tema) => tema.kunci)
export type BoardTheme = string

export const LANGS = ['id', 'es', 'en', 'fr', 'it', 'zh', 'ja', 'pl', 'tr', 'pt'] as const
export type Lang = (typeof LANGS)[number]
export const LANG_NAMES: Record<Lang, string> = { id: 'Bahasa Indonesia', es: 'Español', en: 'English', fr: 'Français', it: 'Italiano', zh: '中文', ja: '日本語', pl: 'Polski', tr: 'Türkçe', pt: 'Português (Brasil)' }
export type ThemeChoice = 'system' | 'dark' | 'light'
export type Coordinates = 'no' | 'edge' | 'all'
export type BoardOrientation = 'auto' | 'w' | 'b'

/** The first browser language the app speaks; English for everyone else. Not used by Maestro's provider. */
export function detectLang(prefs: readonly string[] = typeof navigator === 'undefined' ? [] : (navigator.languages ?? [navigator.language])): Lang {
  for (const p of prefs) {
    const code = (p ?? '').slice(0, 2).toLowerCase()
    if ((LANGS as readonly string[]).includes(code)) return code as Lang
  }
  return 'en'
}

export interface AssistSettings {
  eval: boolean
  threats: boolean
  suggest: boolean
  feedback: boolean
  engine: boolean
}

export interface Settings {
  lang: Lang
  theme: ThemeChoice
  board: BoardTheme
  pieces: PieceSet
  sound: boolean
  soundSet: SoundSet
  coords: Coordinates
  boardOrientation: BoardOrientation
  showDests: boolean
  autoQueen: boolean
  animation: boolean
  highContrast: boolean
  haptics: boolean
  reviewDepth: number
  assist: AssistSettings
  lichessToken: string
}
export type BackupSettings = Omit<Settings, 'lichessToken'>

type GameConfig = {
  assist?: [AssistSettings, (value: AssistSettings) => void]
  reviewDepth?: [number, unknown]
  coordinates?: [Coordinates, unknown]
  boardOrientation?: [BoardOrientation, unknown]
  showLegalMoves?: [boolean, unknown]
  animateMoves?: [boolean, unknown]
  autoPromote?: [boolean, unknown]
  moveHighlight?: [boolean, unknown]
  eraseArrowsOnClick?: [boolean, unknown]
  animationSpeed?: [string, unknown]
}
const useGameConfig = () => useContext(ConfigContext) as unknown as GameConfig

/** Bahasa aplikasi bukan bahasa browser atau pengaturan permainan terpisah. */
export function useGameLanguage(): Lang {
  return (useI18n() as unknown as { bahasa: Lang }).bahasa
}

/** Bantuan disimpan di kunci Maestro; ConfigContext tetap pemilik state saat berjalan. */
export function useGameAssist(): readonly [AssistSettings, (value: AssistSettings) => void] {
  const config = useGameConfig()
  const [assist, setAssist] = config.assist ?? [BANTUAN_BAWAAN, () => {}]
  const set = useCallback((value: AssistSettings) => {
    setAssist(value)
    tulis('assist', JSON.stringify(value))
  }, [setAssist])
  return [assist, set]
}

export function useReviewDepth(): number {
  return useGameConfig().reviewDepth?.[0] ?? KEDALAMAN_BANTUAN_BAWAAN
}

const media = (query: string): MediaQueryList | null => {
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') return window.matchMedia(query)
  return typeof globalThis.matchMedia === 'function' ? globalThis.matchMedia(query) : null
}
const reducedMotionQuery = () => media('(prefers-reduced-motion: reduce)')
export const prefersReducedMotion = () => !!reducedMotionQuery()?.matches

function subscribeMotion(cb: () => void) {
  const q = reducedMotionQuery()
  if (q?.addEventListener) {
    q.addEventListener('change', cb)
    return () => q.removeEventListener?.('change', cb)
  }
  if (q?.addListener) {
    q.addListener(cb)
    return () => q.removeListener?.(cb)
  }
  return () => {}
}

export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(subscribeMotion, prefersReducedMotion, () => false)
}

/** Semua papan permainan memakai enum Maestro dan menghormati preferensi gerak sistem. */
export function useGameBoardPrefs() {
  const config = useGameConfig()
  const reduced = usePrefersReducedMotion()
  const coords = config.coordinates?.[0] ?? 'edge'
  const boardOrientation = config.boardOrientation?.[0]
  return {
    coords: (coords === 'no' || coords === 'edge' || coords === 'all' ? coords : 'edge') as Coordinates,
    boardOrientation: (boardOrientation === 'w' || boardOrientation === 'b' ? boardOrientation : 'auto') as BoardOrientation,
    showDests: config.showLegalMoves?.[0] ?? true,
    animation: (config.animateMoves?.[0] ?? true) && !reduced,
    autoQueen: config.autoPromote?.[0] ?? false,
    moveHighlight: config.moveHighlight?.[0] ?? true,
    eraseArrowsOnClick: config.eraseArrowsOnClick?.[0] ?? true,
    animationSpeed: config.animationSpeed?.[0] ?? 'normal',
  }
}
