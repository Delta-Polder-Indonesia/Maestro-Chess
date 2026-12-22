import { useLayoutEffect, useMemo, useState } from 'react'
import { create } from 'zustand'
import { useTranslation } from 'react-i18next'
import Notifikasi from '../../../components/ui/Notifikasi.jsx'
import { ConfirmHost } from './sheet'
import { createToastLayer, placeToasts, setToastLayer, watchModals } from './toastLayer'

/* Toasts */
type ToastTone = 'info' | 'error' | 'success'
interface ToastItem {
  id: number
  text: string
  tone: ToastTone
  /** shows an Undo button; the action it reverses has already happened */
  undo?: () => void
  leaving: boolean
}
interface ToastState {
  items: ToastItem[]
  push: (text: string, tone?: ToastTone, options?: { undo?: () => void }) => number
  dismiss: (id: number) => void
}
let tid = 0
export const useToasts = create<ToastState>((set, get) => ({
  items: [],
  push: (text, tone = 'info', options = {}) => {
    const id = ++tid
    set((s) => ({ items: [...s.items, { id, text, tone, undo: options.undo, leaving: false }] }))
    return id
  },
  dismiss: (id) => {
    if (!get().items.some((i) => i.id === id && !i.leaving)) return
    set((s) => ({ items: s.items.map((i) => (i.id === id ? { ...i, leaving: true } : i)) }))
    // the exit fade runs before the toast leaves the page
    setTimeout(() => set((s) => ({ items: s.items.filter((i) => i.id !== id) })), 150)
  },
}))

/**
 * The shared Maestro notification owns presentation and timing. Errors and Undo keep their longer window so the action can be used.
 * Pass `undo` for an action that already happened and can be reversed (deleting a game).
 */
export const toast = (text: string, tone?: ToastTone, options?: { undo?: () => void }) => useToasts.getState().push(text, tone, options)

function ToastView({ item, layer }: { item: ToastItem; layer: HTMLElement }) {
  const { t } = useTranslation()
  const dismiss = useToasts((s) => s.dismiss)
  const pesan = useMemo(() => ({ teks: item.text, jenis: item.tone === 'error' ? 'gagal' as const : item.tone === 'success' ? 'sukses' as const : 'info' as const }), [item.text, item.tone])
  const aksi = useMemo(() => item.undo ? {
    label: t('common.undo'),
    onClick: () => { item.undo?.(); dismiss(item.id) },
  } : undefined, [item.undo, item.id, dismiss, t])
  return (
    <Notifikasi
      wadah={layer}
      pesan={pesan}
      aktif={!item.leaving}
      onTutup={() => dismiss(item.id)}
      tampilkanTutup={item.tone === 'error' || !!item.undo}
      labelTutup={t('common.close')}
      aksi={aksi}
      durasi={item.tone === 'error' || item.undo ? 8000 : undefined}
    />
  )
}

export function Toaster() {
  const items = useToasts((s) => s.items)
  const [layer] = useState(createToastLayer)
  useLayoutEffect(() => {
    setToastLayer(layer)
    placeToasts()
    const observer = watchModals()
    return () => {
      observer.disconnect()
      layer.remove()
      setToastLayer(null)
    }
  }, [layer])
  // a dialog removed while open says nothing: a new toast still finds its place
  useLayoutEffect(() => placeToasts(), [items])
  return (
    <>
      {items.map((item) => <ToastView key={item.id} item={item} layer={layer} />)}
      <ConfirmHost />
    </>
  )
}
