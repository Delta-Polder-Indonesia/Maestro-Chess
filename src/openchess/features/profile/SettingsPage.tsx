import { useTranslation } from 'react-i18next'
import { PageHeader, Panel, Toggle } from '../../ui/kit'
import { useSettings, BOARD_THEMES, PIECE_SETS, SOUND_SETS, LANGS, LANG_NAMES } from '../../settings'
import { play, preloadSounds } from '../../chess/sounds'
import knightStaunty from '../../assets/pieces/staunty/wN.svg'
import kingStaunty from '../../assets/pieces/staunty/bK.svg'
import knightFresca from '../../assets/pieces/fresca/wN.svg'
import kingFresca from '../../assets/pieces/fresca/bK.svg'
import knightTatiana from '../../assets/pieces/tatiana/wN.svg'
import kingTatiana from '../../assets/pieces/tatiana/bK.svg'
import knightMaestro from '../../assets/pieces/maestro/wN.svg'
import kingMaestro from '../../assets/pieces/maestro/bK.svg'
import knightCalifornia from '../../assets/pieces/california/wN.svg'
import kingCalifornia from '../../assets/pieces/california/bK.svg'
import knightCardinal from '../../assets/pieces/cardinal/wN.svg'
import kingCardinal from '../../assets/pieces/cardinal/bK.svg'
import knightGioco from '../../assets/pieces/gioco/wN.svg'
import kingGioco from '../../assets/pieces/gioco/bK.svg'
import knightChessnut from '../../assets/pieces/chessnut/wN.svg'
import kingChessnut from '../../assets/pieces/chessnut/bK.svg'
import knightCburnett from '../../assets/pieces/cburnett/wN.svg'
import kingCburnett from '../../assets/pieces/cburnett/bK.svg'

// import.meta.glob (Vite) diganti impor statis ala BotAvatar: webpack memetakan .svg ke URL aset.
const KNIGHTS: Record<string, string> = {
  staunty: knightStaunty, fresca: knightFresca, tatiana: knightTatiana, maestro: knightMaestro,
  california: knightCalifornia, cardinal: knightCardinal, gioco: knightGioco, chessnut: knightChessnut, cburnett: knightCburnett,
}
const KINGS: Record<string, string> = {
  staunty: kingStaunty, fresca: kingFresca, tatiana: kingTatiana, maestro: kingMaestro,
  california: kingCalifornia, cardinal: kingCardinal, gioco: kingGioco, chessnut: kingChessnut, cburnett: kingCburnett,
}
const pieceUrl = (all: Record<string, string>, set: string) => all[set]

/**
 * Pengaturan Variants, diport bertahap. Tahap 1: warna papan (seluruh tema yang dipakai
 * papan varian) dan perilaku bidak di atas papan. Tahap 2: bahasa — `s.set({ lang })`
 * memicu langganan di `i18n/index.ts` (ensureLang + changeLanguage), jadi seluruh halaman
 * berganti bahasa secara langsung. Tahap 3: set bidak (9 set, pratinjau kuda+raja).
 * Tahap 4: suara — saklar `sound` + 5 SOUND_SETS yang langsung berbunyi (move, lalu
 * capture 380 ms kemudian) lewat `preloadSounds`/`play` dari chess/sounds.
 */
