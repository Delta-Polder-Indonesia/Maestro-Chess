import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import React from 'react'
import TestRenderer from 'react-test-renderer'
import { indexedDB, IDBKeyRange } from 'fake-indexeddb'
import { storageMemori } from './bantuStorage.mjs'
import { buatPemuatJsx } from './bantuImporJsx.mjs'

const storage = storageMemori()
globalThis.localStorage = storage
globalThis.window = { indexedDB, setTimeout, clearTimeout }
globalThis.indexedDB = indexedDB
globalThis.IDBKeyRange = IDBKeyRange
const repo = await import('../src/modul/koleksi/repository/index.js')
const facade = await import('../src/modul/koleksi/database.js')
const { act } = TestRenderer
const flush = () => new Promise((resolve) => setImmediate(resolve))
const kosong = () => null

const FEN = {
  gardner: 'rnbqk/ppppp/5/PPPPP/RNBQK w - - 0 1',
  microchess: 'rbnk/p3/4/3P/RBNK w - - 0 1',
  petty: 'qkbnr/ppppp/5/5/PPPPP/QKBNR w - - 0 1',
  capablanca: 'rnabqkbcnr/pppppppppp/10/10/10/10/PPPPPPPPPP/RNABQKBCNR w KQkq - 0 1',
  threecheck: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 3+3 0 1',
}
const ENGINE = { threecheck: '3check' }
function game(id, variant = 'gardner', opsi = {}) {
  const fen = opsi.fen ?? FEN[variant]
  const moves = opsi.moves ?? []
  const result = opsi.result ?? '*'
  const pgn = opsi.pgn ?? `[Event "Variants test"]\n[Site "Open Chess"]\n[Date "2024.02.29"]\n[White "Alice"]\n[Black "Bob"]\n[Result "${result}"]\n[Variant "${ENGINE[variant] ?? variant}"]\n[SetUp "1"]\n[FEN "${fen}"]\n\n${result}\n`
  return { id, source: opsi.source ?? 'local', variant, startFen: fen, moves, sans: opsi.sans, pgn, white: 'Alice', black: 'Bob', result, date: opsi.date ?? 1700000000000, updatedAt: opsi.updatedAt ?? 1700000000001, ...(opsi.review ? { review: opsi.review } : {}), ...(opsi.termination ? { termination: opsi.termination } : {}), ...(opsi.timeControl ? { timeControl: opsi.timeControl } : {}) }
}

async function native(id) { return facade.ambilPartai(id) }

function browser() {
  const lamaDocument = globalThis.document
  globalThis.document = { querySelector: () => null }
  return () => { if (lamaDocument === undefined) delete globalThis.document; else globalThis.document = lamaDocument }
}

test('native Variants rows keep catalog metadata, board geometry, FEN counters and zero plies', async () => {
  for (const [id, variant, board, moves] of [
    ['db-gardner', 'gardner', { width: 5, height: 5 }, ['a2a3']],
    ['db-micro', 'microchess', { width: 4, height: 5 }, ['d2d3']],
    ['db-petty', 'petty', { width: 5, height: 6 }, []],
    ['db-capablanca', 'capablanca', { width: 10, height: 8 }, ['j2j4']],
    ['db-three', 'threecheck', { width: 8, height: 8 }, []],
  ]) {
    const input = game(id, variant, { moves, source: id === 'db-three' ? 'bot' : 'local', termination: 'resign' })
    const saved = await repo.simpanPartaiVarian(input)
    assert.equal(saved.id, id)
    assert.equal(saved.source, input.source)
    assert.equal(saved.variant, variant)
    assert.deepEqual(saved.moves, moves)
    assert.equal(saved.startFen, FEN[variant])
    const row = await native(id)
    assert.deepEqual(row.variant, { id: variant, engine: ENGINE[variant] ?? variant, name: ENGINE[variant] ?? variant, board })
    assert.equal(row.koleksiId, 'variants:local')
    assert.equal(row.plyCount, moves.length)
    assert.equal(row.timestamp, input.date)
    assert.equal(row.updatedAt, input.updatedAt)
    assert.ok(row.disimpanPada > 0)
    assert.equal(row.termination, 'resign')
  }
  const koleksi = (await facade.ambilSemuaKoleksi()).find((k) => k.id === 'variants:local')
  assert.equal(koleksi.label, 'Variants')
  assert.equal(koleksi.jumlahPartai, 5)
  assert.equal((await facade.ambilDaftarPartai({ koleksiId: 'variants:local' })).total, 5)
  assert.equal((await facade.ambilDaftarPartai({})).total, 5)
  assert.equal((await facade.ambilDaftarPartai({ cari: '3check' })).partai[0].id, 'db-three')
  assert.equal((await facade.ambilDaftarPartai({ cari: 'threecheck' })).partai[0].id, 'db-three')
})

