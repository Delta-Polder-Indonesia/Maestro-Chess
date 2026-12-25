import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import test from 'node:test'
import React from 'react'
import TestRenderer from 'react-test-renderer'
import ts from 'typescript'
import { buatPemuatJsx } from './bantuImporJsx.mjs'

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
const exists = (path) => existsSync(new URL(`../${path}`, import.meta.url))
const json = (path) => JSON.parse(read(path))
const feature = 'src/halaman/Variants/'

function imports(path) {
  const source = ts.createSourceFile(path, read(path), ts.ScriptTarget.Latest, true)
  const found = []
  function visit(node) {
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier && ts.isStringLiteralLike(node.moduleSpecifier)) found.push(node.moduleSpecifier.text)
    ts.forEachChild(node, visit)
  }
  visit(source)
  return found
}

test('Variants keeps only its screens and variant domain; shared code has no feature dependency', () => {
  assert.equal(exists('src/maestro'), false)
  assert.equal(exists('src/modul/variasi'), false)
  assert.equal(exists('src/modul/koleksi/varian'), false)
  for (const name of ['Variants.jsx', 'LayarMaestro.jsx', 'VariantsHub.tsx', 'VariantSetup.tsx', 'VariantPlay.tsx', 'VariantBoard.tsx', 'VariantPositionBoard.tsx', 'catalog.ts', 'rules.ts', 'fen.ts', 'fairyEngine.ts', 'review.ts']) assert.ok(exists(feature + name), name)
  for (const name of ['src/components/chess/BoardLayout.tsx', 'src/components/chess/BotAvatar.tsx', 'src/components/ui/kit.ts', 'src/modul/papan/geometry.ts', 'src/modul/analisis/uci/types.ts', 'src/modul/koleksi/db.ts', 'src/modul/permainan/types.ts', 'src/modul/permainan/clone.ts', 'src/modul/analisis/kelemahan.ts', 'src/modul/sesi/pengaturanPermainan.ts']) assert.ok(exists(name), name)
  for (const dir of ['src/components/chess', 'src/modul/papan', 'src/modul/analisis', 'src/modul/koleksi', 'src/modul/permainan', 'src/modul/sesi']) {
    const files = readdirSync(new URL(`../${dir}`, import.meta.url), { withFileTypes: true }).filter((entry) => entry.isFile() && /\.(ts|tsx|js|jsx)$/.test(entry.name))
    for (const file of files) assert.ok(!imports(`${dir}/${file.name}`).some((ref) => ref.includes('/halaman/Variants')), `${dir}/${file.name}`)
  }
  assert.ok(!imports(feature + 'VariantSetup.tsx').some((ref) => ref.includes('TekaTeki')))
})

test('variant catalog and FEN keep dynamic board sizes and fairy piece mappings', () => {
  const muat = buatPemuatJsx({ 'src/modul/permainan/bots.ts': {} })
  const fen = muat(feature + 'fen.ts')
  const catalog = muat(feature + 'catalog.ts')
  assert.equal(catalog.VARIANTS.length, 18)
  assert.deepEqual(catalog.FAMILIES, ['mini', 'pieces', 'armies', 'rules'])
  const sizes = new Map(catalog.VARIANTS.map((v) => {
    const p = fen.parsePosition(v.fen)
    return [v.id, [p.width, p.height]]
  }))
  assert.deepEqual(sizes.get('microchess'), [4, 5])
  assert.deepEqual(sizes.get('gardner'), [5, 5])
  assert.deepEqual(sizes.get('petty'), [5, 6])
  assert.deepEqual(sizes.get('losalamos'), [6, 6])
  assert.deepEqual(sizes.get('capablanca'), [10, 8])
  assert.deepEqual(sizes.get('horde'), [8, 8])
  assert.deepEqual(fen.COMPOSITE.amazon, ['queen', 'knight'])
  assert.equal(fen.pieceNameKey('a', { a: 'amazon' }), 'variants.piece.amazon')
  assert.equal(fen.iconLetter('a', { a: 'amazon' }), 'q')
  assert.deepEqual(fen.toVariantMove('a7a8q'), { uci: 'a7a8q', from: 'a7', to: 'a8', promotion: 'q' })
  assert.equal(fen.toVariantMove('0000'), null)
})

test('translations keep all ten languages and the seven content overlays in the shared rack', () => {
  for (const lang of ['id', 'en', 'es', 'fr', 'it', 'ja', 'pl', 'pt', 'tr', 'zh']) {
    const data = json(`src/lib/terjemahan/${lang}/permainan.json`)
    assert.ok(data.variants && data.play && data.bots, lang)
  }
  for (const lang of ['id', 'fr', 'it', 'ja', 'pl', 'pt', 'zh']) assert.ok(json(`src/lib/terjemahan/${lang}/kontenPermainan.json`).bots, lang)
  assert.equal(json('src/lib/terjemahan/id/permainan.json').variants.title, 'Varian')
  assert.equal(json('src/lib/terjemahan/en/permainan.json').variants.title, 'Variants')
})

