import { useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { PageHeader } from '../../components/ui/permainan.js'
import { FAMILIES, VARIANTS, type Family, type Variant } from './catalog'
import { parsePosition } from './fen'
import { VariantBoard } from './VariantBoard'
import { VariantResumeCard, useVariantLive } from './ResumeCard'
import { variantHref, variantLinkClick, type VariantNavigation } from './links'

// Tailwind's sm breakpoint (640px) switches the tab row to a column.
function mediaTab() {
  const query = '(min-width: 640px)'
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') return window.matchMedia(query)
  return typeof globalThis.matchMedia === 'function' ? globalThis.matchMedia(query) : null
}
const tabVertikal = () => Boolean(mediaTab()?.matches)
const tabServer = () => false
function langganTab(ubah: () => void) {
  const media = mediaTab()
  if (media?.addEventListener) {
    media.addEventListener('change', ubah)
    return () => media.removeEventListener?.('change', ubah)
  }
  if (media?.addListener) {
    media.addListener(ubah)
    return () => media.removeListener?.(ubah)
  }
  return () => {}
}

/**
 * The variants hub, grouped per family as tabs. The geometry mirrors
 * LayarPengaturan exactly: the row runs full-bleed (no max-width centering)
 * with its right padding canceled the way that screen cancels PanelLayar's
 * (`-mr`), the nav is `sm:w-[200px]` with a right border, and the content
 * column keeps `pl-1 pr-3` / `sm:pl-4 sm:pr-5`. The active family's cards sit
 * inside a panel with a header (`text-sm font-bold` + `text-xs leading-4`).
 * The root is bounded by the
 * workspace panel (`h-full` + `overflow-hidden`) and both columns keep their
 * scroll bars hidden (`scrollbar-width: none`), so nothing spills below its
 * area and a vertical scrollbar never appears.
 */
export default function VariantsHub({ scope, onNavigasi }: { scope?: string; onNavigasi?: VariantNavigation }) {
  const { t } = useTranslation()
  const { live, discard, sheet } = useVariantLive(scope)
  const [keluarga, setKeluarga] = useState<Family>(FAMILIES[0])
  const vertikal = useSyncExternalStore(langganTab, tabVertikal, tabServer)
  const tombol = useRef<(HTMLButtonElement | null)[]>([])

  function navigasi(event: KeyboardEvent<HTMLButtonElement>, indeks: number) {
    const arah = event.key === 'ArrowLeft' || (vertikal && event.key === 'ArrowUp') ? -1
      : event.key === 'ArrowRight' || (vertikal && event.key === 'ArrowDown') ? 1 : 0
    if (!arah && event.key !== 'Home' && event.key !== 'End') return
    event.preventDefault()
    const berikut = event.key === 'Home' ? 0 : event.key === 'End' ? FAMILIES.length - 1
      : (indeks + arah + FAMILIES.length) % FAMILIES.length
    setKeluarga(FAMILIES[berikut])
    tombol.current[berikut]?.focus()
  }

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <PageHeader title={t('variants.title')} />
      <div className="-mr-4 flex min-h-0 flex-1 flex-col overflow-hidden px-4 pb-3 sm:flex-row lg:-mr-6 lg:px-6">
        <nav
          role="tablist"
          aria-orientation={vertikal ? 'vertical' : 'horizontal'}
          aria-label={t('variants.title')}
          data-uji="tablist-keluarga"
          className="flex w-full shrink-0 flex-row overflow-x-auto border-b border-line [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:w-[200px] sm:flex-col sm:overflow-x-hidden sm:overflow-y-auto sm:border-b-0 sm:border-r sm:pl-1"
        >
          {FAMILIES.map((f, indeks) => {
            const dipilih = f === keluarga
            return (
              <button
                key={f}
                ref={(node) => { tombol.current[indeks] = node }}
                type="button"
                role="tab"
                id={`tab-keluarga-${f}`}
                aria-selected={dipilih}
                aria-controls={`panel-keluarga-${f}`}
                tabIndex={dipilih ? 0 : -1}
                data-uji={`tab-keluarga-${f}`}
                onClick={() => setKeluarga(f)}
                onKeyDown={(event) => navigasi(event, indeks)}
                className={`relative flex shrink-0 items-center gap-2.5 px-3 py-2.5 text-left text-ui transition-colors ${
                  dipilih
                    ? 'bg-raise font-semibold text-fg'
                    : 'font-medium text-fg-2 hover:bg-raise/60 hover:text-fg'
                }`}
              >
                <span className="truncate">{t(`variants.family.${f}.name`)}</span>
                {dipilih ? (
                  <span aria-hidden="true" className="absolute bottom-0 left-0 right-0 h-[2px] bg-accent sm:left-auto sm:top-0 sm:h-auto sm:w-[2px]" />
                ) : null}
              </button>
            )
          })}
        </nav>
        <div
          role="tabpanel"
          data-uji="panel-keluarga"
          id={`panel-keluarga-${keluarga}`}
          aria-labelledby={`tab-keluarga-${keluarga}`}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-4 pl-1 pr-3 pt-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:pl-4 sm:pr-5 sm:pt-0"
        >
          <div className="flex flex-col gap-3">
            {live && <VariantResumeCard live={live} onDiscard={discard} onNavigasi={onNavigasi} />}
            <section aria-labelledby={`family-${keluarga}`} className="overflow-hidden rounded-ui-lg border border-line bg-panel">
              <div className="border-b border-line px-4 py-3">
                <h2 id={`family-${keluarga}`} className="text-sm font-bold text-fg">
                  {t(`variants.family.${keluarga}.name`)}
                </h2>
                <p className="mt-0.5 text-xs leading-4 text-fg-2">{t(`variants.family.${keluarga}.hint`)}</p>
              </div>
              <div className="px-4 pb-4 pt-3">
                {/* two columns: a family of five ends with a card as wide as the row instead of a lone one */}
                <ul role="list" className="grid gap-3 sm:grid-cols-2 sm:[&>li:last-child:nth-child(odd)]:col-span-2">
                  {VARIANTS.filter((v) => v.family === keluarga).map((v) => (
                    <VariantCard key={v.id} variant={v} onNavigasi={onNavigasi} />
                  ))}
                </ul>
              </div>
            </section>
          </div>
        </div>
      </div>
      {sheet}
    </div>
  )
}

