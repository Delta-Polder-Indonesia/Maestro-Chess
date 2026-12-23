import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import React from 'react'
import TestRenderer from 'react-test-renderer'
import { buatPemuatJsx } from './bantuImporJsx.mjs'
import { buatDialogKonfirmasi } from './bantuInteraksi.mjs'

const require = createRequire(import.meta.url)
const { act } = TestRenderer
const t = (key) => key
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')

function notifikasiPort(tes) {
  tes.mock.timers.enable({ apis: ['setTimeout'] })
  const layer = { remove() {} }
  function Notifikasi() { return null }
  function ConfirmHost() { return null }
  const muat = buatPemuatJsx({ 'src/components/ui/Notifikasi.jsx': { default: Notifikasi } }, {
    zustand: require('zustand'),
    'react-i18next': { useTranslation: () => ({ t }) },
    './sheet': { ConfirmHost },
    './toastLayer': { createToastLayer: () => layer, placeToasts() {}, setToastLayer() {}, watchModals: () => ({ disconnect() {} }) },
  })
  const { Toaster, toast, useToasts } = muat('src/components/ui/toast.tsx')
  useToasts.setState({ items: [] })
  let view
  act(() => { view = TestRenderer.create(React.createElement(Toaster)) })
  tes.after(() => { act(() => view.unmount()); useToasts.setState({ items: [] }) })
  return { Notifikasi, ConfirmHost, layer, toast, useToasts, view, tick: (ms) => act(() => tes.mock.timers.tick(ms)) }
}

test('PageHeader memakai callback atau replace hash yang mempertahankan base path dan state Next', (tes) => {
  const lama = Object.getOwnPropertyDescriptor(globalThis, 'window')
  const location = { pathname: '/Maestro-Chess/', search: '?uji=1', hash: '#/variants/gardner/play?tc=none' }
  const calls = [], events = []
  const state = { __NA: true, tree: ['root'] }
  globalThis.window = { location, history: { state, replaceState(s, _, url) { calls.push([s, url]); this.state = s; location.hash = new URL(url, 'https://example.test').hash } }, dispatchEvent(event) { events.push(event.type) } }
  const { PageHeader } = buatPemuatJsx({ 'src/components/svg/ikon/back.jsx': { default: () => null } }, {
    'react-i18next': { useTranslation: () => ({ t }) }, '@phosphor-icons/react': { CaretRight: () => null, WarningCircle: () => null },
  })('src/components/ui/layout.tsx')
  let view
  tes.after(() => { act(() => view?.unmount()); if (lama) Object.defineProperty(globalThis, 'window', lama); else delete globalThis.window })
  act(() => { view = TestRenderer.create(React.createElement(PageHeader, { title: 'Judul', back: true })) })
  act(() => view.root.findByType('button').props.onClick())
  assert.deepEqual(calls, [[state, '/Maestro-Chess/?uji=1#/variants/gardner']])
  assert.deepEqual(events, ['hashchange'])
  act(() => view.update(React.createElement(PageHeader, { title: 'Judul', back: '/variants' })))
  act(() => view.root.findByType('button').props.onClick())
  assert.deepEqual(calls[1], [state, '/Maestro-Chess/?uji=1#/variants'])
  let callback = 0
  act(() => view.update(React.createElement(PageHeader, { title: 'Judul', back: '/variants', onBack: () => callback++ })))
  act(() => view.root.findByType('button').props.onClick())
  assert.equal(callback, 1)
  assert.equal(calls.length, 2)
})

