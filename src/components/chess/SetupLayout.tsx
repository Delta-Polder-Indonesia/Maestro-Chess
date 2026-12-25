import { type ReactNode, type RefObject } from 'react'
import { useTranslation } from 'react-i18next'
import { IkonRobot } from '../svg/index.js'
import { useGameLanguage } from '../../modul/sesi/permainan'
import { botName, type Bot } from '../../modul/permainan/bots'
import { localize, localizeList } from '../../lib/terjemahan/kontenPermainan'
import { BotAvatar } from './BotAvatar'

/** Shared responsive setup surface, restyled around the supplied Play Bots panel reference. */
interface SetupPanelProps {
  bot: Bot; tabs?: ReactNode; list: ReactNode; optionsExpanded?: boolean; optionsHeader?: ReactNode; optionsDrawer?: ReactNode
  optionsDrawerRef?: RefObject<HTMLDivElement>; footer: ReactNode
}

/** The reference panel alone, so another feature can keep its own native board beside it. */
export function SetupPanel({ bot, tabs, list, optionsExpanded = false, optionsHeader, optionsDrawer, optionsDrawerRef, footer }: SetupPanelProps) {
  const { t } = useTranslation()
  const lang = useGameLanguage()
  const greet = bot.says?.greet ? localizeList(bot.says.greet, lang, `bots.${bot.id}.says.greet`)[0] : localize(bot.bio, lang, `bots.${bot.id}.bio`)
  return (
    <section className="setup-panel flex h-full min-h-0 w-full max-w-[318px] flex-col self-center justify-self-center overflow-hidden" aria-label={t('play.setupAria', { name: botName(bot, lang) })}>
      <div className="setup-panel-heading">
        <IkonRobot size={24} className="text-fg-2" />
        <h2>{t('play.playBots')}</h2>
      </div>
      <div className="setup-bot-profile">
        <div className="setup-bot-intro">
          <BotAvatar bot={bot} size={62} className="setup-bot-avatar" />
          <div className="setup-speech-bubble">{greet}</div>
        </div>
        <div className="setup-bot-name">
          <strong>{botName(bot, lang)}</strong><span>{bot.elo}</span>
        </div>
      </div>
      {tabs && <div className="shrink-0 border-b border-line px-3 py-2">{tabs}</div>}
      <div className={`setup-list min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 pb-4 pt-1${optionsExpanded ? ' hidden' : ''}`} aria-hidden={optionsExpanded}>
        {list}
      </div>
      {optionsHeader && (
        <section className={`setup-options min-h-0 ${optionsExpanded ? 'is-expanded flex-1' : 'flex-none'}`}>
          <div className="setup-options-row shrink-0">{optionsHeader}</div>
          {optionsExpanded && (
            <div ref={optionsDrawerRef} className="setup-drawer min-h-0 flex-1 overflow-y-auto overscroll-contain" aria-label={t('play.optionsAria')}>
              <div className="space-y-4 px-3.5 pb-4 pt-3">{optionsDrawer}</div>
            </div>
          )}
        </section>
      )}
      <footer className="setup-panel-footer shrink-0">{footer}</footer>
    </section>
  )
}

export function SetupLayout({ header, notices, preview, children, ...panel }: SetupPanelProps & { header: ReactNode; notices?: ReactNode; preview: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      {header}
      {notices}
      <main className="grid min-h-0 flex-1 grid-cols-1 grid-rows-[minmax(0,1fr)] gap-4 px-3 pb-3 sm:px-4 sm:pb-4 lg:grid-cols-[minmax(0,1fr)_minmax(340px,400px)] lg:gap-6 lg:px-6 lg:pb-6">
        <div className="hidden min-h-0 items-center justify-center lg:flex"><div className="aspect-square h-full max-h-full max-w-full">{preview}</div></div>
        <SetupPanel {...panel} />
      </main>
      {children}
    </div>
  )
}
