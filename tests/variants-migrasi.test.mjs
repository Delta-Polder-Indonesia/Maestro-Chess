import assert from 'node:assert/strict'
import test from 'node:test'
import { indexedDB, IDBDatabase, IDBKeyRange, IDBObjectStore } from 'fake-indexeddb'
import { storageMemori } from './bantuStorage.mjs'

const storage = storageMemori()
globalThis.localStorage = storage
globalThis.window = { indexedDB }
globalThis.indexedDB = indexedDB
globalThis.IDBKeyRange = IDBKeyRange
const repo = await import('../src/modul/koleksi/repository/index.js')
const facade = await import('../src/modul/koleksi/database.js')
const { bukaDB } = await import('../src/modul/koleksi/repository/migrasi.js')

const FEN = 'rnbqk/ppppp/5/PPPPP/RNBQK w - - 0 1'
const THREE = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 3+3 0 1'
function legacy(id, opsi = {}) {
  const variant = opsi.variant ?? 'gardner'
  const fen = opsi.fen ?? (variant === 'threecheck' ? THREE : FEN)
  const result = opsi.result ?? '*'
  const pgn = opsi.pgn ?? `[Event "Legacy"]\n[Date "????.??.??"]\n[White "Old A"]\n[Black "Old B"]\n[Result "${result}"]\n[Variant "${variant === 'threecheck' ? '3check' : variant}"]\n[SetUp "1"]\n[FEN "${fen}"]\n\n${result}\n`
  return { id, source: opsi.source ?? 'local', variant, startFen: fen, moves: opsi.moves ?? [], pgn, white: 'Old A', black: 'Old B', result, date: opsi.date ?? 0, updatedAt: opsi.updatedAt ?? 123, ...(opsi.review ? { review: opsi.review } : {}), ...(opsi.deleted ? { deleted: true } : {}) }
}

async function bukaLegacy() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('open-chess', 3)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains('games')) db.createObjectStore('games', { keyPath: 'id' })
      for (const nama of ['puzzleAttempts', 'repertoire', 'lessonProgress', 'kv', 'clones']) if (!db.objectStoreNames.contains(nama)) db.createObjectStore(nama, { keyPath: 'id' })
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}
async function tulisLegacy(rows, lain = []) {
  const db = await bukaLegacy()
  await new Promise((resolve, reject) => {
    const stores = lain.length ? ['games', 'puzzleAttempts', 'kv', 'clones'] : ['games']
    const tx = db.transaction(stores, 'readwrite')
    for (const row of rows) tx.objectStore('games').put(row)
    for (const [store, row] of lain) tx.objectStore(store).put(row)
    tx.oncomplete = resolve
    tx.onabort = () => reject(tx.error)
  })
  db.close()
}
async function bacaLegacy(id, store = 'games') {
  const db = await bukaLegacy()
  const hasil = await new Promise((resolve, reject) => {
    const req = db.transaction([store], 'readonly').objectStore(store).get(id)
    req.onsuccess = () => resolve(req.result ?? null)
    req.onerror = () => reject(req.error)
  })
  db.close()
  return hasil
}
async function putNative(row) {
  const db = await bukaDB()
  await new Promise((resolve, reject) => {
    const tx = db.transaction(['partai'], 'readwrite')
    tx.objectStore('partai').put(row)
    tx.oncomplete = resolve
    tx.onabort = () => reject(tx.error)
  })
}

// The first test deliberately runs before any legacy DB is created.
test('v4 adds only the journal and does not create or scan open-chess at startup', async () => {
  const db = await bukaDB()
  assert.equal(db.version, 4)
  assert.deepEqual([...db.objectStoreNames], ['koleksi', 'migrasiVarian', 'partai'])
  assert.equal(db.transaction(['migrasiVarian'], 'readonly').objectStore('migrasiVarian').keyPath, 'id')
  assert.equal((await indexedDB.databases()).some((d) => d.name === 'open-chess'), false)
  assert.deepEqual(await repo.pratinjauMigrasiVarian(), [])
  assert.equal((await indexedDB.databases()).some((d) => d.name === 'open-chess'), false)
})

