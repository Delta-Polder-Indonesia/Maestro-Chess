import { type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { CaretRight, WarningCircle } from '@phosphor-icons/react'
import Back from '../svg/ikon/back.jsx'

/** The parent route, for a back button opened from a deep link with no history. */
function parentPath(path: string): string {
  const parts = path.split('/').filter(Boolean)
  return '/' + parts.slice(0, -1).join('/')
}

/** Whether a legacy in-app history index says an earlier entry exists. */
export const previousIsInApp = () => ((window.history.state as { idx?: number } | null)?.idx ?? 0) > 0

function replaceHash(path: string) {
  if (window.location.hash === `#${path}`) return
  window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.search}#${path}`)
  window.dispatchEvent?.(new Event('hashchange'))
}

/**
 * `back`: true for the parent route, or the path of the parent section. The arrow always opens
 * that parent in place of the current entry: undoing history instead would jump back into the
 * game screen after "new game" (Play → setup), so the arrow pointed into the board instead of
 * up to the variant list. Replacing leaves no loop behind, from a deep link or a return alike.
 */
export function PageHeader({ title, back, right, onBack }: { title: string; back?: boolean | string; right?: ReactNode; onBack?: () => void }) {
  const { t } = useTranslation()
  const goBack = () => {
    if (onBack) { onBack(); return }
    const hash = window.location.hash.startsWith('#/');
    if (typeof back === 'string') {
      if (hash || /^\/(variants|review)(\/|$)/.test(back)) replaceHash(back);
      else window.location.replace(back);
      return;
    }
    const path = parentPath(hash ? window.location.hash.slice(1) : window.location.pathname);
    if (hash) replaceHash(path);
    else window.location.replace(path);
  }
  return (
    <header className="flex items-center gap-2 px-4 pb-3 pt-4 lg:px-6 lg:pt-6">
      {back && (
        <button className="btn btn-ghost btn-icon -ml-2" onClick={goBack} aria-label={t('common.back')} title={t('common.back')}>
          <Back />
        </button>
      )}
      <h1 tabIndex={-1} className="min-w-0 text-xl font-extrabold lg:text-2xl">
        {title}
      </h1>
      <div className="ml-auto flex items-center gap-2">{right}</div>
    </header>
  )
}

export function Panel({ children, className = '', as: Tag = 'section' }: { children: ReactNode; className?: string; as?: 'section' | 'div' | 'li' }) {
  return <Tag className={`rounded-ui-lg bg-panel ${className}`}>{children}</Tag>
}

/** The title of a section or panel (an h2): one size and weight on every page. Spacing comes from `className`. */
export function SectionTitle({ children, className = '', id, tabIndex }: { children: ReactNode; className?: string; id?: string; tabIndex?: number }) {
  return (
    <h2 id={id} tabIndex={tabIndex} className={`text-lg font-bold ${className}`}>
      {children}
    </h2>
  )
}

/** The chevron that ends a row which opens something: one size for every list. */
export function RowChevron() {
  return <CaretRight size={20} className="shrink-0 text-fg-3" aria-hidden />
}

/**
 * The one "show more" control of a list: a button in a strip at the bottom of the list's panel.
 * `expanded` is for a button that also folds the list back ("Show less").
 */
export function ShowMore({ children, onClick, disabled, expanded }: { children: ReactNode; onClick: () => void; disabled?: boolean; expanded?: boolean }) {
  return (
    <div className="border-t border-line p-3 text-center">
      <button className="btn" aria-expanded={expanded} disabled={disabled} onClick={onClick}>
        {children}
      </button>
    </div>
  )
}

/** What failed, with an icon and, when repeating it can help, Retry. Announced as an alert. */
export function ErrorNotice({ text, onRetry, id, className = '' }: { text: string; onRetry?: () => void; id?: string; className?: string }) {
  const { t } = useTranslation()
  return (
    <div id={id} role="alert" className={`flex flex-wrap items-center gap-x-3 gap-y-2 ${className}`}>
      <p className="flex items-start gap-1.5 text-ui font-semibold text-danger wrap-anywhere">
        <WarningCircle size={18} weight="bold" className="mt-0.5 shrink-0" aria-hidden />
        {text}
      </p>
      {onRetry && (
        <button type="button" className="btn min-h-9 px-3 text-ui" onClick={onRetry}>
          {t('common.retry')}
        </button>
      )}
    </div>
  )
}

/** A whole card that is a link: the panel lightens on hover. */
export function LinkCard({ to, className = '', children }: { to: string; className?: string; children: ReactNode }) {
  return (
    // block and rounded so the focus ring follows the card
    <a href={to} className="group block h-full rounded-ui-lg">
      <Panel className={`group-hover:bg-raise ${className}`}>{children}</Panel>
    </a>
  )
}

