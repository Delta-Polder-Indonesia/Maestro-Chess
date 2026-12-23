import { useEffect, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { PageHeader, Panel } from './kit'

/**
 * Any route the app doesn't know, e.g. an old or mistyped link. A screen whose record is missing (a deleted game,
 * a lesson that no longer exists) passes its own title, body and a way back to its section.
 */
export function NotFound({ title, body, action, href = '/', onHome, aktif = true, pathname }: { title?: string; body?: ReactNode; action?: ReactNode; href?: string; onHome?: () => void; aktif?: boolean; pathname?: string }) {
  const { t } = useTranslation()
  const heading = title ?? t('common.notFoundTitle')
  // Hanya panel terlihat yang boleh mengganti judul dokumen bersama.
  useEffect(() => {
    if (aktif && typeof document !== 'undefined') document.title = `${heading} · Open Chess`
  }, [aktif, heading, pathname])
  return (
    <div className="mx-auto max-w-2xl pb-8">
      <PageHeader title={heading} />
      <div className="px-4 lg:px-6">
        <Panel className="grid justify-items-start gap-4 p-5">
          <p className="text-base text-fg-2 text-pretty">{body ?? t('common.notFoundBody')}</p>
          {action ?? (
            <a href={href} className="btn btn-primary" onClick={onHome ? (event) => {
              if (event.defaultPrevented || (event.button != null && event.button !== 0) || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
              event.preventDefault()
              onHome()
            } : undefined}>
              {t('common.goHome')}
            </a>
          )}
        </Panel>
      </div>
    </div>
  )
}
