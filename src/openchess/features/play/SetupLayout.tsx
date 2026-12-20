import { type ReactNode } from 'react'
import { useSettings } from '../../settings'
import { botName, type Bot } from './bots'
import { botLine } from './botChat'
import { BotAvatar } from './BotAvatar'

/**
 * Shared setup screen: the board stays on the left on wide screens while the
 * single opponent panel owns its scroll area. Header, selected opponent and
 * footer never move when the bot list or options view is scrolled.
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
  footer: ReactNode
  /** sheets and other overlays */
  children?: ReactNode
}) {
  const lang = useSettings((s) => s.lang)
  const greeting = botLine(bot, 'greet', lang)
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0">{header}</div>
      {notices}
      <div className="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)] gap-5 px-4 pb-4 lg:grid-cols-[minmax(0,1fr)_380px] lg:px-6 lg:pb-6">
        <div className="hidden min-h-0 flex-col lg:flex">
          <div className="flex min-h-0 flex-1 justify-center">
            <div className="h-full aspect-square max-w-full">{preview}</div>
          </div>
        </div>

        <section
          aria-label={botName(bot, lang)}
          className="flex min-h-0 flex-col overflow-hidden rounded-[6px] border-2 border-border bg-backgroundBox"
        >
          <div className="flex shrink-0 items-start gap-3 border-b border-border p-3 lg:gap-4 lg:p-4">
            <BotAvatar bot={bot} size={67} />
            <div className="min-w-0 flex-1">
              <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <h2 className="min-w-0 truncate text-sm font-bold text-foreground">{botName(bot, lang)}</h2>
                <span className="font-mono text-[13px] font-semibold tabular-nums text-foregroundGrey">{bot.elo}</span>
              </div>
              {tagline && <div className="text-xs leading-4 text-foregroundGrey">{tagline}</div>}
              <p className="mt-1.5 rounded-md border border-border bg-background px-2.5 py-1.5 text-xs leading-4 text-foregroundGrey">
                {greeting}
              </p>
              {about && <p className="mt-1.5 line-clamp-3 text-xs leading-4 text-foregroundGrey">{about}</p>}
              {extra}
            </div>
          </div>

          {tabs && <div className="shrink-0 border-b border-border p-2 lg:p-3">{tabs}</div>}
          <div
            className="min-h-[132px] min-w-0 flex-1 overflow-y-auto overscroll-contain p-3"
            style={{ scrollbarGutter: 'stable' }}
          >
            {list}
          </div>

          <div className="shrink-0 space-y-3 border-t border-border bg-backgroundBox p-3 lg:p-4">{footer}</div>
        </section>
      </div>
      {children}
    </div>
  )
}