test('native results, original PGN, UCI and review survive lightweight queries and export', async () => {
  const review = { depth: 9, accuracy: { white: 88, black: 77 }, moves: [{ san: 'a3', quality: 'best' }], curve: [50, 51], lines: [[], []] }
  const results = [['white', '1-0'], ['black', '0-1'], ['draw', '1/2-1/2'], ['unknown', '*']]
  for (const [i, [nativeResult, pgnResult]] of results.entries()) {
    const id = `db-result-${i}`
    const input = game(id, 'gardner', { result: pgnResult, moves: ['a2a3'], sans: ['a3'], review })
    const saved = await repo.simpanPartaiVarian(input)
    assert.equal(saved.result, pgnResult)
    const row = await native(id)
    assert.equal(row.result, nativeResult)
    assert.equal(row.resultPgn, pgnResult)
    assert.equal(row.pgn, input.pgn)
    assert.deepEqual(row.variantMoves, ['a2a3'])
    assert.deepEqual(row.variantSans, ['a3'])
    assert.deepEqual(row.review, review)
  }
  const ringan = await facade.ambilDaftarPartai({ koleksiId: 'variants:local', cari: 'db-result', sertakanPgn: false })
  assert.equal(ringan.total, 4)
  const metadata = await facade.ambilDaftarPartai({ koleksiId: 'variants:local', hasil: 'unknown', sertakanPgn: false })
  assert.ok(metadata.partai.some((p) => p.id === 'db-result-3'))
  assert.ok(metadata.partai.every((p) => !Object.hasOwn(p, 'pgn')))
  assert.deepEqual(metadata.partai.find((p) => p.id === 'db-result-3').variantMoves, ['a2a3'])
  assert.deepEqual(metadata.partai.find((p) => p.id === 'db-result-3').review, review)
  const exported = await facade.eksporPgnKoleksi({ koleksiId: 'variants:local', cari: 'Variants test', sertakanPgn: false })
  assert.ok(exported.includes('[Variant "gardner"]'))
  assert.ok(exported.includes('[Result "*"]'))
  assert.equal((await facade.hitungStatistikBasisData()).platformCounts.variants, 9)
})

test('native review updates do not replace metadata and revision follows committed writes', async () => {
  const id = 'db-review'
  const input = game(id, 'threecheck', { source: 'bot', moves: ['e2e4'], sans: ['e4'], timeControl: '300+3' })
  await repo.simpanPartaiVarian(input)
  const sebelum = facade.bacaRevisiBasis()
  const review = { depth: 12, accuracy: { white: 91, black: 82 }, moves: [], curve: [50], lines: [[]] }
  await repo.simpanReviewPartaiVarian({ ...(await repo.ambilPartaiVarian(id)), review })
  assert.equal(facade.bacaRevisiBasis(), sebelum + 1)
  const row = await native(id)
  assert.deepEqual(row.review, review)
  assert.ok(row.updatedAt > input.updatedAt)
  assert.equal(row.variant.engine, '3check')
  assert.equal(row.startFen, FEN.threecheck)
  assert.equal(row.timeClass, 'blitz')
  assert.equal(row.timeControl, '300+3')
  assert.equal(await facade.hapusPartai(id), true)
  assert.equal(await native(id), null)
})

test('native saves reject another legacy owner at the same ID', async () => {
  const id = 'variant:open-chess:save-collision'
  const first = { ...game(id, 'gardner'), legacyId: 'save-collision' }
  const second = { ...game(id, 'gardner', { result: '1-0' }), legacyId: id }
  await repo.simpanPartaiVarian(first)
  await assert.rejects(repo.simpanPartaiVarian(second))
  assert.equal((await native(id)).legacyId, first.legacyId)
  assert.equal((await native(id)).result, 'unknown')
  assert.equal(await facade.hapusPartai(id), true)
})

