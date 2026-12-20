import { type ReactNode, type RefObject } from 'react'
import { useSettings } from '../../settings'
import { botName, type Bot } from './bots'
import { BotAvatar } from './BotAvatar'

/**
 * The screen before a game, shared by the variants: on wide screens the start
 * position, and a panel with that bot, the list to pick from and the start
 * controls.
 *
 * The structure is the open-chess setup layout, but the UI follows this
 * repo's own standard (Pengaturan/TekaTeki): full-bleed page width (no
 * max-width centering), panel as the `GrupPengaturan` card (`rounded-[6px]
 * border-2 border-border bg-backgroundBox`), `border-border` dividers, and
 * text on the Maestro scale (`text-sm font-bold` names, `text-xs leading-4`
 * descriptions, `text-[11px] leading-4` notes, `font-mono tabular-nums`
 * figures) instead of the open-chess sizes.
 */
export function SetupLayout({
  header,
  notices,
  bot,
  preview,
  tagline,
  about,
  extra,
  tabs,
  list,
  optionsExpanded = false,
  optionsHeader,
  optionsDrawer,
  optionsDrawerRef,
  footer,
  children,
}: {
  header: ReactNode
  /** banners between the header and the setup */
  notices?: ReactNode
  bot: Bot
  /** the start position, shown on wide screens only */
  preview: ReactNode
  /** a short secondary line under the bot's name */
  tagline?: ReactNode
  /** the text under the name, cut to three lines; left out when the list already shows it */
  about?: ReactNode
  /** a line below that text */
  extra?: ReactNode
  /** a switch above the list */
  tabs?: ReactNode
  list: ReactNode
  /** Options control row, which slides upward as the bot list collapses. */
  optionsExpanded?: boolean
  optionsHeader?: ReactNode
  optionsDrawer?: ReactNode
  optionsDrawerRef?: RefObject<HTMLDivElement>
  footer: ReactNode
  /** sheets and other overlays */
  children?: ReactNode
}) {
  const lang = useSettings((s) => s.lang)
  return (
    // full-bleed like every Maestro screen; the page fills the panel, the list scrolls on its own
    <div className="flex h-full flex-col">
      {header}
      {notices}
      <div className="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)] gap-5 px-4 pb-4 lg:grid-cols-[minmax(0,1fr)_380px] lg:px-6 lg:pb-6">
        <div className="hidden min-h-0 flex-col lg:flex">
            {/* the board takes the height left over: its width is min(column, leftover
                height), so it can never reach past the page bottom whatever the
                header, notices or window height do */}
            <div className="flex min-h-0 flex-1 justify-center">
              <div className="h-full aspect-square max-w-full">{preview}</div>
            </div>
        </div>

        <div className="flex min-h-0 flex-col overflow-hidden rounded-[6px] border-2 border-border bg-backgroundBox">
          <div className="flex shrink-0 items-center gap-3 border-b border-border p-3 lg:gap-4 lg:p-4">
            <BotAvatar bot={bot} size={56} />
            <div className="min-w-0">
              <div className="text-sm font-bold text-foreground">
                {botName(bot, lang)}{' '}
                <span className="font-mono text-[13px] font-semibold tabular-nums text-foregroundGrey">{bot.elo}</span>
              </div>
              {tagline && <div className="text-xs leading-4 text-foregroundGrey">{tagline}</div>}
              {about && <p className="line-clamp-3 text-xs leading-4 text-foregroundGrey">{about}</p>}
              {extra}
            </div>
          </div>

          {tabs && <div className="shrink-0 border-b border-border p-2 lg:p-3">{tabs}</div>}
          {/* The bot list collapses while the options section grows, carrying its control row upward. */}
          <div
            className={`flex-1 overscroll-contain transition-[max-height,opacity,padding] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              optionsExpanded
                ? 'pointer-events-none min-h-0 max-h-0 overflow-hidden px-3 py-0 opacity-0'
                : 'min-h-[132px] max-h-[2000px] overflow-y-auto p-3 opacity-100'
            }`}
          >
            {list}
          </div>

          {optionsHeader ? (
            <section
              className={`flex flex-col border-t border-border bg-backgroundBox transition-[flex,background-color,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                optionsExpanded ? 'min-h-0 flex-1 border-t-0 bg-transparent' : 'shrink-0'
              }`}
            >
              {optionsHeader}
              <div
                ref={optionsDrawerRef}
                className={`flex min-h-0 flex-col gap-3.5 overflow-hidden opacity-0 transition-[max-height,opacity,padding] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  optionsExpanded ? 'max-h-[420px] flex-1 overflow-y-auto px-3.5 pb-3.5 pt-3 opacity-100' : 'max-h-0 p-0'
                }`}
              >
                {optionsDrawer}
              </div>
            </section>
          ) : null}

          <div className="shrink-0 space-y-3 border-t border-border p-3 lg:p-4">{footer}</div>
        </div>
      </div>
      {children}
    </div>
  )
}