test('portraits and sprites live in public without replacing Maestro piece assets', () => {
  const portraits = readdirSync(new URL('../public/images/bots', import.meta.url))
  assert.equal(portraits.filter((name) => /\.(svg|webp)$/.test(name)).length, 75)
  assert.equal(portraits.filter((name) => name.endsWith('.png')).length, 30)
  for (const name of ['pip', 'lola', 'stockfish', 'rival-11']) for (const mood of ['happy', 'neutral', 'sad']) assert.ok(portraits.includes(`${name}-${mood}.${name === 'stockfish' ? 'webp' : 'svg'}`))
  const sets = ['staunty', 'fresca', 'tatiana', 'maestro', 'california', 'cardinal', 'gioco', 'bidak', 'cburnett']
  for (const set of sets) {
    assert.ok(exists(`public/bidak/${set}/LICENSE-sprite.md`), set)
    for (const color of ['w', 'b']) for (const piece of ['K', 'Q', 'R', 'B', 'N', 'P']) assert.ok(exists(`public/bidak/${set}/${color}${piece}-sprite.svg`), `${set}/${color}${piece}`)
  }
  for (const set of ['staunty', 'tatiana', 'maestro', 'california', 'cardinal', 'gioco', 'cburnett']) assert.notEqual(read(`public/bidak/${set}/wK.svg`), read(`public/bidak/${set}/wK-sprite.svg`), set)
  assert.ok(exists('public/bidak/bidak/raja-putih.svg'))
  assert.match(read('ATTRIBUTIONS'), /GPL-3\.0-or-later/)
  assert.match(read('ATTRIBUTIONS'), /open-chess/)
})

test('bot portraits and generated sprite CSS preserve static base paths', () => {
  const lama = process.env.NEXT_PUBLIC_BASE_PATH
  process.env.NEXT_PUBLIC_BASE_PATH = '/Maestro-Chess/'
  try {
    const ikon = new Proxy({}, { get: () => () => null })
    const muat = buatPemuatJsx({ 'src/components/chess/PlayerBar.tsx': { Avatar: () => null } }, { '@phosphor-icons/react': ikon })
    const { BotAvatar } = muat('src/components/chess/BotAvatar.tsx')
    const { act } = TestRenderer
    let view
    act(() => { view = TestRenderer.create(React.createElement(BotAvatar, { bot: { id: 'pip', name: 'Pip', hue: 95 }, mood: 'sad' })) })
    assert.equal(view.root.findByType('img').props.src, '/Maestro-Chess/images/bots/pip-sad.svg')
    act(() => view.update(React.createElement(BotAvatar, { bot: { id: 'pip', name: 'Pip', hue: 95 } })))
    assert.equal(view.root.findByType('img').props.src, '/Maestro-Chess/images/bots/FajarNugroho.png')
    act(() => view.update(React.createElement(BotAvatar, { bot: { id: 'stockfish', name: 'Stockfish', hue: 95 } })))
    assert.equal(view.root.findByType('img').props.src, '/Maestro-Chess/images/bots/Engine.png')
    act(() => view.update(React.createElement(BotAvatar, { bot: { id: 'stockfish', name: 'Stockfish', hue: 95 }, mood: 'happy' })))
    assert.equal(view.root.findByType('img').props.src, '/Maestro-Chess/images/bots/stockfish-happy.webp')
    act(() => view.unmount())
    const css = read('src/styles/bidak.generated.css')
    assert.match(css, /\.maestro-app\[data-pieces='staunty'\] \.cg-wrap :is\(piece, \.cg-piece\)\.king\.white/)
    assert.match(css, /url\('\.\.\/\.\.\/public\/bidak\/staunty\/wK-sprite\.svg'\)/)
    assert.match(css, /url\('\.\.\/\.\.\/public\/bidak\/bidak\/wK-sprite\.svg'\)/)
  } finally {
    if (lama === undefined) delete process.env.NEXT_PUBLIC_BASE_PATH
    else process.env.NEXT_PUBLIC_BASE_PATH = lama
  }
})

test('game settings no longer use legacy storage; live slots and databases keep their keys', () => {
  assert.doesNotMatch(read('src/modul/sesi/pengaturanPermainan.ts'), /oc-settings|patchVariants|useSettings/)
  assert.doesNotMatch(read('src/modul/sesi/jembatanPermainan.js'), /oc-settings|patchVariants|useSettings/)
  assert.match(read('src/modul/koleksi/liveGame.ts'), /oc-live-\$\{kind\}/)
  assert.match(read(feature + 'rival.ts'), /oc-variant-rival/)
  assert.match(read(feature + 'rival.ts'), /oc-variant-setup/)
  assert.match(read('src/modul/koleksi/db.ts'), /super\('open-chess'\)/)
  assert.match(read('src/modul/koleksi/repository/migrasi.js'), /maestro_chess_database_v1/)
})

test('the legacy Glicko adapter shares the core but keeps fractional RD and epoch behavior', () => {
  const { DEFAULT_GLICKO, idleRd, updateGlicko } = buatPemuatJsx()('src/modul/tekaTeki/glickoPermainan.ts')
  assert.deepEqual(DEFAULT_GLICKO, { rating: 1200, rd: 350, vol: 0.06 })
  assert.equal(idleRd({ rating: 1200, rd: 100, vol: 0.06, at: 0 }, 86_400_000), 100)
  assert.equal(idleRd({ rating: 1200, rd: 100, vol: 0.06, at: 86_400_000 }, 86_400_000), 100)
  const result = updateGlicko({ rating: 1500, rd: 200, vol: 0.06 }, 1400, 80, 1, 86_400_000)
  assert.deepEqual(result, { rating: 1563, rd: 176.39337489042833, vol: 0.05999873371781349, at: 86_400_000 })
})
