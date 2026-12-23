import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import React from 'react'
import TestRenderer from 'react-test-renderer'
import { buatPemuatJsx } from './bantuImporJsx.mjs'
import { writeVariantHash } from '../src/modul/sesi/ruteVarian.js'
const { act } = TestRenderer
const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')
const flush = () => new Promise((resolve) => setImmediate(resolve))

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

function storage() {
  const entries = new Map()
  return { getItem: (k) => entries.get(k) ?? null, setItem: (k, v) => { entries.set(k, String(v)) }, removeItem: (k) => { entries.delete(k) } }
}

function browser(hash = '') {
  const listeners = new Map()
  const location = { pathname: '/Maestro-Chess/', search: '?test=1', hash }
  const calls = []
  const history = { state: { next: true }, pushState(state, _, url) { calls.push(['push', url, state]); this.state = state; location.hash = new URL(url, 'https://example.test').hash }, replaceState(state, _, url) { calls.push(['replace', url, state]); this.state = state; location.hash = new URL(url, 'https://example.test').hash } }
  return {
    location, history, calls,
    addEventListener: (type, fn) => { if (!listeners.has(type)) listeners.set(type, new Set()); listeners.get(type).add(fn) },
    removeEventListener: (type, fn) => listeners.get(type)?.delete(fn),
    dispatch(type, event = { type }) { for (const fn of listeners.get(type) ?? []) fn(event) },
    external(value) { location.hash = value; this.dispatch('hashchange') },
  }
}

function shellModule() {
  const ConfigContext = React.createContext({ theme: ['dark'], boardTheme: ['green'], pieceSet: ['staunty'] })
  const screen = (name) => function Screen({ scope, aktif, id, params, onNavigasi }) {
    const search = params?.toString();
    const path = name === 'hub' ? '/variants' : name === 'setup' ? `/variants/${id}` : name === 'play' ? `/variants/${id}/play${search ? `?${search}` : ''}` : `/review${id ? `/${id}` : ''}`;
    return React.createElement('div', { 'data-screen': name, 'data-scope': scope, 'data-active': aktif, 'data-path': path, 'data-id': id },
      React.createElement('button', { 'data-go': 'setup', onClick: () => onNavigasi('/variants/gardner') }),
      React.createElement('button', { 'data-go': 'play', onClick: () => onNavigasi('/variants/gardner/play?vs=human&tc=none') }),
    )
  }
  const muat = buatPemuatJsx({
    'src/halaman/Variants/VariantsHub.tsx': { default: screen('hub') },
    'src/halaman/Variants/VariantSetup.tsx': { default: screen('setup') },
    'src/halaman/Variants/VariantPlay.tsx': { default: screen('play') },
    'src/halaman/Variants/VariantReview.tsx': { default: screen('review') },
    'src/lib/terjemahan/i18nPermainan.ts': { i18nReady: Promise.resolve(), applyLanguage() {} },
    'src/modul/sesi/permainan.ts': { warnaPapan: () => ({}) },
    'src/lib/suaraPermainan.ts': { GameSoundProvider: ({ children }) => children, sinkronSuara() {} },
    'src/modul/sesi/preferensi.js': { ConfigContext, boardThemes: { green: { kunci: 'green' } } },
    'src/lib/i18n.jsx': { useI18n: () => ({ bahasa: 'id' }) },
    'src/components/ui/permainan.js': { NotFound: () => React.createElement('div', { 'data-screen': 'notfound' }), Toaster: () => null },
    'src/styles/permainan.generated.css': {}, 'src/styles/bidak.generated.css': {},
  })
  return muat('src/halaman/Variants/LayarMaestro.jsx').default
}

async function renderShell(Shell, props) {
  let view
  await act(async () => { view = TestRenderer.create(React.createElement(Shell, props)); await flush() })
  return view
}

function node(view, name) { return view.root.findByProps({ 'data-screen': name }) }

