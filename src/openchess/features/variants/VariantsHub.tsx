import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { PageHeader, SectionTitle } from '../../ui/kit'
import { FAMILIES, VARIANTS, type Family, type Variant } from './catalog'
import { parsePosition } from './fen'
import { VariantBoard } from './VariantBoard'
import { VariantResumeCard, useVariantLive } from './ResumeCard'

/**
 * The variants hub, grouped per family as tabs: a vertical nav on the left
 * (the same pattern as the Pengaturan screen — row on phones, column with a
 * right border from `sm:` up) and the active family's cards on the right.
 * The root is bounded by the workspace panel (`h-full` + `overflow-hidden`),
 * the nav never wraps, and both columns keep their scroll safety bars hidden
 * (`scrollbar-width: none`), so nothing spills below its area and a vertical
 * scrollbar never appears.
 */
export default function VariantsHub() {
  const { t } = useTranslation()
  const { live, discard, sheet } = useVariantLive()
  const [keluarga, setKeluarga] = useState<Family>(FAMILIES[0])
  return (
    <div className="mx-auto flex h-full max-w-5xl flex-col overflow-hidden">
      <PageHeader title={t('variants.title')} />
      <div className="flex min-h-0 flex-1 flex-col px-4 pb-3 sm:flex-row lg:px-6">
        <nav
          role="tablist"
          aria-orientation="vertical"
          aria-label={t('variants.title')}
          data-uji="tablist-keluarga"
          className="flex w-full shrink-0 flex-row overflow-x-auto border-b border-border [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:w-fit sm:flex-col sm:overflow-x-hidden sm:overflow-y-auto sm:border-b-0 sm:border-r sm:pl-1"
        >
          {FAMILIES.map((f) => {
            const dipilih = f === keluarga
            return (
              <button
                key={f}
                type="button"
                role="tab"
                id={`tab-keluarga-${f}`}
                aria-selected={dipilih}
                aria-controls={`panel-keluarga-${f}`}
                data-uji={`tab-keluarga-${f}`}
                onClick={() => setKeluarga(f)}
                className={`relative flex shrink-0 items-center gap-2.5 px-3 py-2.5 text-left text-[14px] leading-5 transition-colors ${
                  dipilih
                    ? 'font-medium text-backgroundBoxBoxHighlighted'
                    : 'font-semibold text-foregroundGrey hover:bg-backgroundBoxBox hover:text-foreground'
                }`}
              >
                <span className="truncate">{t(`variants.family.${f}.name`)}</span>
                {dipilih ? (
                  <span aria-hidden="true" className="absolute bottom-0 left-0 right-0 h-[2px] bg-backgroundBoxBoxHighlighted sm:left-auto sm:top-0 sm:h-auto sm:w-[2px]" />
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
