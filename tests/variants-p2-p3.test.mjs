import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import test from 'node:test'
import React from 'react'
import TestRenderer from 'react-test-renderer'
import papan from '../src/halaman/Bantuan/data/papan.js'
import { buatPemuatJsx } from './bantuImporJsx.mjs'

const router = createRequire(import.meta.url)('react-router-dom')
const { act } = TestRenderer
const flush = () => new Promise((resolve) => setImmediate(resolve))
const themeQuery = '(prefers-color-scheme: light)'
const tabQuery = '(min-width: 640px)'

const restorations = new WeakMap()
function globalValue(t, key, value) {
  let values = restorations.get(t)
  if (!values) { values = new Map(); restorations.set(t, values) }
  if (!values.has(key)) {
    const old = Object.getOwnPropertyDescriptor(globalThis, key)
    values.set(key, old)
    t.after(() => { if (old) Object.defineProperty(globalThis, key, old); else delete globalThis[key] })
  }
  Object.defineProperty(globalThis, key, { configurable: true, writable: true, value })
}

function mediaController(values = {}, legacy = false) {
  const queries = new Map()
  const calls = []
  const media = (query) => {
    if (!queries.has(query)) {
      const listeners = new Set()
      const entry = { matches: Boolean(values[query]), listeners }
      if (legacy) {
        entry.addListener = (fn) => listeners.add(fn)
        entry.removeListener = (fn) => listeners.delete(fn)
      } else {
        entry.addEventListener = (type, fn) => { if (type === 'change') listeners.add(fn) }
        entry.removeEventListener = (type, fn) => { if (type === 'change') listeners.delete(fn) }
      }
      queries.set(query, entry)
    }
    return queries.get(query)
  }
  return {
    matchMedia(query) { calls.push(query); return media(query) },
    calls,
    get: media,
    set(query, value) {
      const entry = media(query)
      if (entry.matches === value) return
      entry.matches = value
      for (const fn of entry.listeners) fn({ matches: value, type: 'change' })
    },
  }
}

const boardTheme = { kunci: 'green', white: '#fff', black: '#000', highlight: '#0f0' }
const config = (theme) => ({
  theme: [theme], boardTheme: [0], pieceSet: ['cburnett'], coordinates: ['edge'],
  showLegalMoves: [true], animateMoves: [true], autoPromote: [false], boardSounds: [true], soundCollection: ['standard'],
})

function shellModule() {
  const ConfigContext = React.createContext(null)
  const preferensi = { ConfigContext, boardThemes: { 0: boardTheme } }
  const bridge = buatPemuatJsx({ 'src/modul/sesi/preferensi.js': preferensi })('src/modul/sesi/jembatanPermainan.js')
  const state = {}
  const patches = []
  const useSettings = { getState: () => state, setState(patch) { patches.push(patch); Object.assign(state, patch) } }
  const screen = () => null
  const muat = buatPemuatJsx({
    'src/lib/terjemahan/i18nPermainan.ts': { i18nReady: Promise.resolve(), applyLanguage() {} },
    'src/modul/sesi/permainan.ts': { ...bridge, useSettings },
    'src/modul/sesi/preferensi.js': preferensi,
    'src/lib/i18n.jsx': { useI18n: () => ({ bahasa: 'id' }) },
    'src/components/ui/permainan.js': { NotFound: screen, Toaster: screen },
    'src/halaman/Variants/VariantsHub.tsx': { default: screen },
    'src/halaman/Variants/VariantSetup.tsx': { default: screen },
    'src/halaman/Variants/VariantPlay.tsx': { default: screen },
    'src/halaman/Variants/VariantReview.tsx': { default: screen },
    'src/styles/permainan.generated.css': {}, 'src/styles/bidak.generated.css': {},
  }, { 'react-router-dom': router })
  return { Shell: muat('src/halaman/Variants/LayarMaestro.jsx').default, ConfigContext, bridge, state, patches }
}

async function shellView(mod, theme) {
  const tree = (choice) => React.createElement(mod.ConfigContext.Provider, { value: config(choice) }, React.createElement(mod.Shell, { aktif: false, tabId: 'test' }))
  let view
  await act(async () => { view = TestRenderer.create(tree(theme)); await flush() })
  return { view, update: async (choice) => { await act(async () => { view.update(tree(choice)); await flush() }) } }
}

const themeOf = (view) => view.root.find((n) => n.type === 'div' && n.props?.className === 'maestro-app h-full min-h-0').props['data-theme']