test('cold hash opens hub, setup, play and review; the review ID is a real route parameter', async (t) => {
  const win = browser('#/variants')
  globalValue(t, 'window', win)
  const Shell = shellModule()
  let view = await renderShell(Shell, { aktif: true })
  try {
    assert.equal(node(view, 'hub').props['data-path'], '/variants')
    for (const [path, name] of [['/variants/gardner', 'setup'], ['/variants/gardner/play?vs=human&tc=none', 'play'], ['/review/saved-id', 'review']]) {
      await act(async () => { win.external(`#${path}`); await flush() })
      assert.equal(node(view, name).props['data-path'], path)
      if (name === 'review') assert.equal(node(view, name).props['data-id'], 'saved-id')
    }
    act(() => view.unmount())
    view = await renderShell(Shell, { tabId: 'a', aktif: true, lokasi: '/review/missing' })
    assert.equal(node(view, 'review').props['data-id'], 'missing')
  } finally { act(() => view.unmount()) }
})

test('workspace shells retain their own paths and only the visible tab writes the browser hash', async (t) => {
  const win = browser('#/variants')
  globalValue(t, 'window', win)
  const Shell = shellModule()
  function Pair({ a, b, requestA }) {
    const [paths, setPaths] = React.useState({ a: '/variants', b: '/variants' })
    const pathsRef = React.useRef(paths)
    pathsRef.current = paths
    const active = a ? 'a' : 'b'
    const nav = React.useCallback((id, path, opsi) => {
      setPaths((old) => ({ ...old, [id]: path }))
      if (id === active) writeVariantHash(path, opsi?.replace ?? false, id)
    }, [active])
    React.useLayoutEffect(() => { writeVariantHash(pathsRef.current[active], true, active) }, [active])
    React.useEffect(() => {
      if (requestA) nav('a', requestA.path, { replace: true })
    }, [requestA, nav])
    return React.createElement(React.Fragment, null,
      React.createElement(Shell, { key: 'a', tabId: 'a', aktif: a, lokasi: paths.a, onNavigasi: nav }),
      React.createElement(Shell, { key: 'b', tabId: 'b', aktif: b, lokasi: paths.b, onNavigasi: nav }),
    )
  }
  const pair = (a, b, requestA) => React.createElement(Pair, { a, b, requestA })
  let view
  await act(async () => { view = TestRenderer.create(pair(true, false)); await flush() })
  try {
    const screen = (scope) => view.root.findAll((n) => n.props?.['data-scope'] === scope && typeof n.props?.['data-screen'] === 'string')[0]
    act(() => screen('a').findByProps({ 'data-go': 'play' }).props.onClick())
    assert.equal(win.location.hash, '#/variants/gardner/play?vs=human&tc=none')
    await act(async () => { view.update(pair(false, true)); await flush() })
    assert.equal(screen('b').props['data-path'], '/variants')
    assert.equal(win.location.hash, '#/variants')
    await act(async () => { view.update(pair(true, false)); await flush() })
    assert.equal(screen('a').props['data-path'], '/variants/gardner/play?vs=human&tc=none')
    assert.equal(win.location.hash, '#/variants/gardner/play?vs=human&tc=none')
    await act(async () => { view.update(pair(true, false, { path: '/variants' })); await flush() })
    assert.equal(screen('a').props['data-path'], '/variants')
    assert.equal(win.location.hash, '#/variants')
    assert.ok(win.calls.every(([, url, state]) => url.startsWith('/Maestro-Chess/?test=1#') && state.next))
  } finally { act(() => view.unmount()) }
})