test('preview is opt-in, reports invalid reasons, and leaves both databases untouched', async () => {
  const valid = legacy('old/a ?')
  const invalid = legacy('invalid', { fen: 'not-a-fen' })
  const standard = { id: 'standard', source: 'bot', pgn: '1. e4 *', date: 1 }
  const deleted = legacy('deleted-legacy', { deleted: true })
  await tulisLegacy([valid, invalid, standard, deleted], [['puzzleAttempts', { id: 'puzzle', value: 1 }], ['kv', { id: 'setting', value: 'x' }], ['clones', { id: 'clone', value: 2 }]])
  const preview = await repo.pratinjauMigrasiVarian()
  assert.deepEqual(preview.map((p) => p.id).sort(), ['invalid', 'old/a ?'].sort())
  assert.equal(preview.find((p) => p.id === 'invalid').alasan, 'fen')
  assert.equal(preview.find((p) => p.id === 'old/a ?').targetId, 'variant:open-chess:old%2Fa%20%3F')
  assert.equal(await facade.ambilPartai(repo.idPartaiVarianLama('old/a ?')), null)
  assert.deepEqual(await repo.bacaJurnalMigrasiVarian(), [])
  assert.deepEqual(await bacaLegacy('old/a ?'), valid)
  assert.deepEqual(await bacaLegacy('puzzle', 'puzzleAttempts'), { id: 'puzzle', value: 1 })
  assert.deepEqual(await bacaLegacy('setting', 'kv'), { id: 'setting', value: 'x' })
  assert.deepEqual(await bacaLegacy('clone', 'clones'), { id: 'clone', value: 2 })
})

test('migration is per ID, atomic, idempotent and never deletes legacy rows', async () => {
  const review = { depth: 8, accuracy: { white: 90, black: 80 }, moves: [], curve: [50], lines: [[]] }
  await tulisLegacy([legacy('old-three', { variant: 'threecheck', moves: ['e2e4'], review, date: 1700000000000, updatedAt: 1700000000123, result: '1-0' })])
  const hasil = await repo.imporPartaiVarianLama()
  assert.equal(hasil.status, 'sebagian')
  assert.equal(hasil.tersimpan, 2)
  assert.equal(hasil.gagal, 1)
  assert.equal(hasil.hasil.find((h) => h.id === 'invalid').status, 'invalid')
  const target = repo.idPartaiVarianLama('old/a ?')
  const row = await facade.ambilPartai(target)
  assert.equal(row.id, target)
  assert.equal(row.legacyId, 'old/a ?')
  assert.ok(row.fingerprint)
  assert.equal(row.result, 'unknown')
  assert.equal(row.resultPgn, '*')
  assert.equal(row.timestamp, 0)
  assert.equal(row.tanggalPgn, '')
  assert.equal(row.updatedAt, 123)
  assert.ok(row.disimpanPada > 0)
  assert.deepEqual(row.variant.board, { width: 5, height: 5 })
  const three = await facade.ambilPartai(repo.idPartaiVarianLama('old-three'))
  assert.equal(three.variant.engine, '3check')
  assert.equal(three.startFen, THREE)
  assert.deepEqual(three.variantMoves, ['e2e4'])
  assert.deepEqual(three.review, review)
  assert.equal(three.timestamp, 1700000000000)
  assert.equal(three.updatedAt, 1700000000123)
  assert.equal((await repo.ambilPartaiVarian('old/a ?')).id, target)
  assert.equal((await repo.ambilPartaiVarian(target)).id, target)
  assert.equal((await facade.ambilPartai('old/a ?')).id, target)
  assert.equal((await facade.ambilSemuaKoleksi()).find((k) => k.id === 'variants:local').jumlahPartai, 2)
  assert.ok(await bacaLegacy('old/a ?'))
  const ulang = await repo.imporPartaiVarianLama()
  assert.equal(ulang.tersimpan, 0)
  assert.equal(ulang.sudah, 2)
  assert.equal(ulang.gagal, 1)
  assert.notEqual(ulang.status, 'selesai')
  assert.equal((await repo.statusMigrasiVarian()).status, 'sebagian')
})