export default function SettingsPage() {
  const { t } = useTranslation()
  const s = useSettings()
  return (
    <div className="mx-auto max-w-2xl pb-8">
      <PageHeader title={t('settings.title')} back />
      <div className="grid gap-4 px-4 lg:px-6">
        <Panel className="grid gap-4 p-4">
          <div>
            <div className="mb-1.5 text-sm font-bold text-fg-3">{t('settings.language')}</div>
            <div className="grid grid-cols-3 gap-1.5">
              {LANGS.map((l) => (
                <button
                  key={l}
                  lang={l}
                  onClick={() => s.set({ lang: l })}
                  aria-pressed={s.lang === l}
                  className={`min-h-11 rounded-md text-ui font-bold ${
                    s.lang === l ? 'bg-raise-2 text-fg ring-2 ring-accent' : 'bg-panel-2 text-fg-2 hover:bg-raise'
                  }`}
                >
                  {LANG_NAMES[l]}
                </button>
              ))}
            </div>
          </div>
        </Panel>

        <Panel className="grid gap-4 p-4">
          <div>
            <div className="mb-1.5 text-sm font-bold text-fg-3">{t('settings.board')}</div>
            <div className="grid grid-cols-5 gap-2">
              {BOARD_THEMES.map((b) => (
                <button
                  key={b}
                  data-board={b}
                  onClick={() => s.set({ board: b })}
                  className={`grid aspect-square grid-cols-2 overflow-hidden rounded-md transition-transform duration-150 active:scale-[0.97] ${
                    s.board === b ? 'ring-3 ring-accent ring-offset-2 ring-offset-panel' : ''
                  }`}
                  aria-label={t(`settings.boardColors.${b}`)}
                  aria-pressed={s.board === b}
                >
                  <span style={{ background: 'var(--sq-light)' }} />
                  <span style={{ background: 'var(--sq-dark)' }} />
                  <span style={{ background: 'var(--sq-dark)' }} />
                  <span style={{ background: 'var(--sq-light)' }} />
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="mb-1.5 text-sm font-bold text-fg-3">{t('settings.pieces')}</div>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {PIECE_SETS.map((p) => (
                <button
                  key={p}
                  onClick={() => s.set({ pieces: p })}
                  aria-pressed={s.pieces === p}
                  className={`flex flex-col items-center gap-1 rounded-lg p-2 transition-[background-color,transform] duration-150 active:scale-[0.97] ${
                    s.pieces === p ? 'bg-raise-2 ring-2 ring-accent' : 'bg-panel-2 hover:bg-raise'
                  }`}
                >
                  <span className="flex">
                    <img src={pieceUrl(KNIGHTS, p)} width={38} height={38} alt="" />
                    <img src={pieceUrl(KINGS, p)} width={38} height={38} alt="" />
                  </span>
                  <span className="text-xs font-semibold capitalize text-fg-2">{p}</span>
                </button>
              ))}
            </div>
          </div>
        </Panel>

        <Panel className="divide-y divide-line px-4">
          <Toggle checked={s.sound} onChange={(v) => s.set({ sound: v })} label={t('settings.sound')} />
          {s.sound && (
            <div className="py-3">
              <div className="mb-1.5 text-sm font-bold text-fg-3">{t('settings.soundSet')}</div>
              <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5">
                {SOUND_SETS.map((set) => (
                  <button
                    key={set}
                    onClick={() => {
                      s.set({ soundSet: set })
                      preloadSounds(set)
                      // let the user hear it: a move, then a capture
                      play('move')
                      setTimeout(() => play('capture'), 380)
                    }}
                    aria-pressed={s.soundSet === set}
                    className={`min-h-11 rounded-md text-ui font-bold ${
                      s.soundSet === set ? 'bg-raise-2 text-fg ring-2 ring-accent' : 'bg-panel-2 text-fg-2 hover:bg-raise'
                    }`}
                  >
                    {t(`settings.soundSets.${set}`)}
                  </button>
                ))}
              </div>
            </div>
          )}
          <Toggle checked={s.coords} onChange={(v) => s.set({ coords: v })} label={t('settings.coords')} />
          <Toggle checked={s.showDests} onChange={(v) => s.set({ showDests: v })} label={t('settings.showDests')} />
          <Toggle checked={s.animation} onChange={(v) => s.set({ animation: v })} label={t('settings.animation')} />
          <Toggle checked={s.autoQueen} onChange={(v) => s.set({ autoQueen: v })} label={t('settings.autoQueen')} />
        </Panel>
      </div>
    </div>
  )
}