test('live slots isolate browser tabs and workspace tabs without changing the legacy slot', (t) => {
  const local = storage(), first = storage(), second = storage()
  globalValue(t, 'localStorage', local)
  globalValue(t, 'sessionStorage', first)
  const { saveLiveGame, loadLiveGame, clearLiveGame } = buatPemuatJsx()('src/modul/koleksi/liveGame.ts')
  const game = (uci, san) => ({ kind: 'variant', variantId: 'gardner', tc: 'none', sans: [san], moves: [uci] })
  saveLiveGame(game('b2b3', 'b3'), 'tab:a')
  saveLiveGame(game('c2c3', 'c3'), 'tab:b')
  saveLiveGame(game('d2d3', 'd3'))
  saveLiveGame({ kind: 'bot', tc: 'none', sans: ['e4'] }, 'tab:a')
  saveLiveGame({ kind: 'local', tc: 'none', sans: ['d4'] }, 'tab:a')
  assert.ok(first.getItem('oc-live-variant-tab:a'))
  assert.ok(first.getItem('oc-live-variant-tab:b'))
  assert.ok(first.getItem('oc-live-bot-tab:a'))
  assert.ok(first.getItem('oc-live-local-tab:a'))
  assert.equal(first.getItem('oc-live-variant'), null)
  assert.ok(local.getItem('oc-live-variant'))
  assert.equal(local.getItem('oc-live-variant-tab:a'), null)
  assert.deepEqual(loadLiveGame('variant', 'tab:a').moves, ['b2b3'])
  assert.deepEqual(loadLiveGame('variant', 'tab:b').moves, ['c2c3'])
  assert.deepEqual(loadLiveGame('variant').moves, ['d2d3'])
  assert.deepEqual(loadLiveGame('bot', 'tab:a').sans, ['e4'])
  assert.deepEqual(loadLiveGame('local', 'tab:a').sans, ['d4'])
  globalValue(t, 'sessionStorage', second)
  assert.equal(loadLiveGame('variant', 'tab:a'), null)
  assert.equal(loadLiveGame('bot', 'tab:a'), null)
  assert.equal(loadLiveGame('local', 'tab:a'), null)
  saveLiveGame(game('c2c3', 'c3'), 'tab:a')
  globalValue(t, 'sessionStorage', first)
  assert.deepEqual(loadLiveGame('variant', 'tab:a').moves, ['b2b3'])
  clearLiveGame('variant', 'tab:a')
  assert.equal(loadLiveGame('variant', 'tab:a'), null)
  assert.deepEqual(loadLiveGame('variant', 'tab:b').moves, ['c2c3'])
  assert.deepEqual(loadLiveGame('bot', 'tab:a').sans, ['e4'])
  assert.deepEqual(loadLiveGame('local', 'tab:a').sans, ['d4'])
  globalValue(t, 'sessionStorage', second)
  assert.deepEqual(loadLiveGame('variant', 'tab:a').moves, ['c2c3'])
  assert.deepEqual(loadLiveGame('variant').moves, ['d2d3'])
})

test('F and history keys only act on the active visible board, not hidden panels, inputs or overlays', (t) => {
  const win = browser()
  let visible = 'visible', overlay = false
  globalValue(t, 'window', win)
  globalValue(t, 'document', { get visibilityState() { return visible } })
  const { useBoardKeys } = buatPemuatJsx({ 'src/components/ui/kit.ts': { overlayOpen: () => overlay } })('src/components/chess/useBoardKeys.ts')
  const calls = []
  function Board({ id, active }) { useBoardKeys({ ply: 1, total: 3, goto: (n) => calls.push([id, n]), flip: () => calls.push([id, 'flip']), active }); return null }
  const tree = (a, b) => React.createElement(React.Fragment, null, React.createElement(Board, { key: 'a', id: 'a', active: a }), React.createElement(Board, { key: 'b', id: 'b', active: b }))
  const event = (key, target = { tagName: 'BODY' }) => { const e = { key, target, preventDefault() { e.prevented = true } }; win.dispatch('keydown', e); return e }
  let view
  act(() => { view = TestRenderer.create(tree(true, false)) })
  try {
    assert.equal(event('F').prevented, true)
    assert.deepEqual(calls, [['a', 'flip']])
    event('ArrowRight'); event('f', { tagName: 'INPUT' }); overlay = true; event('f'); overlay = false
    visible = 'hidden'; event('f'); visible = 'visible'
    event('f', { tagName: 'DIV', closest: () => ({}) })
    assert.deepEqual(calls, [['a', 'flip'], ['a', 2]])
    act(() => view.update(tree(false, true)))
    event('f')
    assert.deepEqual(calls, [['a', 'flip'], ['a', 2], ['b', 'flip']])
  } finally { act(() => view.unmount()) }
  assert.equal(event('f').prevented, undefined)
})

