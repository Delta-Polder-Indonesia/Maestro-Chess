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
async function hapusNative(id) {
  const db = await bukaDB()
  await new Promise((resolve, reject) => {
    const tx = db.transaction(['partai'], 'readwrite')
    tx.objectStore('partai').delete(id)
    tx.oncomplete = resolve
    tx.onabort = () => reject(tx.error)
  })
}
async function putJurnal(row) {
  const db = await bukaDB()
  await new Promise((resolve, reject) => {
    const tx = db.transaction(['migrasiVarian'], 'readwrite')
    tx.objectStore('migrasiVarian').put(row)
    tx.oncomplete = resolve
    tx.onabort = () => reject(tx.error)
  })
}
async function bacaNative(id) {
  const db = await bukaDB()
  return new Promise((resolve, reject) => {
    const req = db.transaction(['partai'], 'readonly').objectStore('partai').get(id)
    req.onsuccess = () => resolve(req.result ?? null)
    req.onerror = () => reject(req.error)
  })
}
async function koleksiVariants() {
  return (await facade.ambilSemuaKoleksi()).find((k) => k.id === 'variants:local')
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

test('raw prefixed IDs stay distinct in both import orders and explicit lookup/deletion', async () => {
  const foo = legacy('foo', { result: '1-0' })
  const prefiksFoo = legacy('variant:open-chess:foo', { result: '0-1' })
  const bar = legacy('bar', { result: '1-0' })
  const prefiksBar = legacy('variant:open-chess:bar', { result: '0-1' })
  await tulisLegacy([foo, prefiksFoo, bar, prefiksBar])
  const targetFoo = repo.idTargetMigrasiVarian(foo.id)
  const targetPrefiksFoo = repo.idTargetMigrasiVarian(prefiksFoo.id)
  assert.equal(targetFoo, 'variant:open-chess:foo')
  assert.equal(targetPrefiksFoo, 'variant:open-chess:variant%3Aopen-chess%3Afoo')
  assert.notEqual(targetFoo, targetPrefiksFoo)
  assert.equal(repo.idPartaiVarianLama(prefiksFoo.id), prefiksFoo.id)
  assert.equal(repo.idPartaiVarianLama(prefiksFoo.id, { mentah: true }), targetPrefiksFoo)
  const preview = (await repo.pratinjauMigrasiVarian()).filter((p) => [foo.id, prefiksFoo.id, bar.id, prefiksBar.id].includes(p.id))
  assert.deepEqual(preview.map((p) => [p.id, p.targetId, p.status]).sort(), [
    [foo.id, targetFoo, 'siap'], [prefiksFoo.id, targetPrefiksFoo, 'siap'],
    [bar.id, repo.idTargetMigrasiVarian(bar.id), 'siap'], [prefiksBar.id, repo.idTargetMigrasiVarian(prefiksBar.id), 'siap'],
  ].sort())
  assert.equal(await repo.bacaPartaiVarianLama(prefiksFoo.id), undefined)
  assert.deepEqual(await repo.bacaPartaiVarianLama(prefiksFoo.id, { mentah: true }), prefiksFoo)
  assert.deepEqual(await repo.bacaPartaiVarianLama(`variant:open-chess:__maestro-legacy__:0:${encodeURIComponent(prefiksFoo.id)}`), prefiksFoo)
  assert.deepEqual(await repo.bacaPartaiVarianLama(foo.id), foo)
  assert.equal(await repo.ambilPartaiVarian(prefiksFoo.id), undefined)
  assert.equal((await repo.ambilPartaiVarian(prefiksFoo.id, { mentah: true })).id, prefiksFoo.id)
  assert.equal((await repo.ambilPartaiVarian(foo.id)).id, foo.id)
  const maju = await repo.imporPartaiVarianLama({ ids: [foo.id, prefiksFoo.id] })
  const mundur = await repo.imporPartaiVarianLama({ ids: [prefiksBar.id, bar.id] })
  assert.deepEqual(maju.hasil.map((h) => [h.id, h.targetId, h.status]), [[foo.id, targetFoo, 'tersimpan'], [prefiksFoo.id, targetPrefiksFoo, 'tersimpan']])
  assert.deepEqual(mundur.hasil.map((h) => [h.id, h.targetId, h.status]), [[prefiksBar.id, repo.idTargetMigrasiVarian(prefiksBar.id), 'tersimpan'], [bar.id, repo.idTargetMigrasiVarian(bar.id), 'tersimpan']])
  assert.equal((await facade.ambilPartai(foo.id)).legacyId, foo.id)
  assert.equal((await facade.ambilPartai(prefiksFoo.id)).legacyId, foo.id)
  assert.equal((await facade.ambilPartai(prefiksFoo.id, { mentah: true })).legacyId, prefiksFoo.id)
  assert.equal((await repo.ambilPartaiVarian(prefiksFoo.id)).id, targetFoo)
  assert.equal((await repo.ambilPartaiVarian(prefiksFoo.id, { mentah: true })).id, targetPrefiksFoo)
  assert.equal((await repo.bacaJurnalMigrasiVarian(foo.id)).targetId, targetFoo)
  assert.equal((await repo.bacaJurnalMigrasiVarian(prefiksFoo.id)).targetId, targetPrefiksFoo)
  assert.equal((await koleksiVariants()).jumlahPartai, 4)
  assert.equal(await facade.hapusPartai(prefiksFoo.id, { mentah: true }), true)
  assert.equal(await bacaNative(targetPrefiksFoo), null)
  assert.equal((await bacaNative(targetFoo)).legacyId, foo.id)
  assert.equal((await repo.bacaJurnalMigrasiVarian(prefiksFoo.id)).deleted, true)
  assert.equal((await repo.bacaJurnalMigrasiVarian(foo.id)).status, 'selesai')
  assert.equal(await repo.ambilPartaiVarian(prefiksFoo.id, { mentah: true }), undefined)
  assert.equal((await repo.ambilPartaiVarian(foo.id)).id, targetFoo)
  assert.equal((await repo.imporPartaiVarianLama({ ids: [prefiksFoo.id] })).hasil[0].status, 'terhapus')
  assert.deepEqual(await bacaLegacy(foo.id), foo)
  assert.deepEqual(await bacaLegacy(prefiksFoo.id), prefiksFoo)
  assert.deepEqual(await bacaLegacy(bar.id), bar)
  assert.deepEqual(await bacaLegacy(prefiksBar.id), prefiksBar)
  assert.equal(await facade.hapusPartai(foo.id), true)
  assert.equal((await repo.bacaJurnalMigrasiVarian(foo.id)).deleted, true)
  assert.equal((await koleksiVariants()).jumlahPartai, 2)
})

test('compatible old native rows are not renamed and aliases never delete another owner', async () => {
  const raw = legacy('legacy-old', { result: '1-0' })
  const prefiks = legacy('variant:open-chess:legacy-old', { result: '0-1' })
  await tulisLegacy([raw, prefiks])
  const target = prefiks.id
  const fingerprint = repo.sidikPartaiVarian(prefiks)
  const normal = repo.normalisasiPartaiVarian(prefiks, { id: target, legacyId: prefiks.id }).partai
  await putNative({ ...normal, fingerprint, legacyId: prefiks.id })
  await putJurnal({ id: prefiks.id, legacyId: prefiks.id, targetId: target, fingerprint, status: 'selesai', updatedAt: 1 })
  const preview = (await repo.pratinjauMigrasiVarian()).filter((p) => [raw.id, prefiks.id].includes(p.id))
  assert.deepEqual(preview.map((p) => [p.id, p.targetId, p.status, p.alasan]).sort(), [[raw.id, target, 'konflik', 'idAmbigu'], [prefiks.id, target, 'sudah', undefined]].sort())
  assert.equal(await facade.ambilPartai(raw.id), null)
  assert.equal(await facade.hapusPartai(raw.id), false)
  assert.equal((await facade.ambilPartai(prefiks.id, { mentah: true })).legacyId, prefiks.id)
  assert.equal((await repo.imporPartaiVarianLama({ ids: [raw.id] })).hasil[0].status, 'konflik')
  assert.equal((await repo.imporPartaiVarianLama({ ids: [prefiks.id] })).hasil[0].status, 'sudah')
  assert.equal((await bacaNative(target)).legacyId, prefiks.id)
  assert.equal(await bacaNative(repo.idTargetMigrasiVarian(prefiks.id)), null)
  assert.deepEqual(await bacaLegacy(raw.id), raw)
  assert.deepEqual(await bacaLegacy(prefiks.id), prefiks)
})

test('successful journal is reconciled after native deletion and concurrent retry writes once', async () => {
  const id = 'retry-native'
  const raw = legacy(id)
  await tulisLegacy([raw])
  assert.equal((await repo.imporPartaiVarianLama({ ids: [id] })).tersimpan, 1)
  const target = repo.idTargetMigrasiVarian(id)
  const jumlah = (await koleksiVariants()).jumlahPartai
  await hapusNative(target)
  assert.equal((await repo.bacaJurnalMigrasiVarian(id)).status, 'selesai')
  assert.equal((await repo.pratinjauMigrasiVarian()).find((p) => p.id === id).status, 'siap')
  assert.equal((await repo.bacaJurnalMigrasiVarian(id)).status, 'selesai')
  assert.equal((await repo.ambilPartaiVarian(id)).id, id)
  const ulang = await Promise.all([repo.imporPartaiVarianLama({ ids: [id] }), repo.imporPartaiVarianLama({ ids: [id] })])
  assert.equal(ulang.reduce((n, h) => n + h.tersimpan, 0), 1)
  assert.equal(ulang.reduce((n, h) => n + h.sudah, 0), 1)
  assert.equal((await bacaNative(target)).legacyId, id)
  assert.equal((await koleksiVariants()).jumlahPartai, jumlah)
  assert.deepEqual(await bacaLegacy(id), raw)
})

test('native mismatch is explicit, never overwritten, and valid review updates are not conflicts', async () => {
  const owner = 'wrong-owner'
  const fingerprint = 'wrong-fingerprint'
  const reviewId = 'review-journal'
  await tulisLegacy([legacy(owner), legacy(fingerprint), legacy(reviewId)])
  await repo.imporPartaiVarianLama({ ids: [owner, fingerprint, reviewId] })
  const ownerRow = { ...(await bacaNative(repo.idTargetMigrasiVarian(owner))), legacyId: 'other-owner' }
  const fingerprintRow = { ...(await bacaNative(repo.idTargetMigrasiVarian(fingerprint))), fingerprint: 'wrong' }
  await putNative(ownerRow)
  await putNative(fingerprintRow)
  for (const [id, row, alasan] of [[owner, ownerRow, 'idAmbigu'], [fingerprint, fingerprintRow, 'nativeBerbeda']]) {
    const preview = (await repo.pratinjauMigrasiVarian()).find((p) => p.id === id)
    assert.equal(preview.status, 'konflik')
    assert.equal(preview.alasan, alasan)
    const hasil = await repo.imporPartaiVarianLama({ ids: [id] })
    assert.equal(hasil.hasil[0].status, 'konflik')
    assert.equal(hasil.hasil[0].alasan, alasan)
    assert.deepEqual(await bacaNative(repo.idTargetMigrasiVarian(id)), row)
  }
  const target = repo.idTargetMigrasiVarian(reviewId)
  const review = { depth: 7, accuracy: { white: 80, black: 70 }, moves: [], curve: [50], lines: [[]] }
  const row = { ...(await bacaNative(target)), review, updatedAt: 987654321 }
  await putNative(row)
  const checkpoint = await repo.bacaJurnalMigrasiVarian(reviewId)
  assert.equal((await repo.pratinjauMigrasiVarian()).find((p) => p.id === reviewId).status, 'sudah')
  assert.equal((await repo.imporPartaiVarianLama({ ids: [reviewId] })).hasil[0].status, 'sudah')
  assert.deepEqual(await bacaNative(target), row)
  assert.deepEqual(await repo.bacaJurnalMigrasiVarian(reviewId), checkpoint)
  const rawReviewId = 'legacy-review-journal'
  const awal = legacy(rawReviewId)
  await tulisLegacy([awal])
  await repo.imporPartaiVarianLama({ ids: [rawReviewId] })
  const rawReviewTarget = repo.idTargetMigrasiVarian(rawReviewId)
  const nativeAwal = await bacaNative(rawReviewTarget)
  const berubah = { ...awal, updatedAt: 999, review }
  await tulisLegacy([berubah])
  assert.notEqual(repo.sidikPartaiVarian(awal), repo.sidikPartaiVarian(berubah))
  assert.equal((await repo.pratinjauMigrasiVarian()).find((p) => p.id === rawReviewId).status, 'sudah')
  assert.equal((await repo.imporPartaiVarianLama({ ids: [rawReviewId] })).hasil[0].status, 'sudah')
  assert.deepEqual(await bacaNative(rawReviewTarget), { ...nativeAwal, fingerprint: repo.sidikPartaiVarian(berubah) })
  assert.equal((await repo.bacaJurnalMigrasiVarian(rawReviewId)).fingerprint, repo.sidikPartaiVarian(berubah))
})

test('stale and corrupt journals are reconciled without trusting wrong targets, and tombstones win', async () => {
  const stale = 'stale-journal'
  const corrupt = 'corrupt-journal'
  const wrong = 'wrong-target'
  const tomb = 'journal-tombstone'
  const statusTomb = 'journal-status-tombstone'
  const sudah = 'sudah-journal'
  await tulisLegacy([legacy(stale), legacy(corrupt), legacy(wrong), legacy(tomb), legacy(statusTomb), legacy(sudah)])
  await putJurnal({ id: stale, legacyId: stale, targetId: 'variant:open-chess:missing-target', fingerprint: 'stale', status: 'selesai', updatedAt: 1 })
  const corruptRaw = legacy(corrupt)
  const corruptTarget = repo.idTargetMigrasiVarian(corrupt)
  await putNative({ ...repo.normalisasiPartaiVarian(corruptRaw, { id: corruptTarget, legacyId: corrupt }).partai, fingerprint: repo.sidikPartaiVarian(corruptRaw) })
  await putJurnal({ id: corrupt, legacyId: 'not-corrupt', targetId: 'variant:open-chess:wrong', fingerprint: 'bad', status: 'konflik', updatedAt: 1 })
  const wrongTarget = 'variant:open-chess:occupied-target'
  await putNative({ ...repo.normalisasiPartaiVarian(legacy('other'), { id: wrongTarget, legacyId: 'other' }).partai, fingerprint: 'other-fingerprint' })
  await putJurnal({ id: wrong, legacyId: wrong, targetId: wrongTarget, fingerprint: repo.sidikPartaiVarian(legacy(wrong)), status: 'selesai', updatedAt: 1 })
  await putJurnal({ id: tomb, legacyId: tomb, targetId: repo.idTargetMigrasiVarian(tomb), fingerprint: 'wrong', status: 'selesai', deleted: true, updatedAt: 1 })
  await putJurnal({ id: statusTomb, legacyId: statusTomb, targetId: repo.idTargetMigrasiVarian(statusTomb), fingerprint: 'wrong', status: 'terhapus', updatedAt: 1 })
  await putJurnal({ id: sudah, legacyId: sudah, targetId: repo.idTargetMigrasiVarian(sudah), fingerprint: repo.sidikPartaiVarian(legacy(sudah)), status: 'sudah', updatedAt: 1 })
  const preview = (await repo.pratinjauMigrasiVarian()).filter((p) => [stale, corrupt, wrong, tomb, statusTomb, sudah].includes(p.id))
  assert.deepEqual(preview.map((p) => [p.id, p.status]).sort(), [[stale, 'siap'], [corrupt, 'sudah'], [wrong, 'konflik'], [tomb, 'terhapus'], [statusTomb, 'terhapus'], [sudah, 'siap']].sort())
  const hasil = await repo.imporPartaiVarianLama({ ids: [stale, corrupt, wrong, tomb, statusTomb, sudah] })
  assert.deepEqual(hasil.hasil.map((h) => [h.id, h.status]), [[stale, 'tersimpan'], [corrupt, 'sudah'], [wrong, 'konflik'], [tomb, 'terhapus'], [statusTomb, 'terhapus'], [sudah, 'tersimpan']])
  assert.equal((await bacaNative(repo.idTargetMigrasiVarian(stale))).legacyId, stale)
  assert.equal((await repo.bacaJurnalMigrasiVarian(stale)).status, 'selesai')
  assert.equal((await repo.bacaJurnalMigrasiVarian(corrupt)).legacyId, corrupt)
  assert.equal((await repo.bacaJurnalMigrasiVarian(corrupt)).targetId, corruptTarget)
  assert.equal((await bacaNative(wrongTarget)).legacyId, 'other')
  assert.equal(await bacaNative(repo.idTargetMigrasiVarian(wrong)), null)
  assert.equal(await bacaNative(repo.idTargetMigrasiVarian(tomb)), null)
  assert.equal(await bacaNative(repo.idTargetMigrasiVarian(statusTomb)), null)
})

test('fallback aliases and tombstones preserve distinct prefixed owners through recovery', async () => {
  const foo = 'fallback-collision'
  const raw = `variant:open-chess:${foo}`
  const targetFoo = repo.idTargetMigrasiVarian(foo)
  const targetRaw = repo.idTargetMigrasiVarian(raw)
  await tulisLegacy([legacy(foo), legacy(raw)])
  window.indexedDB = undefined
  try {
    await repo.simpanPartaiVarian({ ...legacy(foo), id: targetFoo, legacyId: foo })
    await repo.simpanPartaiVarian({ ...legacy(raw), id: targetRaw, legacyId: raw })
    assert.equal((await facade.ambilPartai(foo)).legacyId, foo)
    assert.equal((await facade.ambilPartai(raw, { mentah: true })).legacyId, raw)
    assert.equal(await facade.hapusPartai(raw, { mentah: true }), true)
    assert.equal((await repo.bacaJurnalMigrasiVarian(raw)).targetId, targetRaw)
    assert.equal((await repo.bacaJurnalMigrasiVarian(raw)).deleted, true)
    assert.equal((await facade.ambilPartai(foo)).legacyId, foo)
  } finally { window.indexedDB = indexedDB }
  assert.equal((await facade.ambilPartai(targetFoo)).legacyId, foo)
  assert.equal((await repo.bacaJurnalMigrasiVarian(raw)).deleted, true)
  assert.equal(await repo.ambilPartaiVarian(raw, { mentah: true }), undefined)
  assert.deepEqual(await bacaLegacy(foo), legacy(foo))
  assert.deepEqual(await bacaLegacy(raw), legacy(raw))
})

test('fallback recovery never deletes a colliding native owner from a stale tombstone target', async () => {
  const foo = 'recovery-guard'
  const raw = `variant:open-chess:${foo}`
  const target = repo.idTargetMigrasiVarian(foo)
  const row = { ...repo.normalisasiPartaiVarian(legacy(foo), { id: target, legacyId: foo }).partai, fingerprint: repo.sidikPartaiVarian(legacy(foo)) }
  await putNative(row)
  window.indexedDB = undefined
  try {
    storage.setItem('maestro-analisa-db-snapshot-v2', JSON.stringify({ koleksi: [], partai: [], migrasiVarian: [{ id: raw, legacyId: raw, targetId: target, fingerprint: 'stale', status: 'terhapus', deleted: true, updatedAt: 1 }] }))
  } finally { window.indexedDB = indexedDB }
  await bukaDB()
  assert.deepEqual(await bacaNative(target), row)
  assert.equal((await repo.bacaJurnalMigrasiVarian(raw)).deleted, true)
})