test('failed checkpoints can retry after legacy repair without overwriting a native conflict', async () => {
  await tulisLegacy([legacy('invalid', { fen: FEN })])
  const retry = await repo.imporPartaiVarianLama({ ids: ['invalid'] })
  assert.equal(retry.tersimpan, 1)
  assert.equal(retry.status, 'selesai')
  const conflictId = 'conflict'
  const target = repo.idPartaiVarianLama(conflictId)
  await putNative({ id: target, koleksiId: 'chessCom:alice', platform: 'chessCom', username: 'Alice', pgn: 'native conflict', timestamp: 1 })
  await tulisLegacy([legacy(conflictId)])
  const konflik = await repo.imporPartaiVarianLama({ ids: [conflictId] })
  assert.equal(konflik.status, 'gagal')
  assert.equal(konflik.konflik, 1)
  assert.equal((await facade.ambilPartai(target)).pgn, 'native conflict')
  assert.equal((await repo.bacaJurnalMigrasiVarian(conflictId)).status, 'konflik')
  assert.equal((await repo.imporPartaiVarianLama({ ids: [conflictId] })).hasil[0].status, 'konflik')
})

test('native deletion writes a tombstone and old IDs never revive it', async () => {
  const id = 'tombstone'
  await tulisLegacy([legacy(id)])
  await repo.imporPartaiVarianLama({ ids: [id] })
  const target = repo.idPartaiVarianLama(id)
  assert.equal(await facade.hapusPartai(id), true)
  assert.equal(await facade.ambilPartai(target), null)
  const jurnal = await repo.bacaJurnalMigrasiVarian(id)
  assert.equal(jurnal.deleted, true)
  assert.equal(jurnal.status, 'terhapus')
  assert.equal(await repo.ambilPartaiVarian(id), undefined)
  assert.equal(await repo.ambilPartaiVarian(target), undefined)
  assert.equal((await repo.imporPartaiVarianLama({ ids: [id] })).hasil[0].status, 'terhapus')
  assert.ok(await bacaLegacy(id))
})

test('quota and abort roll back partai, collection and journal together', async (t) => {
  const id = 'quota'
  await tulisLegacy([legacy(id)])
  const asli = IDBObjectStore.prototype.put
  IDBObjectStore.prototype.put = function (...args) {
    if (this.name === 'koleksi' && args[0]?.id === 'variants:local') throw new DOMException('full', 'QuotaExceededError')
    return asli.apply(this, args)
  }
  t.after(() => { IDBObjectStore.prototype.put = asli })
  const hasil = await repo.imporPartaiVarianLama({ ids: [id] })
  IDBObjectStore.prototype.put = asli
  assert.equal(hasil.gagal, 1)
  assert.equal(await facade.ambilPartai(repo.idPartaiVarianLama(id)), null)
  assert.notEqual((await repo.bacaJurnalMigrasiVarian(id))?.status, 'selesai')
  assert.ok(await bacaLegacy(id))

  const abortId = 'abort'
  await tulisLegacy([legacy(abortId)])
  const txAsli = IDBDatabase.prototype.transaction
  IDBDatabase.prototype.transaction = function (stores, mode, ...args) {
    const tx = txAsli.call(this, stores, mode, ...args)
    if (mode === 'readwrite' && stores.includes('migrasiVarian') && stores.includes('partai')) queueMicrotask(() => tx.abort())
    return tx
  }
  t.after(() => { IDBDatabase.prototype.transaction = txAsli })
  const abort = await repo.imporPartaiVarianLama({ ids: [abortId] })
  IDBDatabase.prototype.transaction = txAsli
  assert.ok(abort.gagal >= 1)
  assert.equal(await facade.ambilPartai(repo.idPartaiVarianLama(abortId)), null)
  assert.notEqual((await repo.bacaJurnalMigrasiVarian(abortId))?.status, 'selesai')
})

