import { type ReactNode, type RefObject } from 'react'
import { useSettings } from '../../settings'
import { botName, type Bot } from './bots'
import { BotAvatar } from './BotAvatar'

/** Shared responsive setup surface, restyled around the supplied Play Bots panel reference. */
export function SetupLayout({
  header, notices, bot, preview, tagline, about, extra, tabs, list,
  optionsExpanded = false, optionsHeader, optionsDrawer, optionsDrawerRef, footer, children,
}: {
  header: ReactNode; notices?: ReactNode; bot: Bot; preview: ReactNode; tagline?: ReactNode; about?: ReactNode; extra?: ReactNode
  tabs?: ReactNode; list: ReactNode; optionsExpanded?: boolean; optionsHeader?: ReactNode; optionsDrawer?: ReactNode
  optionsDrawerRef?: RefObject<HTMLDivElement>; footer: ReactNode; children?: ReactNode
}) {
  const lang = useSettings((s) => s.lang)
  const greet = bot.says?.greet?.[lang === 'es' ? 'es' : 'en']?.[0] ?? bot.bio.en
  return (
    <div className="flex h-full min-h-0 flex-col">
      {header}
      {notices}
      <main className="grid min-h-0 flex-1 grid-cols-1 gap-4 px-3 pb-3 sm:px-4 sm:pb-4 lg:grid-cols-[minmax(0,1fr)_minmax(340px,400px)] lg:gap-6 lg:px-6 lg:pb-6">
        <div className="hidden min-h-0 items-center justify-center lg:flex"><div className="aspect-square h-full max-h-full max-w-full">{preview}</div></div>
        <section className="setup-panel flex min-h-0 flex-col overflow-hidden" aria-label={`${botName(bot, lang)} setup`}>
          <div className="setup-panel-heading">
            <span className="setup-panel-mark" aria-hidden="true">♟</span>
            <h2>{lang === 'id' ? 'Main Lawan Bot' : 'Play Bots'}</h2>
          </div>
          <div className="setup-bot-profile">
            <div className="setup-bot-intro">
              <BotAvatar bot={bot} size={62} className="setup-bot-avatar" />
              <div className="setup-speech-bubble">{greet}</div>
            </div>
            <div className="setup-bot-name">
              <strong>{botName(bot, lang)}</strong><span>{bot.elo}</span>
            </div>
            {tagline && <p className="setup-tagline">{tagline}</p>}
            {about && <p className="setup-about">{about}</p>}
            {extra}
          </div>
          {tabs && <div className="shrink-0 border-b border-white/10 px-3 py-2">{tabs}</div>}
          <div className={`setup-list ${optionsExpanded ? 'is-collapsed' : ''}`} aria-hidden={optionsExpanded}>
            <div className="min-h-0 overflow-y-auto overscroll-contain px-3.5 pb-4 pt-1">{list}</div>
          </div>
          {optionsHeader && (
            <section className={`setup-options ${optionsExpanded ? 'is-expanded' : ''}`}>
              <div className="setup-options-row">{optionsHeader}</div>
              <div ref={optionsDrawerRef} className={`setup-drawer ${optionsExpanded ? 'is-open' : ''}`} inert={!optionsExpanded}>
                <div className="space-y-4 px-3.5 pb-4 pt-3">{optionsDrawer}</div>
              </div>
            </section>
          )}
          <footer className="setup-panel-footer">{footer}</footer>
        </section>
      </main>
      {children}
    </div>
  )
}