/* Sizes of LinkRow: `box` wraps the icon (none for compact rows, whose icon stands alone). */
const LINK_ROW = {
  hero: {
    card: 'gap-4 p-5',
    box: 'grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-accent shadow-[0_3px_0_0_var(--accent-lo)]',
    title: 'text-xl font-extrabold',
    sub: 'text-fg-2',
    caret: 24,
  },
  row: {
    card: 'gap-4 p-4',
    box: 'grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-raise text-accent-mark',
    title: 'text-lg font-extrabold',
    sub: 'text-ui text-fg-2',
    caret: 22,
  },
  compact: { card: 'gap-3 p-4', box: '', title: 'font-semibold', sub: 'text-sm text-fg-3', caret: 20 },
} as const

/** A link card laid out as a row: icon, title, optional subtitle and a chevron. */
export function LinkRow({
  to,
  icon,
  title,
  sub,
  size = 'row',
  subClassName = '',
}: {
  to: string
  icon: ReactNode
  title: ReactNode
  sub?: ReactNode
  size?: keyof typeof LINK_ROW
  /** extra classes for the subtitle, e.g. truncate or tabular */
  subClassName?: string
}) {
  const s = LINK_ROW[size]
  return (
    <LinkCard to={to} className={`flex items-center ${s.card}`}>
      {s.box ? <span className={s.box}>{icon}</span> : icon}
      <span className="min-w-0 flex-1">
        <span className={`block ${s.title}`}>{title}</span>
        {sub != null && <span className={`block ${s.sub} ${subClassName}`}>{sub}</span>}
      </span>
      <CaretRight size={s.caret} className="text-fg-3" />
    </LinkCard>
  )
}

/**
 * A thin bar filled to `value / max`. With a `label` it is announced as a progressbar;
 * without one it is decorative, for rows that already show the figure as text.
 */
export function ProgressBar({ value, max = 1, label, className = '' }: { value: number; max?: number; label?: string; className?: string }) {
  const ratio = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0
  const a11y = label ? { role: 'progressbar', 'aria-label': label, 'aria-valuenow': value, 'aria-valuemin': 0, 'aria-valuemax': max } : { 'aria-hidden': true }
  return (
    <div className={`h-2 overflow-hidden rounded-full bg-raise-2 ${className}`} {...a11y}>
      <div
        className="h-full origin-left rounded-full bg-accent-mark transition-transform duration-200 motion-reduce:transition-none"
        style={{ transform: `scaleX(${ratio})` }}
      />
    </div>
  )
}

export function Segmented<T extends string | number>({
  value,
  options,
  onChange,
  className = '',
  label,
}: {
  value: T
  options: { value: T; label: ReactNode }[]
  onChange: (v: T) => void
  className?: string
  /** accessible name when no visible heading names the choice */
  label?: string
}) {
  // radio-group keys: arrows move the choice (and keep them from stepping a board behind it)
  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
    if (!step) return
    e.preventDefault()
    e.stopPropagation()
    const i = options.findIndex((o) => o.value === value)
    const next = (i + step + options.length) % options.length
    onChange(options[next].value)
    ;(e.currentTarget.children[next] as HTMLElement | undefined)?.focus()
  }
  return (
    <div className={`flex gap-2 ${className}`} role="radiogroup" aria-label={label} onKeyDown={onKeyDown}>
      {options.map((o) => (
        // the footer's secondary button, one per choice: 36px tall, its own border, ring on the pick
        <button
          key={String(o.value)}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          tabIndex={o.value === value ? 0 : -1}
          onClick={() => onChange(o.value)}
          className={`relative flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-borderRoundness border border-border bg-backgroundDropdown px-3 text-[13px] font-medium text-foregroundGrey transition-colors hover:bg-backgroundBoxBoxHover hover:text-foreground before:absolute before:inset-x-0 before:-inset-y-1 before:content-[''] disabled:cursor-not-allowed disabled:opacity-40 ${
            o.value === value ? 'ring-1 ring-foregroundGrey text-foreground' : ''
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <label className="flex cursor-pointer select-none items-center justify-between gap-4 py-3">
      <span>
        <span className="block font-semibold">{label}</span>
        {hint && <span className="block text-sm text-fg-3">{hint}</span>}
      </span>
      {/* 44×26 track; the border keeps the track's edge at 3:1 in both states (the light accent alone is 2.4:1) */}
      <button
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-[26px] w-11 shrink-0 rounded-full border ${checked ? 'border-accent-lo bg-accent' : 'border-line-strong bg-raise-2'}`}
      >
        <span
          className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 ease-(--ease-out) motion-reduce:transition-none"
          style={{ transform: `translateX(${checked ? 18 : 0}px)` }}
        />
      </button>
    </label>
  )
}


/** What is missing in one line, and the action that fills it. */
export function EmptyState({ icon, text, children, className = '' }: { icon?: ReactNode; text: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <div className={`flex flex-col items-start gap-3 p-4 ${className}`}>
      {icon && (
        <span className="text-fg-3" aria-hidden>
          {icon}
        </span>
      )}
      <p className="text-fg-2 text-pretty">{text}</p>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  )
}