test('fallback localStorage succeeds only when persisted and memory-only writes reject', async () => {
  const id = 'db-fallback'
  const input = game(id, 'gardner', { moves: [] })
  window.indexedDB = undefined
  try {
    storage.gagalTulis = true
    await assert.rejects(repo.simpanPartaiVarian(input), /Penyimpanan Variants gagal/)
    assert.equal(await repo.ambilPartaiVarianNative(id), undefined)
    storage.gagalTulis = false
    const saved = await repo.simpanPartaiVarian(input)
    assert.equal(saved.id, id)
    assert.ok(JSON.parse(storage.getItem('maestro-analisa-db-snapshot-v2')).partai.some((p) => p.id === id))
    assert.equal((await repo.ambilPartaiVarianNative(id)).id, id)
  } finally { storage.gagalTulis = false; window.indexedDB = indexedDB }
  assert.equal((await repo.ambilPartaiVarianNative(id)).id, id)
  assert.equal((await native(id)).id, id)
})

test('bulk variant rows use the native collection and preserve encoded IDs', async () => {
  const id = ' spaced/id ? '
  const input = game(id, 'gardner')
  const hasil = await facade.simpanBanyakPartai([input])
  assert.equal(hasil.tersimpan, 1)
  const row = await native(id)
  assert.equal(row.id, id)
  assert.equal(row.koleksiId, 'variants:local')
  assert.equal(repo.idPartaiVarianLama(id), `variant:open-chess:${encodeURIComponent(id)}`)
  assert.equal(repo.idLamaPartaiVarian(repo.idPartaiVarianLama(id)), id)
  assert.equal(await facade.hapusPartai(id), true)
})

test('standard PGN import remains standard and facade stays at 18 exports', async () => {
  const pgn = '[Event "Standard"]\n[White "Std A"]\n[Black "Std B"]\n\n1. e4 e5 *'
  const hasil = await facade.imporPgnKeBasisData(pgn)
  assert.equal(hasil.tersimpan, 1)
  const daftar = await facade.ambilDaftarPartai({ koleksiId: 'impor:impor', cari: 'Standard' })
  assert.equal(daftar.total, 1)
  assert.equal(daftar.partai[0].variant, undefined)
  assert.equal(Object.keys(facade).length, 18)
})

test('games.ts routes variant saves native and leaves standard saves on Dexie', async () => {
  const calls = []
  const fakeDb = { games: { orderBy() { return { reverse() { return this }, filter() { return this }, toArray: async () => [] } } } }
  const muat = buatPemuatJsx({
    'src/modul/koleksi/db.ts': { db: fakeDb, put: async (table, row) => { calls.push(['dexie', table, row]); return row } },
    'src/modul/papan/util.ts': { uid: () => 'new-variant' },
    'src/modul/analisis/openings.ts': { latestOpening: async () => null },
    'src/modul/koleksi/stamp.ts': { stamp: () => 99 },
    'src/modul/koleksi/repository/partaiVarian.js': { simpanPartaiVarian: async (row) => { calls.push(['native', row]); return row }, daftarPartaiVarianNative: async () => [], bacaJurnalMigrasiVarian: async () => [], idPartaiVarianLama: (id) => `variant:open-chess:${encodeURIComponent(id)}` },
  }, { 'dexie-react-hooks': { useLiveQuery: () => undefined } })
  const { saveGame } = muat('src/modul/koleksi/games.ts')
  await saveGame({ source: 'local', white: 'A', black: 'B', result: '1-0', variant: { id: 'threecheck', name: '3check', startFen: FEN.threecheck, moves: ['e2e4'], sans: ['e4'] } })
  assert.equal(calls[0][0], 'native')
  assert.equal(calls[0][1].id, 'new-variant')
  assert.equal(calls[0][1].variant.id, 'threecheck')
  assert.equal(calls[0][1].variant.name, '3check')
  assert.ok(calls[0][1].pgn.includes('3+3'))
  const Chess = (await import('chess.js')).Chess
  await saveGame({ source: 'bot', white: 'A', black: 'B', result: '1-0', chess: new Chess() })
  assert.equal(calls[1][0], 'dexie')
  assert.equal(calls[1][1], 'games')
})