test('Maharajah capture e2e1 is a Black goal, not stalemate; genuine stalemate and mate stay distinct', async () => {
  const code = readFileSync(new URL('../public/fairy/ffish.js', import.meta.url))
  const wasm = readFileSync(new URL('../public/fairy/ffish.wasm', import.meta.url))
  const ffish = await (await import(`data:text/javascript;base64,${code.toString('base64')}`)).default({ wasmBinary: wasm, locateFile: () => path.resolve('public/fairy/ffish.wasm') })
  const muat = buatPemuatJsx({ 'src/modul/permainan/bots.ts': {} })
  const { createRules } = muat('src/halaman/Variants/rules.ts')
  const { variantById } = muat('src/halaman/Variants/catalog.ts')
  const rules = createRules(ffish)
  const v = variantById('maharajah')
  assert.deepEqual(v.extinction, { piece: 'm', side: 'w' })
  const g = rules.gameAt(v, '4k3/8/8/8/8/8/4r3/4M3 b - - 0 1')
  try {
    assert.equal(g.end(), null)
    assert.ok(g.legalMoves().some((m) => m.uci === 'e2e1'))
    assert.equal(g.push('e2e1'), true)
    assert.deepEqual(g.end(), { result: '0-1', reason: 'goal' })
    assert.deepEqual(g.legalMoves(), [])
    g.undo()
    assert.equal(g.end(), null)
  } finally { g.dispose() }
  const stalemate = rules.gameAt(v, '8/8/8/8/8/r7/nnk4r/Mn6 w - - 0 1')
  const mate = rules.gameAt(v, '7k/8/5M2/8/8/8/8/8 b - - 0 1')
  try {
    assert.deepEqual(stalemate.end(), { result: '1/2-1/2', reason: 'stalemate' })
    assert.deepEqual(mate.end(), { result: '1-0', reason: 'checkmate' })
  } finally { stalemate.dispose(); mate.dispose() }
})

function reviewModule(getGame, parseVariantGame, loadRules = async () => ({})) {
  const screen = (name) => function Screen({ children, ...props }) { return React.createElement('div', { 'data-ui': name, ...props }, children) }
  return buatPemuatJsx({
    'src/modul/analisis/review/analyze.ts': { getGame },
    'src/halaman/Variants/rules.ts': { loadRules },
    'src/halaman/Variants/review.ts': { parseVariantGame },
    'src/halaman/Variants/catalog.ts': { variantById: (id) => id === 'gardner' ? { id, fairy: {} } : undefined },
    'src/halaman/Variants/fen.ts': { parsePosition: () => ({ width: 5, height: 5 }) },
    'src/halaman/Variants/material.ts': { variantMaterial: () => ({ byWhite: [], byBlack: [], diff: 0 }) },
    'src/halaman/Variants/VariantPositionBoard.tsx': { VariantPositionBoard: (props) => React.createElement('div', { 'data-ui': 'board', ...props }) },
    'src/modul/papan/permainan.js': { moveNumbering: () => ({ startNumber: 1, blackFirst: false }) },
    'src/modul/permainan/index.js': { playerName: (name) => name },
    'src/components/chess/permainan.js': {
      BoardLayout: ({ board, side }) => React.createElement('div', null, board, side), GameHeading: screen('heading'),
      GameSidePanel: ({ moves, nav }) => React.createElement('div', null, moves, nav), PlayerBar: () => null, sideBar: () => ({}), useBoardKeys() {},
      GameMoves: ({ sans, ply, onSelect }) => React.createElement('button', { 'data-ui': 'moves', onClick: () => onSelect(ply + 1) }, sans.join(',')),
      GameNav: ({ goto, flip }) => React.createElement('button', { 'data-ui': 'nav', onClick: flip, onDoubleClick: () => goto(0) }),
    },
    'src/components/ui/permainan.js': {
      BoardScreenSkeleton: () => React.createElement('div', { 'data-ui': 'loading' }),
      NotFound: ({ title, action }) => React.createElement('div', { 'data-ui': 'missing', title }, action),
      PageHeader: ({ title }) => React.createElement('div', { 'data-ui': 'header', title }),
      ErrorNotice: ({ text, onRetry }) => React.createElement('button', { 'data-ui': 'error', onClick: onRetry }, text),
    },
  }, { 'react-i18next': { useTranslation: () => ({ t: (key) => key }) } })('src/halaman/Variants/VariantReview.tsx').default
}