test('the bridge maps Maestro auto to the runtime system contract and leaves explicit modes alone', () => {
  const { bridge } = shellModule()
  for (const [input, expected] of [['auto', 'system'], ['system', 'system'], ['light', 'light'], ['dark', 'dark']]) {
    const patch = bridge.patchVariants(config(input), 'id')
    assert.equal(patch.theme, expected)
    assert.deepEqual(patch, { lang: 'id', theme: expected, pieces: 'cburnett', coords: true, showDests: true, animation: true, autoQueen: false, sound: true, soundSet: 'standard' })
  }
})

test('the shell follows the OS live for auto and system, projects system and leaves explicit themes alone', async (t) => {
  const media = mediaController({ [themeQuery]: true })
  globalValue(t, 'window', { matchMedia: media.matchMedia })
  const mod = shellModule()
  const { view, update } = await shellView(mod, 'auto')
  try {
    assert.equal(themeOf(view), 'light')
    assert.equal(mod.state.theme, 'system')
    assert.ok(media.calls.every((query) => query === themeQuery))
    assert.equal(media.get(themeQuery).listeners.size, 1)
    await act(async () => { media.set(themeQuery, false); await flush() })
    assert.equal(themeOf(view), 'dark')
    assert.equal(mod.state.theme, 'system')
    await update('system')
    await act(async () => { media.set(themeQuery, true); await flush() })
    assert.equal(themeOf(view), 'light')
    assert.equal(mod.state.theme, 'system')
    await update('dark')
    await act(async () => { media.set(themeQuery, false); await flush() })
    assert.equal(themeOf(view), 'dark')
    assert.equal(mod.state.theme, 'dark')
    await update('light')
    assert.equal(themeOf(view), 'light')
    assert.equal(mod.state.theme, 'light')
    await update('auto')
    assert.equal(themeOf(view), 'dark')
    assert.equal(mod.state.theme, 'system')
  } finally { act(() => view.unmount()) }
  assert.equal(media.get(themeQuery).listeners.size, 0)
})

test('missing matchMedia falls back to dark and legacy media listeners still follow OS changes', async (t) => {
  globalValue(t, 'window', {})
  globalValue(t, 'matchMedia', undefined)
  let mod = shellModule()
  let mounted = await shellView(mod, 'auto')
  assert.equal(themeOf(mounted.view), 'dark')
  assert.equal(mod.state.theme, 'system')
  act(() => mounted.view.unmount())

  const media = mediaController({ [themeQuery]: false }, true)
  globalValue(t, 'matchMedia', media.matchMedia)
  mod = shellModule()
  mounted = await shellView(mod, 'system')
  assert.equal(themeOf(mounted.view), 'dark')
  assert.equal(media.get(themeQuery).listeners.size, 1)
  await act(async () => { media.set(themeQuery, true); await flush() })
  assert.equal(themeOf(mounted.view), 'light')
  act(() => mounted.view.unmount())
  assert.equal(media.get(themeQuery).listeners.size, 0)
})

function hubModule() {
  return buatPemuatJsx({
    'src/components/ui/permainan.js': { PageHeader: () => null },
    'src/halaman/Variants/VariantBoard.tsx': { VariantBoard: () => null },
    'src/halaman/Variants/ResumeCard.tsx': { useVariantLive: () => ({ live: null, discard() {}, sheet: null }), VariantResumeCard: () => null },
    'src/modul/permainan/bots.ts': {},
  }, { 'react-router-dom': router, 'react-i18next': { useTranslation: () => ({ t: (key) => key }) } })('src/halaman/Variants/VariantsHub.tsx').default
}

function renderHub(Hub) {
  const focus = []
  let view
  act(() => {
    view = TestRenderer.create(React.createElement(router.MemoryRouter, null, React.createElement(Hub)), {
      createNodeMock: (node) => node.type === 'button' && node.props.role === 'tab' ? { focus: () => focus.push(node.props.id) } : null,
    })
  })
  return { view, focus }
}

const tabs = (view) => view.root.findAllByProps({ role: 'tab' })
const list = (view) => view.root.findByProps({ role: 'tablist' })
const panel = (view) => view.root.findByProps({ role: 'tabpanel' })
const selected = (view) => tabs(view).find((tab) => tab.props['aria-selected']).props.id
function key(tab, name) {
  const event = { key: name, preventDefault() { event.prevented = true } }
  act(() => tab.props.onKeyDown(event))
  return event
}