test('games merge deduplicates only proven identities and keeps colliding legacy rows visible', async () => {
  const foo = { id: 'foo', variant: 'gardner', date: 1 }
  const raw = { id: 'variant:open-chess:foo', variant: 'gardner', date: 2 }
  const nativeFoo = { id: 'variant:open-chess:foo', legacyId: 'foo', variant: 'gardner', date: 3 }
  const nativeRaw = { id: 'variant:open-chess:variant%3Aopen-chess%3Afoo', legacyId: raw.id, variant: 'gardner', date: 4 }
  let nativeRows = [nativeFoo]
  let jurnal = []
  let legacyRows = [foo, raw]
  const fakeDb = { games: { orderBy() { return { reverse() { return this }, filter() { return this }, toArray: async () => legacyRows } } } }
  const muat = buatPemuatJsx({
    'src/modul/koleksi/db.ts': { db: fakeDb, put: async () => {} },
    'src/modul/papan/util.ts': {},
    'src/modul/analisis/openings.ts': {},
    'src/modul/permainan/pgn.ts': {},
    'src/modul/koleksi/stamp.ts': {},
    'src/modul/koleksi/repository/partaiVarian.js': { simpanPartaiVarian: async () => {}, daftarPartaiVarianNative: async () => nativeRows, bacaJurnalMigrasiVarian: async () => jurnal, idTargetMigrasiVarian: (id) => `variant:open-chess:${encodeURIComponent(id)}` },
  }, { 'dexie-react-hooks': { useLiveQuery: () => undefined } })
  const { recentGames } = muat('src/modul/koleksi/games.ts')
  let rows = await recentGames(20)
  assert.deepEqual(rows.map((row) => [row.id, row.legacyId]), [[nativeFoo.id, foo.id], [nativeRaw.id, raw.id]])
  nativeRows = [nativeFoo, nativeRaw]
  rows = await recentGames(20)
  assert.deepEqual(rows.map((row) => row.id), [nativeRaw.id, nativeFoo.id])
  nativeRows = [{ ...nativeFoo, legacyId: undefined, fingerprint: 'proof' }]
  jurnal = [{ id: foo.id, legacyId: foo.id, targetId: nativeFoo.id, fingerprint: 'proof', status: 'selesai' }]
  rows = await recentGames(20)
  assert.deepEqual(rows.map((row) => row.id), [nativeFoo.id, nativeRaw.id])
  jurnal = [{ id: raw.id, legacyId: raw.id, targetId: nativeRaw.id, fingerprint: 'proof', status: 'terhapus' }]
  rows = await recentGames(20)
  assert.deepEqual(rows.map((row) => row.id), [nativeFoo.id, foo.id])
  legacyRows = [foo, raw, { id: nativeRaw.id, variant: 'gardner', date: 5 }]
  jurnal = []
  rows = await recentGames(20)
  assert.ok(rows.some((row) => row.legacyId === raw.id && row.id.startsWith('variant:open-chess:__maestro-legacy__:')))
})

test('softDelete resolves explicit raw aliases without deleting another native owner', async () => {
  const raw = 'variant:open-chess:soft'
  const fooTarget = raw
  const rawTarget = 'variant:open-chess:variant%3Aopen-chess%3Asoft'
  const calls = []
  const gameTable = { get: async (id) => id === 'legacy-only' ? { id, variant: 'gardner' } : id === 'standard' ? { id, pgn: '1. e4 *' } : undefined, put: async (row) => { calls.push(['put', row]) } }
  class FakeDexie {
    constructor() { this.games = gameTable }
    version() { return { stores() {} } }
    transaction(_mode, _table, aksi) { return aksi() }
  }
  const muat = buatPemuatJsx({
    'src/modul/koleksi/stamp.ts': { stamp: () => 9 },
    'src/modul/koleksi/repository/partaiVarian.js': { ambilPartaiVarianNative: async (id, opsi) => { calls.push(['native', id, opsi?.mentah ?? false]); return id === raw && opsi?.mentah ? { id: rawTarget } : id === 'soft' ? { id: fooTarget } : undefined }, simpanPartaiVarian: async () => {} },
    'src/modul/koleksi/repository/partai.js': { hapusPartai: async (id) => { calls.push(['hapus', id]); return true } },
  }, { dexie: { default: FakeDexie } })
  const { db, softDelete } = muat('src/modul/koleksi/db.ts')
  db.games = gameTable
  await softDelete('games', raw, { mentah: true })
  await softDelete('games', 'soft')
  await softDelete('games', 'legacy-only')
  await softDelete('games', 'standard')
  assert.deepEqual(calls, [['native', raw, true], ['hapus', rawTarget], ['native', 'soft', false], ['hapus', fooTarget], ['native', 'legacy-only', false], ['native', 'standard', false], ['put', { id: 'standard', updatedAt: 9, deleted: true }]])
})

