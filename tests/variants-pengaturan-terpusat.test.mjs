import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'
import React from 'react'
import TestRenderer from 'react-test-renderer'
import { DAFTAR_SET_BIDAK, idSetBidak, urlBidak } from '../src/components/chess/setBidak.js'
import { SUARA } from '../src/lib/suara.js'
import { buatPemuatJsx } from './bantuImporJsx.mjs'

const { act } = TestRenderer
const flush = () => new Promise((resolve) => setImmediate(resolve))
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
const noop = () => {}

function config(overrides = {}) {
  return {
    theme: ['dark'], boardTheme: [0], pieceSet: ['cburnett'], coordinates: ['edge'], showLegalMoves: [true],
    animateMoves: [true], autoPromote: [false], boardSounds: [true], volume: [100], soundCollection: ['standard'],
    haptics: [true], moveHighlight: [true], eraseArrowsOnClick: [true], animationSpeed: ['normal'],
    assist: [{ eval: false, threats: false, suggest: false, feedback: true, engine: false }, noop], reviewDepth: [14, noop],
    ...overrides,
  }
}

function shellModule() {
  const ConfigContext = React.createContext(null)
  const bahasa = { nilai: 'id', calls: [] }
  const audio = []
  const screen = () => null
  const muat = buatPemuatJsx({
    'src/modul/sesi/preferensi.js': { ConfigContext, boardThemes: [{ kunci: 'hijau', white: '#fff', black: '#000', highlight: '#0f0' }, { kunci: 'cokelat', white: '#eee', black: '#111', highlight: '#0f1' }] },
    'src/lib/i18n.jsx': { useI18n: () => ({ bahasa: bahasa.nilai }) },
    'src/lib/terjemahan/i18nPermainan.ts': { i18nReady: Promise.resolve(), applyLanguage(lang) { bahasa.calls.push(lang); return Promise.resolve() } },
    'src/lib/suaraPermainan.ts': { GameSoundProvider: ({ children }) => children, sinkronSuara: (nilai) => audio.push(nilai) },
    'src/components/ui/permainan.js': { NotFound: screen, Toaster: screen },
    'src/halaman/Variants/VariantsHub.tsx': { default: screen },
    'src/halaman/Variants/VariantSetup.tsx': { default: screen },
    'src/halaman/Variants/VariantPlay.tsx': { default: screen },
    'src/halaman/Variants/VariantReview.tsx': { default: screen },
    'src/styles/permainan.generated.css': {}, 'src/styles/bidak.generated.css': {},
  })
  return { Shell: muat('src/halaman/Variants/LayarMaestro.jsx').default, ConfigContext, bahasa, audio }
}

function shellTree(mod, value) {
  return React.createElement(mod.ConfigContext.Provider, { value }, React.createElement(mod.Shell, { aktif: false, tabId: 'uji' }))
}

const wrapper = (view) => view.root.find((n) => n.type === 'div' && n.props.className === 'maestro-app h-full min-h-0')

test('gear Variants membuka Pengaturan Maestro dan bantuan memakai kontrol terpisah', () => {
  const play = read('src/halaman/Variants/VariantPlay.tsx');
  const area = read('src/halaman/Analisa/komponen/areaKerja.jsx');
  assert.match(play, /data-uji="varian-pengaturan"/);
  assert.match(play, /aria-label=\{t\('common\.settings'\)\}/);
  assert.match(play, /data-uji="varian-bantuan"/);
  assert.match(play, /aria-label=\{t\('play\.assist'\)\}/);
  assert.match(play, /onClick=\{\(\) => setAssistOpen\(true\)\}/);
  assert.match(play, /returnFocus=\{\(\) => bantuanRef\.current\}/);
  assert.match(play, /<TombolPengaturan onClick=\{onPengaturan\}/);
  assert.match(play, /twoPlayers && <TombolPengaturan/);
  assert.match(area, /onPengaturan=\{\(\) => \{ if \(masihAktif\(\)\) setTampilan\(TAMPILAN_ANALISA\.PENGATURAN\); \}\}/);
});

test('runtime Variants tidak memuat, membaca, menulis atau memproyeksikan oc-settings', () => {
  const paths = [
    'src/halaman/Variants/LayarMaestro.jsx', 'src/modul/sesi/jembatanPermainan.js', 'src/modul/sesi/permainan.ts',
    'src/modul/sesi/pengaturanPermainan.ts', 'src/lib/terjemahan/i18nPermainan.ts', 'src/lib/suaraPermainan.ts',
    'src/components/chess/AssistToggles.tsx', 'src/components/chess/useBoardPrefs.ts', 'src/components/chess/SetupLayout.tsx',
    'src/components/chess/BotGrid.tsx', 'src/components/chess/ReplaceSaved.tsx', 'src/halaman/Variants/ResumeCard.tsx',
    'src/halaman/Variants/VariantPlay.tsx', 'src/halaman/Variants/useVariantAssist.ts', 'src/modul/analisis/useAssist.ts',
  ]
  for (const path of paths) assert.doesNotMatch(read(path), /\boc-settings\b|\bpatchVariants\b|\buseSettings\b|zustand\/middleware/, path)
})