test('toast Variants memakai Notifikasi Maestro, tetap menumpuk, dan tidak mengulang timer pesan lama', (tes) => {
  const h = notifikasiPort(tes)
  act(() => { h.toast('Partai tersimpan') })
  const pesan = h.view.root.findByType(h.Notifikasi).props.pesan
  assert.deepEqual(pesan, { teks: 'Partai tersimpan', jenis: 'info' })
  assert.equal(h.view.root.findByType(h.Notifikasi).props.wadah, h.layer)
  assert.equal(h.view.root.findByType(h.Notifikasi).props.tampilkanTutup, false)
  assert.equal(h.view.root.findByType(h.Notifikasi).props.durasi, undefined)
  assert.equal(h.view.root.findByType(h.ConfirmHost).type, h.ConfirmHost)
  act(() => { h.toast('Engine berhenti', 'error') })
  const notifikasi = h.view.root.findAllByType(h.Notifikasi)
  assert.equal(notifikasi.length, 2)
  assert.equal(notifikasi[0].props.pesan, pesan)
  assert.deepEqual(notifikasi[1].props.pesan, { teks: 'Engine berhenti', jenis: 'gagal' })
  assert.equal(notifikasi[1].props.tampilkanTutup, true)
  assert.equal(notifikasi[1].props.labelTutup, 'common.close')
  assert.equal(notifikasi[1].props.durasi, 8000)
  act(() => { notifikasi[0].props.onTutup() })
  assert.equal(h.useToasts.getState().items[0].leaving, true)
  h.tick(150)
  assert.equal(h.useToasts.getState().items.length, 1)
})

test('toast sukses dan Undo tetap memakai komponen bersama beserta aksi dan durasinya', (tes) => {
  const h = notifikasiPort(tes)
  let dibatalkan = 0
  act(() => { h.toast('Remis diterima', 'success'); h.toast('Dihapus', 'info', { undo: () => dibatalkan++ }) })
  const notifikasi = h.view.root.findAllByType(h.Notifikasi)
  assert.deepEqual(notifikasi[0].props.pesan, { teks: 'Remis diterima', jenis: 'sukses' })
  assert.equal(notifikasi[1].props.aksi.label, 'common.undo')
  assert.equal(notifikasi[1].props.durasi, 8000)
  assert.equal(notifikasi[1].props.tampilkanTutup, true)
  act(() => { notifikasi[1].props.aksi.onClick() })
  assert.equal(dibatalkan, 1)
  assert.equal(h.useToasts.getState().items[1].leaving, true)
})

function konfirmasiPort(tes) {
  const lama = Object.getOwnPropertyDescriptor(globalThis, 'document')
  const root = {}
  globalThis.document = { querySelector: () => root }
  function DialogKonfirmasi() { return null }
  const muat = buatPemuatJsx({ 'src/components/ui/DialogKonfirmasi.jsx': { default: DialogKonfirmasi } }, {
    zustand: require('zustand'),
    'react-i18next': { useTranslation: () => ({ t }) },
    '@phosphor-icons/react': { X: () => null },
    './overlay': { focusPageHeading() {}, lastInputWasKey: () => false, useDismiss() {} },
    './layout': { SectionTitle: () => null },
    './toastLayer': { placeToasts() {} },
  })
  const { ConfirmSheet } = muat('src/components/ui/sheet.tsx')
  let view
  tes.after(() => {
    act(() => view?.unmount())
    if (lama) Object.defineProperty(globalThis, 'document', lama)
    else delete globalThis.document
  })
  return { DialogKonfirmasi, ConfirmSheet, root, render: (props) => act(() => {
    const node = React.createElement(ConfirmSheet, props)
    if (view) view.update(node)
    else view = TestRenderer.create(node)
  }), get props() { return view.root.findByType(DialogKonfirmasi).props } }
}

