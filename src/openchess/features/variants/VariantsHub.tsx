import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { PageHeader, SectionTitle } from '../../ui/kit'
import { FAMILIES, VARIANTS, type Family, type Variant } from './catalog'
import { parsePosition } from './fen'
import { VariantBoard } from './VariantBoard'
import { VariantResumeCard, useVariantLive } from './ResumeCard'

/**
 * The variants hub, grouped per family as tabs instead of one long scrolling
 * page: the tab bar and the active family's cards are bounded by the screen
 * (`h-full` + `overflow-hidden` on the root, `min-h-0` on the panel), so the
 * content never spills below its area and the workspace never grows a vertical
 * scrollbar. The card panel keeps `overflow-y-auto` only as a safety net for
 * very short viewports, with the bar hidden (`scrollbar-width: none`), so a
 * scrollbar never appears either way.
 */
export default function VariantsHub() {
  const { t } = useTranslation()
  const { live, discard, sheet } = useVariantLive()
  const [keluarga, setKeluarga] = useState<Family>(FAMILIES[0])
  return (
    <div className="mx-auto flex h-full max-w-5xl flex-col overflow-hidden">
      <PageHeader title={t('variants.title')} />
      <div className="flex min-h-0 flex-1 flex-col px-4 pb-3 lg:px-6">
        {/* one tab per family; nowrap keeps the bar on a single row (never growing downward) */}
        <div
          role="tablist"
          data-uji="tablist-keluarga"
          aria-label={t('variants.title')}
          className="-mx-1 flex shrink-0 flex-nowrap gap-1 overflow-x-auto px-1 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {FAMILIES.map((f) => (
            <button
              key={f}
              type="button"
              role="tab"
              id={`tab-keluarga-${f}`}
              aria-selected={f === keluarga}
              aria-controls={`panel-keluarga-${f}`}
              data-uji={`tab-keluarga-${f}`}
              onClick={() => setKeluarga(f)}
              className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-ui transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-hi ${
                f === keluarga ? 'bg-raise font-semibold text-fg' : 'font-medium text-fg-3 hover:bg-raise hover:text-fg'
              }`}
            >
              {t(`variants.family.${f}.name`)}
            </button>
          ))}
        </div>
        <div
          role="tabpanel"
          data-uji="panel-keluarga"
          id={`panel-keluarga-${keluarga}`}
          aria-labelledby={`tab-keluarga-${keluarga}`}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <p className="-mt-1 max-w-[65ch] text-fg-2 text-pretty">{t('variants.intro')}</p>
          {live && <VariantResumeCard live={live} onDiscard={discard} />}
          <section aria-labelledby={`family-${keluarga}`} className="mt-4">
            <SectionTitle id={`family-${keluarga}`}>{t(`variants.family.${keluarga}.name`)}</SectionTitle>
            <p className="mb-3 text-ui text-fg-3 text-pretty">{t(`variants.family.${keluarga}.hint`)}</p>
            {/* two columns: a family of five ends with a card as wide as the row instead of a lone one */}
            <ul role="list" className="grid gap-3 sm:grid-cols-2 sm:[&>li:last-child:nth-child(odd)]:col-span-2">
              {VARIANTS.filter((v) => v.family === keluarga).map((v) => (
                <VariantCard key={v.id} variant={v} />
              ))}
            </ul>
          </section>
        </div>
      </div>
      {sheet}
    </div>
  )
}

function VariantCard({ variant }: { variant: Variant }) {
  const { t } = useTranslation()
  const position = useMemo(() => parsePosition(variant.fen), [variant.fen])
  return (
    <li className="relative flex gap-3 rounded-ui-lg bg-panel p-3 hover:bg-raise">
      {/* a picture of the start position in a fixed square, whatever the board's shape: not for playing here */}
      <div className="pointer-events-none size-24 shrink-0" aria-hidden inert>
        <VariantBoard position={position} fairy={variant.fairy} marks={variant.marks} preview />
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="font-bold leading-tight">
          {/* the link covers the card; its focus ring is drawn on that cover so it wraps the whole card */}
          <Link
            to={`/variants/${variant.id}`}
            className="after:absolute after:inset-0 after:rounded-ui-lg focus-visible:outline-none! focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-accent-hi focus-visible:after:outline-solid"
            data-testid={`variant-${variant.id}`}
          >
            {t(`variants.v.${variant.id}.name`)}
          </Link>
        </h3>
        <div className="tabular text-xs text-fg-3">
          {position.width}×{position.height}
        </div>
        <p className="mt-1 max-w-[65ch] text-sm leading-snug text-fg-2 text-pretty">{t(`variants.v.${variant.id}.rule`)}</p>
      </div>
    </li>
  )
}