test('shell memakai ID set kanonis, tema dan bahasa provider tanpa store; audio mengikuti context', async () => {
  const mod = shellModule()
  let view
  await act(async () => { view = TestRenderer.create(shellTree(mod, config())); await flush() })
  try {
    assert.equal(wrapper(view).props.lang, 'id')
    assert.equal(wrapper(view).props['data-pieces'], 'cburnett')
    assert.deepEqual(mod.audio.at(-1), { sound: true, volume: 100, collection: 'standard' })
    for (const set of DAFTAR_SET_BIDAK) {
      await act(async () => { view.update(shellTree(mod, config({ pieceSet: [set.id], boardTheme: [1] }))); await flush() })
      assert.equal(wrapper(view).props['data-pieces'], set.id, set.id)
      assert.equal(wrapper(view).props['data-board'], 'cokelat')
      assert.deepEqual(wrapper(view).props.style, { '--sq-light': '#eee', '--sq-dark': '#111', '--sq-last': '#0f1' })
    }
    mod.bahasa.nilai = 'en'
    await act(async () => { view.update(shellTree(mod, config({ boardSounds: [false], volume: [37], soundCollection: ['piano'] }))); await flush() })
    assert.equal(wrapper(view).props.lang, 'en')
    assert.equal(mod.bahasa.calls.at(-1), 'en')
    assert.deepEqual(mod.audio.at(-1), { sound: false, volume: 37, collection: 'piano' })
  } finally { act(() => view.unmount()) }
})

test('semua 53 set memiliki selector dan aset untuk 12 bidak; komposit Capablanca tidak jatuh ke CBurnett', () => {
  assert.equal(DAFTAR_SET_BIDAK.length, 53)
  const css = read('src/styles/bidak.generated.css')
  const sprites = new Set(['staunty', 'tatiana', 'maestro', 'california', 'cardinal', 'gioco', 'bidak', 'cburnett'])
  for (const { id } of DAFTAR_SET_BIDAK) {
    assert.equal(idSetBidak(id), id)
    for (const color of ['w', 'b']) for (const [role, letter] of [['pawn', 'P'], ['knight', 'N'], ['bishop', 'B'], ['rook', 'R'], ['queen', 'Q'], ['king', 'K']]) {
      const selector = `.maestro-app[data-pieces='${id}'] .cg-wrap :is(piece, .cg-piece).${role}.${color === 'w' ? 'white' : 'black'}`
      assert.ok(css.includes(selector), `${id}: ${selector}`)
      const url = urlBidak(id, color === 'w' ? letter : letter.toLowerCase())
      assert.ok(existsSync(`public${url}`), `${id}: ${url}`)
      const sprite = sprites.has(id) ? `public/bidak/${id}/${color}${letter}-sprite.svg` : `public${url}`
      assert.ok(existsSync(sprite), `${id}: ${sprite}`)
      const rule = css.slice(css.indexOf(selector), css.indexOf('}', css.indexOf(selector)) + 1)
      assert.ok(rule.includes(sprite.replace(/^public/, '../../public')), `${id}: ${rule}`)
    }
  }
})

function boardModule(coords) {
  return buatPemuatJsx({
    'src/components/chess/PromotionPicker.tsx': { PromotionPicker: () => null },
    'src/components/chess/OutcomeMarks.tsx': { OutcomeMarks: () => null },
    'src/components/chess/QualityIcon.tsx': { QualityBadge: () => null },
    'src/components/chess/useBoardPrefs.ts': { useBoardPrefs: () => ({ coords, showDests: true, animation: false, autoQueen: false }) },
  }, { 'react-i18next': { useTranslation: () => ({ t: (key) => key }) }, '@lichess-org/chessground/state': { defaults: () => ({ drawable: { brushes: {} } }) } })
}

function coordinateNodes(board) {
  return board.root.findByProps({ className: 'vboard' }).findAll((n) => n.type === 'span' && n.props.className?.includes('vcoord'))
}