test('family tabs track the sm layout, rove focus and navigate/wrap with orientation-aware keys', (t) => {
  const media = mediaController({ [tabQuery]: false })
  globalValue(t, 'window', { matchMedia: media.matchMedia })
  const { view, focus } = renderHub(hubModule())
  try {
    assert.equal(list(view).props['aria-orientation'], 'horizontal')
    assert.match(list(view).props.className, /flex-row.*sm:flex-col/)
    assert.ok(media.calls.every((query) => query === tabQuery))
    assert.deepEqual(tabs(view).map((tab) => tab.props.tabIndex), [0, -1, -1, -1])
    assert.equal(key(tabs(view)[0], 'ArrowUp').prevented, undefined)
    assert.equal(key(tabs(view)[0], 'ArrowDown').prevented, undefined)
    assert.equal(key(tabs(view)[0], 'Tab').prevented, undefined)
    assert.equal(key(tabs(view)[0], 'ArrowRight').prevented, true)
    assert.equal(selected(view), 'tab-keluarga-pieces')
    assert.equal(panel(view).props['aria-labelledby'], 'tab-keluarga-pieces')
    assert.equal(tabs(view)[1].props['aria-controls'], panel(view).props.id)
    assert.deepEqual(tabs(view).map((tab) => tab.props.tabIndex), [-1, 0, -1, -1])
    key(tabs(view)[1], 'ArrowLeft')
    key(tabs(view)[0], 'ArrowLeft')
    assert.equal(selected(view), 'tab-keluarga-rules')
    key(tabs(view)[3], 'ArrowRight')
    assert.equal(selected(view), 'tab-keluarga-mini')
    key(tabs(view)[0], 'End')
    assert.equal(selected(view), 'tab-keluarga-rules')
    key(tabs(view)[3], 'Home')
    assert.equal(selected(view), 'tab-keluarga-mini')
    act(() => tabs(view)[2].props.onClick())
    assert.equal(selected(view), 'tab-keluarga-armies')
    assert.deepEqual(tabs(view).map((tab) => tab.props.tabIndex), [-1, -1, 0, -1])
    assert.deepEqual(focus, ['tab-keluarga-pieces', 'tab-keluarga-mini', 'tab-keluarga-rules', 'tab-keluarga-mini', 'tab-keluarga-rules', 'tab-keluarga-mini'])

    act(() => media.set(tabQuery, true))
    assert.equal(list(view).props['aria-orientation'], 'vertical')
    assert.equal(selected(view), 'tab-keluarga-armies')
    key(tabs(view)[2], 'ArrowDown')
    assert.equal(selected(view), 'tab-keluarga-rules')
    key(tabs(view)[3], 'ArrowDown')
    assert.equal(selected(view), 'tab-keluarga-mini')
    key(tabs(view)[0], 'ArrowUp')
    assert.equal(selected(view), 'tab-keluarga-rules')
    key(tabs(view)[3], 'ArrowLeft')
    assert.equal(selected(view), 'tab-keluarga-armies')
    key(tabs(view)[2], 'ArrowRight')
    assert.equal(selected(view), 'tab-keluarga-rules')
    assert.equal(focus.at(-1), 'tab-keluarga-rules')
    act(() => media.set(tabQuery, false))
    assert.equal(list(view).props['aria-orientation'], 'horizontal')
    assert.equal(selected(view), 'tab-keluarga-rules')
  } finally { act(() => view.unmount()) }
  assert.equal(media.get(tabQuery).listeners.size, 0)
})

test('family tabs default to horizontal without matchMedia and support legacy resize listeners', (t) => {
  globalValue(t, 'window', {})
  globalValue(t, 'matchMedia', undefined)
  let mounted = renderHub(hubModule())
  assert.equal(list(mounted.view).props['aria-orientation'], 'horizontal')
  act(() => mounted.view.unmount())

  const media = mediaController({ [tabQuery]: false }, true)
  globalValue(t, 'matchMedia', media.matchMedia)
  mounted = renderHub(hubModule())
  assert.equal(media.get(tabQuery).listeners.size, 1)
  act(() => media.set(tabQuery, true))
  assert.equal(list(mounted.view).props['aria-orientation'], 'vertical')
  act(() => mounted.view.unmount())
  assert.equal(media.get(tabQuery).listeners.size, 0)
})

test('variant help states that bots and optional clocks are available in both languages', () => {
  const article = papan.artikel.find((item) => item.id === 'papan-variants')
  assert.ok(article)
  assert.match(article.langkah.id[2], /bot.*dua pemain.*waktu jam/)
  assert.match(article.langkah.en[2], /bot.*two players.*clock time/)
  assert.match(article.catatan.id[1], /Lawan mesin \(bot\) tersedia.*Jam waktu tersedia.*dapat dinonaktifkan/)
  assert.match(article.catatan.en[1], /Engine opponents \(bots\) are available.*A clock is available.*can be turned off/)
  assert.doesNotMatch(article.catatan.id[1], /Belum ada lawan mesin/)
  assert.doesNotMatch(article.catatan.en[1], /no engine opponent|no clock/i)
})