test('native-unavailable migration is deferred and legacy fallback remains read-only', async () => {
  const id = 'deferred'
  await tulisLegacy([legacy(id)])
  window.indexedDB = undefined
  try {
    const hasil = await repo.imporPartaiVarianLama({ ids: [id] })
    assert.equal(hasil.status, 'tertunda')
    assert.equal(hasil.tersimpan, 0)
    assert.equal((await repo.statusMigrasiVarian()).status, 'tertunda')
    const fallback = await repo.ambilPartaiVarian(id)
    assert.equal(fallback.id, id)
    assert.equal(fallback.variant, 'gardner')
    assert.ok(await bacaLegacy(id))
  } finally { window.indexedDB = indexedDB }
})

test('fallback deletion stores and recovers a tombstone without reviving legacy', async () => {
  const id = 'fallback-tombstone'
  const target = repo.idPartaiVarianLama(id)
  await tulisLegacy([legacy(id)])
  window.indexedDB = undefined
  try {
    await repo.simpanPartaiVarian({ ...legacy(id), id: target, legacyId: id })
    storage.gagalTulis = true
    assert.equal(await facade.hapusPartai(target), false)
    assert.equal((await repo.bacaJurnalMigrasiVarian(id))?.deleted, undefined)
    assert.equal((await repo.ambilPartaiVarianNative(target)).id, target)
    storage.gagalTulis = false
    assert.equal(await facade.hapusPartai(target), true)
    assert.equal((await repo.bacaJurnalMigrasiVarian(id)).deleted, true)
    assert.equal(await repo.ambilPartaiVarian(id), undefined)
    assert.equal(await repo.ambilPartaiVarian(target), undefined)
    assert.ok(JSON.parse(storage.getItem('maestro-analisa-db-snapshot-v2')).migrasiVarian.some((j) => j.id === id && j.deleted))
  } finally { storage.gagalTulis = false; window.indexedDB = indexedDB }
  assert.equal((await repo.bacaJurnalMigrasiVarian(id)).deleted, true)
  assert.equal(await repo.ambilPartaiVarian(id), undefined)
  assert.equal(await facade.ambilPartai(target), null)
  assert.ok(await bacaLegacy(id))
})

test('cross-tab reruns serialize and never duplicate a successful ID', async () => {
  const id = 'parallel'
  await tulisLegacy([legacy(id)])
  const hasil = await Promise.all([repo.imporPartaiVarianLama({ ids: [id] }), repo.imporPartaiVarianLama({ ids: [id] })])
  assert.equal(hasil.reduce((n, h) => n + h.tersimpan, 0), 1)
  assert.equal(hasil.reduce((n, h) => n + h.sudah, 0), 1)
  assert.equal((await facade.ambilDaftarPartai({ koleksiId: 'variants:local', cari: id })).total, 1)
})

test('collection deletion and clearing preserve migration tombstones', async () => {
  const id = 'koleksi-tombstone'
  await tulisLegacy([legacy(id)])
  await repo.imporPartaiVarianLama({ ids: [id] })
  assert.equal(await facade.hapusKoleksi('variants:local'), true)
  assert.equal(await facade.ambilPartai(repo.idPartaiVarianLama(id)), null)
  assert.equal((await repo.bacaJurnalMigrasiVarian(id)).deleted, true)
  assert.equal((await repo.imporPartaiVarianLama({ ids: [id] })).hasil[0].status, 'terhapus')
  const clearId = 'clear-tombstone'
  await tulisLegacy([legacy(clearId)])
  await repo.imporPartaiVarianLama({ ids: [clearId] })
  assert.equal(await facade.bersihkanBasisData(), true)
  assert.equal((await repo.bacaJurnalMigrasiVarian(clearId)).deleted, true)
  assert.equal(await repo.ambilPartaiVarian(clearId), undefined)
  assert.ok(await bacaLegacy(clearId))
})