test('getGame prefers native, respects tombstones and reads canonical legacy IDs without Dexie', async () => {
  const calls = []
  const native = { id: 'native', variant: 'gardner' }
  const legacy = { id: 'old', variant: 'gardner' }
  const standard = { id: 'standard', pgn: '1. e4 *' }
  const muat = buatPemuatJsx({
    'src/modul/analisis/uci/engine.ts': { sharedEngine: () => ({}) },
    'src/modul/analisis/review/positionEval.ts': {},
    'src/modul/analisis/review/classify.ts': {},
    'src/modul/analisis/openings.ts': {},
    'src/modul/koleksi/db.ts': { db: { games: { get: async (id) => { calls.push(['dexie', id]); return id === 'standard' ? standard : undefined } } }, put: async () => {} },
    'src/modul/koleksi/repository/partaiVarian.js': { AWALAN_ID_VARIAN_LAMA: 'variant:open-chess:', ambilPartaiVarianNative: async (id) => id === 'native' ? native : undefined, bacaJurnalMigrasiVarian: async (id) => id === 'deleted' ? { deleted: true } : null, bacaPartaiVarianLama: async (id) => { calls.push(['legacy', id]); return id === 'variant:open-chess:old' ? legacy : id === 'variant:open-chess:deleted' ? { id: 'deleted', variant: 'gardner' } : undefined }, simpanReviewPartaiVarian: async () => {} },
    'src/modul/analisis/review/partial.ts': {},
    'src/modul/papan/util.ts': {},
  })
  const { getGame } = muat('src/modul/analisis/review/analyze.ts')
  assert.equal(await getGame('native'), native)
  assert.equal(await getGame('variant:open-chess:old'), legacy)
  assert.equal(await getGame('variant:open-chess:deleted'), undefined)
  assert.equal(await getGame('standard'), standard)
  assert.deepEqual(calls, [['legacy', 'variant:open-chess:old'], ['legacy', 'variant:open-chess:deleted'], ['dexie', 'standard']])
})

