import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useSettings } from '../../modul/sesi/permainan'
import { botName } from '../../modul/permainan/index.js'
import { BotAvatar, PeopleAvatar, SavedGameCard, useDiscardSaved } from '../../components/chess/permainan.js'
import { clearLiveGame, loadLiveGame, type LiveGame } from '../../modul/koleksi/permainan.js'
import { variantById } from './catalog'
import { variantResumeUrl } from './links'
import { rivalById } from './rival'

/**
 * The variant game in progress, if any, and a way to drop it. Dropping asks first: the screen renders `sheet`
 * beside the card, so the question outlives the card it was asked from.
 */
export function useVariantLive(scope?: string) {
  const { t } = useTranslation()
  const [live, setLive] = useState(() => {
    const g = loadLiveGame('variant', scope)
    // a variant that left the catalog can't be continued
    return g && variantById(g.variantId) ? g : null
  })
  const { confirmDiscard, sheet } = useDiscardSaved()
  const discard = () => {
    if (!live) return
    confirmDiscard(t('variants.discardSaved', { variant: t(`variants.v.${live.variantId}.name`) }), () => {
      clearLiveGame('variant', scope)
      setLive(null)
    })
  }
  return { live, discard, sheet }
}

/** "Gardner in progress against Lola": continue the saved variant game or discard it, as on Play. */
export function VariantResumeCard({ live, onDiscard }: { live: LiveGame; onDiscard: () => void }) {
  const { t } = useTranslation()
  const nav = useNavigate()
  const lang = useSettings((s) => s.lang)
  const variant = t(`variants.v.${live.variantId}.name`)
  const bot = live.twoPlayers ? null : rivalById(live.botId)
  return (
    <SavedGameCard
      avatar={bot ? <BotAvatar bot={bot} size={40} /> : <PeopleAvatar />}
      title={bot ? t('variants.inProgress', { variant, name: botName(bot, lang) }) : t('variants.inProgressLocal', { variant })}
      plies={live.moves?.length ?? 0}
      tc={live.tc}
      onContinue={() => nav(variantResumeUrl(live))}
      onDiscard={onDiscard}
    />
  )
}