test('koordinat no/edge/all dan komposit Capablanca memakai aturan papan tanpa mengubah pratinjau', () => {
  const fen = 'rnabqkbcnr/pppppppppp/10/10/10/10/PPPPPPPPPP/RNABQKBCNR w KQkq - 0 1'
  for (const mode of ['no', 'edge', 'all']) {
    const muat = boardModule(mode)
    const { VariantBoard } = muat('src/halaman/Variants/VariantBoard.tsx')
    const position = muat('src/halaman/Variants/fen.ts').parsePosition(fen)
    let view
    act(() => { view = TestRenderer.create(React.createElement(VariantBoard, { position, fairy: { a: 'archbishop', c: 'chancellor' } })) })
    try {
      const board = view.root.findByProps({ className: 'vboard' })
      const guides = coordinateNodes(view)
      assert.equal(guides.length, mode === 'no' ? 0 : mode === 'edge' ? 18 : 160)
      if (mode === 'edge') {
        assert.deepEqual(board.findByProps({ 'data-sq': 'a1' }).findAll((n) => n.type === 'span' && n.props.className?.includes('vcoord')).map((n) => n.children[0]), ['1', 'a'])
        assert.equal(board.findByProps({ 'data-sq': 'b2' }).findAll((n) => n.type === 'span' && n.props.className?.includes('vcoord')).length, 0)
      }
      const sprites = (sq) => board.findByProps({ 'data-sq': sq }).findAll((n) => n.type === 'span' && n.props.className?.includes('cg-piece')).map((n) => n.props.className)
      assert.deepEqual(sprites('c1'), ['cg-piece bishop white', 'cg-piece knight white'])
      assert.deepEqual(sprites('h1'), ['cg-piece rook white', 'cg-piece knight white'])
      assert.deepEqual(sprites('c8'), ['cg-piece bishop black', 'cg-piece knight black'])
      assert.deepEqual(sprites('h8'), ['cg-piece rook black', 'cg-piece knight black'])
      act(() => view.update(React.createElement(VariantBoard, { position, fairy: { a: 'archbishop', c: 'chancellor' }, orientation: 'b' })))
      if (mode === 'edge') {
        const black = view.root.findByProps({ className: 'vboard' })
        assert.deepEqual(black.findByProps({ 'data-sq': 'j8' }).findAll((n) => n.type === 'span' && n.props.className?.includes('vcoord')).map((n) => n.children[0]), ['8', 'j'])
      }
      act(() => view.update(React.createElement(VariantBoard, { position, preview: true })))
      assert.equal(coordinateNodes(view).length, 0)
    } finally { act(() => view.unmount()) }
  }
})

function audioModule() {
  const calls = []
  const muat = buatPemuatJsx({
    'src/lib/suara.js': { SUARA, mainkanSuara: (name, options) => calls.push([name, options]), aturSuaraAktif: noop, aturVolumePengguna: noop, aturKoleksiPengguna: noop, bacaKoleksiPengguna: () => 'standard', panaskanSuara: noop },
  }, { '@capacitor/core': { Capacitor: { isNativePlatform: () => false } }, '@capacitor/haptics': { Haptics: {}, ImpactStyle: {} } })
  return { ...muat('src/lib/suaraPermainan.ts'), calls }
}

test('bantuan Variants memakai ConfigContext, tersimpan di namespace Maestro dan memvalidasi bawaan', async (t) => {
  const old = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const data = new Map([
    ['maestro-analisa-assist', '{"eval":true,"feedback":false,"engine":"yes","asing":true}'],
    ['maestro-analisa-reviewDepth', '18'], ['maestro-analisa-haptics', '0'],
  ])
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, String(value)) } })
  t.after(() => { if (old) Object.defineProperty(globalThis, 'localStorage', old); else delete globalThis.localStorage })
  const muat = buatPemuatJsx()
  const Provider = muat('src/modul/sesi/ConfigContextProvider.jsx').default
  const { useGameAssist, useReviewDepth } = muat('src/modul/sesi/pengaturanPermainan.ts')
  let state
  function Probe() { state = { assist: useGameAssist(), depth: useReviewDepth() }; return null }
  let view
  await act(async () => { view = TestRenderer.create(React.createElement(Provider, null, React.createElement(Probe))); await flush() })
  try {
    assert.deepEqual(state.assist[0], { eval: true, threats: false, suggest: false, feedback: false, engine: false })
    assert.equal(state.depth, 18)
    act(() => state.assist[1]({ ...state.assist[0], suggest: true }))
    assert.equal(state.assist[0].suggest, true)
    assert.deepEqual(JSON.parse(data.get('maestro-analisa-assist')), { eval: true, threats: false, suggest: true, feedback: false, engine: false })
    assert.equal(data.has('oc-settings'), false)
  } finally { act(() => view.unmount()) }
  data.set('maestro-analisa-assist', 'rusak')
  data.set('maestro-analisa-reviewDepth', '99')
  await act(async () => { view = TestRenderer.create(React.createElement(Provider, null, React.createElement(Probe))); await flush() })
  try {
    assert.deepEqual(state.assist[0], { eval: false, threats: false, suggest: false, feedback: true, engine: false })
    assert.equal(state.depth, 20)
  } finally { act(() => view.unmount()) }
})