test('konfirmasi Variants memakai DialogKonfirmasi, target tema, dan membedakan aksi dari batal', async (tes) => {
  const h = konfirmasiPort(tes)
  let aksi = 0, batal = 0
  h.render({ open: true, title: 'Buang partai?', body: 'Tidak bisa dikembalikan.', confirmLabel: 'Buang', onConfirm: () => aksi++, onCancel: () => batal++ })
  assert.equal(h.props.terbuka, true)
  assert.equal(h.props.wadah, h.root)
  assert.equal(h.props.judul, 'Buang partai?')
  assert.equal(h.props.deskripsi, 'Tidak bisa dikembalikan.')
  assert.equal(h.props.labelAksi, 'Buang')
  assert.equal(h.props.labelBatal, 'common.cancel')
  h.props.onAksi()
  h.props.onTerbuka(false)
  assert.equal(aksi, 1)
  assert.equal(batal, 0)
  await Promise.resolve()
  h.props.onTerbuka(false)
  assert.equal(batal, 1)
})

test('pilihan menyerah dua pemain diteruskan sebagai tiga aksi bersama, termasuk batal', (tes) => {
  const h = konfirmasiPort(tes)
  const dipilih = []
  h.render({ open: true, title: 'Menyerah', body: 'Pihak mana yang menyerah?', onCancel: () => dipilih.push('batal'), actions: [
    { label: 'Putih menyerah', onClick: () => dipilih.push('w') },
    { label: 'Hitam menyerah', onClick: () => dipilih.push('b') },
    { label: 'Batal', cancel: true, className: 'col-span-2' },
  ], footerClassName: 'grid grid-cols-2' })
  assert.deepEqual(h.props.aksi.map(({ label, batal }) => [label, batal]), [['Putih menyerah', undefined], ['Hitam menyerah', undefined], ['Batal', true]])
  assert.equal(h.props.aksi[2].kelas, 'col-span-2')
  assert.equal(h.props.kelasFooter, 'grid grid-cols-2')
  h.props.aksi[1].onClick()
  h.props.onTerbuka(false)
  assert.deepEqual(dipilih, ['b'])
  const panel = read('src/components/chess/GamePanel.tsx')
  assert.match(panel, /<ConfirmSheet[\s\S]*actions=\{\[[\s\S]*play\.whiteResigns[\s\S]*play\.blackResigns[\s\S]*common\.cancel/)
})

test('DialogKonfirmasi mempertahankan pasangan bawaan dan bisa menampilkan beberapa pilihan', () => {
  const prim = (tag) => function Primitive({ children, ...props }) { return React.createElement(tag, props, children) }
  const Dialog = buatDialogKonfirmasi({
    AlertDialog: prim('dialog-root'), AlertDialogContent: prim('dialog-content'), AlertDialogHeader: prim('dialog-header'),
    AlertDialogTitle: prim('dialog-title'), AlertDialogDescription: prim('dialog-description'), AlertDialogFooter: prim('dialog-footer'),
    AlertDialogAction: prim('dialog-action'), AlertDialogCancel: prim('dialog-cancel'),
  }).default
  let view
  act(() => { view = TestRenderer.create(React.createElement(Dialog, { terbuka: true, judul: 'Judul', deskripsi: 'Isi', labelBatal: 'Batal', labelAksi: 'Buang' })) })
  assert.deepEqual(view.root.findAllByType('dialog-cancel').map((n) => String(n.children[0])), ['Batal'])
  assert.deepEqual(view.root.findAllByType('dialog-action').map((n) => String(n.children[0])), ['Buang'])
  act(() => view.update(React.createElement(Dialog, { terbuka: true, judul: 'Judul', deskripsi: 'Isi', kelasFooter: 'grid', aksi: [
    { label: 'Putih', onClick() {} }, { label: 'Hitam', onClick() {} }, { label: 'Batal', batal: true, kelas: 'col-span-2' },
  ] })))
  assert.equal(view.root.findByType('dialog-footer').props.className, 'grid')
  assert.deepEqual(view.root.findByType('dialog-footer').findAll((n) => n.type === 'dialog-action' || n.type === 'dialog-cancel').map((n) => String(n.children[0])), ['Putih', 'Hitam', 'Batal'])
  assert.equal(view.root.findByType('dialog-cancel').props.className.includes('col-span-2'), true)
  act(() => view.unmount())
})
