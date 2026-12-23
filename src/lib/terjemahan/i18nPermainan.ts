import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import es from './es/permainan.json'
import en from './en/permainan.json'
import id from './id/permainan.json'
import { useSettings, type Lang } from '../../modul/sesi/permainan'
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

const initial = useSettings.getState().lang

/** Resolves once the saved language is loaded; render after it to avoid a flash of English. */
export const i18nReady = i18n
  .use(initReactI18next)
  .init({
    resources: { id: { translation: id }, es: { translation: es }, en: { translation: en } },
    lng: initial,
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
  })
  .then(() => ensureLang(initial))
  .then(() => i18n.changeLanguage(initial))
  .catch(() => undefined)

/** Loads the dictionary when needed and applies the language; the wrapper awaits this before first render. */
export async function applyLanguage(lang: Lang) {
  await ensureLang(lang)
  if (i18n.language !== lang) await i18n.changeLanguage(lang)
}

async function applyLang() {
  const lang = useSettings.getState().lang
  await ensureLang(lang)
  // the user may have picked another language while this chunk loaded: only the latest pick wins
  if (useSettings.getState().lang === lang) await i18n.changeLanguage(lang)
}

useSettings.subscribe((s) => {
  // a chunk that fails to load (offline) leaves the current language in place
  if (i18n.language !== s.lang) void applyLang().catch(() => undefined)
})

export default i18n
