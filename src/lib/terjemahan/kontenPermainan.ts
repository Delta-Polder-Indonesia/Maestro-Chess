import type { Lang } from '../../modul/sesi/permainan'
import id from './id/kontenPermainan.json'
import fr from './fr/kontenPermainan.json'
import it from './it/kontenPermainan.json'
import zh from './zh/kontenPermainan.json'
import ja from './ja/kontenPermainan.json'
import pl from './pl/kontenPermainan.json'
import pt from './pt/kontenPermainan.json'

/**
 * Lesson and bot texts live next to their data in Spanish and English; the
 * other languages come from overlay files, keyed by a dotted path. Indonesian
 * includes the standard bots and chat used by Variants. Anything missing falls
 * back to English, including a language with no overlay yet (Turkish).
 */
const OVERLAYS: Partial<Record<Lang, unknown>> = { id, fr, it, zh, ja, pl, pt }

function lookup(lang: Lang, path: string): unknown {
  let node = OVERLAYS[lang]
  for (const part of path.split('.')) {
    if (node == null || typeof node !== 'object') return undefined
    node = (node as Record<string, unknown>)[part]
  }
  return node
}

export function localize(v: { es: string; en: string }, lang: Lang, path: string): string {
  if (lang === 'es' || lang === 'en') return v[lang]
  const hit = lookup(lang, path)
  return typeof hit === 'string' ? hit : v.en
}

export function localizeList(v: { es: string[]; en: string[] }, lang: Lang, path: string): string[] {
  if (lang === 'es' || lang === 'en') return v[lang]
  const hit = lookup(lang, path)
  return Array.isArray(hit) && hit.length ? (hit as string[]) : v.en
}
