import { type ReactNode } from 'react'
import { useSettings } from '../../settings'
import { botName, type Bot } from './bots'
import { botLine } from './botChat'
import { BotAvatar } from './BotAvatar'

/**
 * Bot setup panel based on the compact Chess.com Play Bots composition.
 * The greeting/profile area and footer stay fixed; only the category/options
 * content scrolls, including on short mobile viewports.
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
  notices?: ReactNode
  bot: Bot
  preview: ReactNode
  tagline?: ReactNode
  about?: ReactNode
  extra?: ReactNode
  tabs?: ReactNode
  list: ReactNode
  footer: ReactNode
  children?: ReactNode
}) {
  const lang = useSettings((s) => s.lang)
  const greeting = botLine(bot, 'greet', lang)

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0">{header}</div>
      {notices}
      <div className="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)] gap-5 px-3 pb-3 lg:grid-cols-[minmax(0,1fr)_380px] lg:px-6 lg:pb-6">
        <div className="hidden min-h-0 flex-col lg:flex">
          <div className="flex min-h-0 flex-1 justify-center">
            <div className="h-full aspect-square max-w-full">{preview}</div>
          </div>
        </div>

        <section
          aria-label={botName(bot, lang)}
          className="flex min-h-0 min-w-0 flex-col overflow-hidden bg-transparent"
        >
          <div className="shrink-0 px-1 pb-3 pt-1">
            <div className="flex items-center gap-2.5">
              <BotAvatar bot={bot} size={58} />
              <p className="flex min-h-[64px] min-w-0 flex-1 items-center rounded-xl bg-[#d6d6d6] px-4 py-3 text-sm leading-5 text-[#202020] shadow-sm">
                {greeting}
              </p>
            </div>
            <div className="mt-2 flex min-h-6 items-center gap-2">
              <h2 className="truncate text-base font-bold text-fg">{botName(bot, lang)}</h2>
              <span className="font-mono text-sm tabular-nums text-fg-3">{bot.elo}</span>
            </div>
            {tagline && <div className="mt-0.5 text-xs text-fg-3">{tagline}</div>}
            {about && <p className="mt-1 line-clamp-2 text-xs leading-4 text-fg-3">{about}</p>}
            {extra}
          </div>

          {tabs && <div className="shrink-0 px-1 pb-2">{tabs}</div>}
          <div
            className="min-h-[132px] min-w-0 flex-1 overflow-y-auto overscroll-contain px-1 pb-2"
            style={{ scrollbarGutter: 'stable' }}
          >
            {list}
          </div>

          <div className="shrink-0 bg-transparent px-1 pb-1 pt-3">
            {footer}
          </div>
        </section>
      </div>
      {children}
    </div>
  )
}