test('bahasa ID/EN mengikuti bot, obrolan yang sedang tampil dan panel setup', () => {
  const muat = buatPemuatJsx({ 'src/lib/terjemahan/id/kontenPermainan.json': { default: JSON.parse(read('src/lib/terjemahan/id/kontenPermainan.json')) } })
  const { BOTS } = muat('src/modul/permainan/bots.ts')
  const { POOLS, botLine } = muat('src/modul/permainan/botChat.ts')
  const { localize, localizeList } = muat('src/lib/terjemahan/kontenPermainan.ts')
  const { useBotChat } = muat('src/components/chess/useBotChat.ts')
  const ivan = BOTS.find((bot) => bot.id === 'ivan')
  assert.equal(localizeList(ivan.says.greet, 'id', 'bots.ivan.says.greet')[0], 'Bertahan? Itu untuk orang yang tidak bisa menyerang.')
  assert.equal(localizeList(ivan.says.greet, 'en', 'bots.ivan.says.greet')[0], 'Defend? That’s for people who can’t attack.')
  assert.equal(localize(ivan.bio, 'id', 'bots.ivan.bio'), 'Penyerang sejak lahir: kalau ada pengorbanan, dia akan mencobanya.')
  for (const bot of BOTS.filter((bot) => !bot.challenge)) {
    assert.notEqual(localize(bot.bio, 'id', `bots.${bot.id}.bio`), bot.bio.en, bot.id)
    for (const event of Object.keys(bot.says ?? {})) assert.notEqual(botLine(bot, event, 'id', 0), botLine(bot, event, 'en', 0), `${bot.id}.${event}`)
  }
  for (const style of Object.keys(POOLS)) for (const event of Object.keys(POOLS[style])) {
    const path = `chat.${style}.${event}`
    const id = localizeList(POOLS[style][event], 'id', path)
    const en = localizeList(POOLS[style][event], 'en', path)
    assert.equal(id.length, en.length, path)
    assert.notEqual(id[0], en[0], path)
  }
  let state
  function Probe({ lang }) { state = useBotChat(ivan, lang); return null }
  let view
  act(() => { view = TestRenderer.create(React.createElement(Probe, { lang: 'id' })) })
  try {
    act(() => state.speak('win'))
    const key = state.chat.key
    assert.equal(state.chat.text, 'Selalu menyerang! Lihat akhir permainan tadi?')
    act(() => view.update(React.createElement(Probe, { lang: 'en' })))
    assert.equal(state.chat.key, key)
    assert.equal(state.chat.text, 'Always attack! Did you see that finish?')
    act(() => state.reset())
    assert.equal(state.chat, null, 'a new game must not show the previous game’s line')
    act(() => state.speak('win'))
    assert.ok(state.chat.text)
  } finally { act(() => view.unmount()) }
  const id = JSON.parse(read('src/lib/terjemahan/id/permainan.json'))
  const en = JSON.parse(read('src/lib/terjemahan/en/permainan.json'))
  assert.equal(id.play.playBots, 'Main melawan bot')
  assert.equal(en.play.playBots, 'Play Bots')
})

test('audio aktif sekali, tab tersembunyi tidak memutar atau menyalakan pending, dan tab kembali tetap memutar', () => {
  const mod = audioModule()
  assert.equal(typeof mod.GameSoundProvider, 'function')
  let play
  function Probe() { play = mod.useGameSound(); return null }
  const tree = (aktif) => React.createElement(mod.GameSoundProvider, { aktif, haptics: true }, React.createElement(Probe))
  let view
  act(() => { view = TestRenderer.create(tree(false)) })
  try {
    act(() => play('start'))
    assert.deepEqual(mod.calls, [])
    act(() => view.update(tree(true)))
    act(() => play('start'))
    assert.equal(mod.calls.length, 1)
    assert.equal(mod.calls[0][0], 'game-start')
    const boleh = mod.calls[0][1]?.boleh
    assert.equal(boleh(), true)
    act(() => view.update(tree(false)))
    assert.equal(boleh(), false)
    act(() => play('move'))
    assert.equal(mod.calls.length, 1)
    act(() => view.update(tree(true)))
    act(() => play('move'))
    assert.equal(mod.calls.length, 2)
    assert.equal(mod.calls[1][0], 'move-self')
    assert.equal(mod.calls[1][1].boleh(), true)
  } finally { act(() => view.unmount()) }
})