function VariantCard({ variant, onNavigasi }: { variant: Variant; onNavigasi?: VariantNavigation }) {
  const { t } = useTranslation()
  const position = useMemo(() => parsePosition(variant.fen), [variant.fen])
  const path = `/variants/${variant.id}`
  return (
    <li className="relative flex gap-3 rounded-ui-lg border border-line bg-raise/40 p-3 transition-colors hover:bg-raise">
      {/* a picture of the start position in a fixed square, whatever the board's shape: not for playing here */}
      <div className="pointer-events-none size-24 shrink-0 overflow-hidden rounded-md" aria-hidden inert>
        <VariantBoard position={position} fairy={variant.fairy} marks={variant.marks} preview />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <h3 className="text-ui font-bold leading-tight">
            {/* the link covers the card; its focus ring is drawn on that cover so it wraps the whole card */}
            <a
              href={variantHref(path)}
              onClick={onNavigasi ? (event) => variantLinkClick(event, () => onNavigasi(path)) : undefined}
              className="after:absolute after:inset-0 after:rounded-ui-lg focus-visible:outline-none! focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-accent-hi focus-visible:after:outline-solid"
              data-testid={`variant-${variant.id}`}
            >
              {t(`variants.v.${variant.id}.name`)}
            </a>
          </h3>
          <span className="tabular rounded bg-raise-2 px-1.5 py-0.5 text-[11px] font-semibold leading-none text-fg-2">
            {position.width}×{position.height}
          </span>
        </div>
        <p className="mt-1.5 max-w-[65ch] text-sm leading-snug text-fg-2 text-pretty">{t(`variants.v.${variant.id}.rule`)}</p>
      </div>
    </li>
  )
}
