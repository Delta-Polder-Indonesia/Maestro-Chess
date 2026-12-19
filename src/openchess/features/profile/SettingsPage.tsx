import { useTranslation } from 'react-i18next'
import { PageHeader, Panel, Toggle } from '../../ui/kit'
import { useSettings, BOARD_THEMES, LANGS, LANG_NAMES } from '../../settings'

/**
 * Pengaturan Variants, diport bertahap. Tahap 1: warna papan (seluruh tema yang dipakai
 * papan varian) dan perilaku bidak di atas papan. Tahap 2: bahasa — `s.set({ lang })`
 * memicu langganan di `i18n/index.ts` (ensureLang + changeLanguage), jadi seluruh halaman
 * berganti bahasa secara langsung. Set bidak dan suara menyusul di tahap berikutnya.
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
        </Panel>

        <Panel className="divide-y divide-line px-4">
          <Toggle checked={s.coords} onChange={(v) => s.set({ coords: v })} label={t('settings.coords')} />
          <Toggle checked={s.showDests} onChange={(v) => s.set({ showDests: v })} label={t('settings.showDests')} />
          <Toggle checked={s.animation} onChange={(v) => s.set({ animation: v })} label={t('settings.animation')} />
          <Toggle checked={s.autoQueen} onChange={(v) => s.set({ autoQueen: v })} label={t('settings.autoQueen')} />
        </Panel>
      </div>
    </div>
  )
}