test('Database previews opt-in and routes variant rows to review without standard PGN analysis', async (t) => {
  const restore = browser(); t.after(restore)
  const calls = []
  const wrapper = ({ children }) => React.createElement(React.Fragment, null, children)
  const muat = buatPemuatJsx({
    'src/components/ui/index.js': { PanelLayar: wrapper },
    'src/components/ui/Notifikasi.jsx': { default: kosong },
    'src/components/koleksi/index.js': { StatusPemulihan: kosong },
    'src/components/svg/index.js': { Back: kosong, IkonJelajahi: kosong },
    'src/components/ui/tooltip.jsx': { TooltipLabel: wrapper },
    'src/lib/i18n.jsx': { useI18n: () => ({ t: (k) => k === 'variants.v.gardner.name' ? 'Gardner' : k, bahasa: 'id' }) },
    'src/lib/clipboard.js': { salinTeks: async () => true },
    'src/modul/koleksi/database.js': { bacaRevisiBasis: () => 0, langgananRevisi: () => () => {}, ambilSemuaKoleksi: async () => [], hitungStatistikBasisData: async () => ({}), ambilDaftarPartai: async () => ({ partai: [], total: 0 }), hitungStatistikKoleksiRingan: async () => ({}), pastikanKoleksi: async () => null, ambilPartai: async () => { throw new Error('must not read PGN for variant') } },
    'src/modul/koleksi/index.js': { cobaBacaDaftarAkun: () => ({ berhasil: true, daftar: [] }) },
    'src/modul/koleksi/repository/partaiVarian.js': { statusMigrasiVarian: async () => ({ status: 'belum' }), pratinjauMigrasiVarian: async () => { calls.push('preview'); return [{ id: 'old', variant: 'gardner', status: 'siap' }] }, imporPartaiVarianLama: async (opsi) => { calls.push(['import', opsi]); return { status: 'selesai', tersimpan: 1, sudah: 0, gagal: 0 } } },
    'src/halaman/Database/komponen/formatDatabase.js': { BARIS_PER_HALAMAN: 20 },
    'src/halaman/Database/komponen/toolbarTabel.jsx': { default: kosong },
    'src/halaman/Database/komponen/kolomKoleksi.jsx': { default: kosong },
    'src/halaman/Database/komponen/panelRingkasanDatabase.jsx': { default: (props) => React.createElement('button', { 'data-uji': 'review', onClick: () => props.tanganiAnalisa({ id: 'native', variant: { id: 'gardner' } }) }) },
    'src/halaman/Database/komponen/ToolbarJelajahi.jsx': { default: kosong },
    'src/halaman/Database/komponen/panelTabelData.jsx': { default: kosong },
    'src/halaman/Database/komponen/dialogDatabase.jsx': { default: kosong },
  })
  const Database = muat('src/halaman/Database/Database.jsx').default
  let view
  await act(async () => { view = TestRenderer.create(React.createElement(Database, { aktif: true, onAnalisa: () => calls.push('standard'), onTinjauVarian: (id) => calls.push(['review', id]), onTutup() {} })); await flush() })
  await act(async () => { view.root.findByProps({ 'data-uji': 'database-impor-varian' }).props.onClick(); await flush() })
  assert.ok(calls.includes('preview'))
  assert.equal(view.root.findByProps({ 'data-uji': 'database-pratinjau-varian' }).findAllByType('li').length, 1)
  await act(async () => { view.root.findByProps({ 'data-uji': 'database-mulai-impor-varian' }).props.onClick(); await flush() })
  assert.deepEqual(calls.find((c) => Array.isArray(c) && c[0] === 'import'), ['import', { ids: ['old'] }])
  await act(async () => { view.root.findByProps({ 'data-uji': 'review' }).props.onClick(); await flush() })
  assert.deepEqual(calls.find((c) => Array.isArray(c) && c[0] === 'review'), ['review', 'native'])
  assert.ok(!calls.includes('standard'))
  act(() => view.unmount())
})

test('variant indicator and ID/EN labels use the existing translation keys', async () => {
  const id = JSON.parse(readFileSync(new URL('../src/lib/terjemahan/id/permainan.json', import.meta.url), 'utf8'))
  const en = JSON.parse(readFileSync(new URL('../src/lib/terjemahan/en/permainan.json', import.meta.url), 'utf8'))
  assert.equal(id.variants.v.threecheck.name, 'Tiga skak')
  assert.equal(en.variants.v.threecheck.name, 'Three-check')
  const source = readFileSync(new URL('../src/halaman/Database/komponen/tabelPartai.jsx', import.meta.url), 'utf8')
  assert.match(source, /variants\.v\.\$\{id\}\.name/)
  const { analisa: idAnalisa } = await import('../src/lib/terjemahan/id/analisa.js')
  const { analisa: enAnalisa } = await import('../src/lib/terjemahan/en/analisa.js')
  assert.ok(idAnalisa.basisData.imporVarianAlasan.idAmbigu)
  assert.ok(idAnalisa.basisData.imporVarianAlasan.nativeBerbeda)
  assert.ok(enAnalisa.basisData.imporVarianAlasan.idAmbigu)
  assert.ok(enAnalisa.basisData.imporVarianAlasan.nativeBerbeda)
  const { statusHasil } = await import('../src/halaman/Database/komponen/formatDatabase.js')
  assert.equal(statusHasil({ variant: { id: 'gardner' }, result: 'white', whiteName: 'White' }, 'local'), 'win')
  assert.equal(statusHasil({ variant: { id: 'gardner' }, result: 'black', blackName: 'Black' }, 'local'), 'loss')
  assert.equal(statusHasil({ variant: { id: 'gardner' }, result: 'unknown' }, 'local'), 'unknown')
})