const savedRow = { id: 'saved', variant: 'gardner', source: 'local', white: 'White', black: 'Black', result: '1-0', moves: ['b2b3'], startFen: 'start', pgn: '' }
const parsed = { startFen: 'start', fens: ['start', 'end'], moves: [{ san: 'b3', uci: 'b2b3', from: 'b2', to: 'b3' }], headers: {}, over: null }

async function reviewAt(Component, id) {
  let view
  await act(async () => { view = TestRenderer.create(React.createElement(Component, { id: id ?? undefined })); await flush() })
  return view
}

test('review reads the saved row, replays moves, and provides an explicit missing-ID fallback', async () => {
  const calls = []
  const Component = reviewModule(async (id) => { calls.push(id); return id === 'saved' ? savedRow : undefined }, () => parsed)
  let view = await reviewAt(Component, 'saved')
  try {
    assert.deepEqual(calls, ['saved'])
    assert.equal(view.root.findByProps({ 'data-ui': 'board' }).props.fen, 'start')
    act(() => view.root.findByProps({ 'data-ui': 'moves' }).props.onClick())
    assert.equal(view.root.findByProps({ 'data-ui': 'board' }).props.fen, 'end')
    act(() => view.root.findByProps({ 'data-ui': 'nav' }).props.onClick())
    assert.equal(view.root.findByProps({ 'data-ui': 'board' }).props.orientation, 'b')
    act(() => view.unmount())
    view = await reviewAt(Component, 'missing')
    assert.equal(view.root.findByProps({ 'data-ui': 'missing' }).props.title, 'review.notFound')
    assert.equal(view.root.findByProps({ 'data-ui': 'missing' }).findByType('a').props.href, '#/variants')
    act(() => view.unmount())
    view = await reviewAt(Component, null)
    assert.equal(view.root.findByProps({ 'data-ui': 'missing' }).props.title, 'review.notFound')
  } finally { act(() => view.unmount()) }
})

test('review errors are visible and retryable instead of being treated as missing', async (t) => {
  let count = 0
  const errors = []
  const old = console.error
  console.error = (...args) => errors.push(args)
  t.after(() => { console.error = old })
  const Component = reviewModule(async () => { if (++count === 1) throw new Error('storage'); return savedRow }, () => parsed)
  const view = await reviewAt(Component, 'saved')
  try {
    assert.equal(view.root.findByProps({ 'data-ui': 'error' }).props.children, 'common.error')
    assert.equal(errors.length, 1)
    await act(async () => { view.root.findByProps({ 'data-ui': 'error' }).props.onClick(); await flush() })
    assert.equal(view.root.findByProps({ 'data-ui': 'board' }).props.fen, 'start')
    assert.equal(count, 2)
  } finally { act(() => view.unmount()) }
})

test('workspace forwards variant scope/visibility and play wires saved and missing review destinations', () => {
  const area = read('src/halaman/Analisa/komponen/areaKerja.jsx')
  const shell = read('src/halaman/Variants/LayarMaestro.jsx')
  const play = read('src/halaman/Variants/VariantPlay.tsx')
  assert.match(area, /<LayarVariants aktif=\{aktif\} tabId=\{tab\.id\} lokasi=\{tab\.lokasiVarian\} onNavigasi=\{navigasiVarian\}/)
  assert.match(area, /if \(isVariantRoute\(path\)\) setTampilan\(TAMPILAN_ANALISA\.VARIANTS\)/)
  assert.match(shell, /rute\.kind === "review" \? <VariantReview id=\{rute\.id\}/)
  assert.match(play, /nav\(id \? `\/review\/\$\{encodeURIComponent\(id\)\}` : '\/review'\)/)
  assert.match(play, /reviewFailed=\{saveFailed\}/)
  assert.match(play, /active: aktif/)
})
