import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import es from './es/permainan.json'
import en from './en/permainan.json'
import id from './id/permainan.json'
import type { Lang } from '../../modul/sesi/permainan'
import { polishPlurals } from './polishPlurals'
import { portuguesePlurals } from './portuguesePlurals'

// Indonesian (the app's standing language), Spanish (the source default) and
// English (fallback) ship in the main bundle; the rest load when picked.
const lazyLangs: Partial<Record<Lang, () => Promise<{ default: object }>>> = {
  fr: () => import('./fr/permainan.json'),
  it: () => import('./it/permainan.json'),
  zh: () => import('./zh/permainan.json'),
  ja: () => import('./ja/permainan.json'),
  pl: () => import('./pl/permainan.json'),
  tr: () => import('./tr/permainan.json'),
  pt: () => import('./pt/permainan.json'),
}

async function ensureLang(lang: Lang) {
  const load = lazyLangs[lang]
  if (!load || i18n.hasResourceBundle(lang, 'translation')) return
  const resource = (await load()).default
  const translation = lang === 'pl' ? polishPlurals(resource) : lang === 'pt' ? portuguesePlurals(resource) : resource
  i18n.addResourceBundle(lang, 'translation', translation)
}

// The Maestro provider defaults to Indonesian; it applies its own choice before the shell renders.
export const i18nReady = i18n
  .use(initReactI18next)
  .init({
    resources: { id: { translation: id }, es: { translation: es }, en: { translation: en } },
    lng: 'id',
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
  })
  .catch(() => undefined)

let latest = 0
/** Bundled ID/EN switch synchronously; a lazy dictionary can never overwrite a newer provider choice. */
export function applyLanguage(lang: Lang): Promise<unknown> {
  const request = ++latest
  if (i18n.hasResourceBundle(lang, 'translation')) return i18n.language === lang ? Promise.resolve() : i18n.changeLanguage(lang)
  return ensureLang(lang).then(() => {
    if (request === latest) return i18n.changeLanguage(lang)
  })
}

export default i18n
