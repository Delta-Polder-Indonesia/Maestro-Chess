import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
const setup = read('src/maestro/features/variants/VariantSetup.tsx')
const layout = read('src/maestro/features/play/SetupLayout.tsx')
const bots = read('src/maestro/features/play/BotGrid.tsx')
const styles = read('src/maestro/styles.css')
const timeControl = read('src/maestro/features/play/TimeControlPicker.tsx')
const boardClockIcon = read('src/components/svg/ikon/IkonJamPapan.jsx')

test('Opsi toggles its expanded state and resets drawer scroll when opening', () => {
  assert.match(setup, /useLayoutEffect\(\(\) => \{\s*if \(bukaOpsi\) opsiDrawerRef\.current\?\.scrollTo\(\{ top: 0 \}\)/)
  assert.match(setup, /setBukaOpsi\(\(value\) => !value\)/)
  assert.match(setup, /aria-expanded=\{bukaOpsi\}/)
})

test('closed bot list and open options drawer each own a flexing scroll region', () => {
  assert.match(layout, /className=\{`setup-list min-h-0 flex-1 overflow-y-auto[\s\S]*?optionsExpanded \? ' hidden' : ''\}/)
  assert.match(layout, /optionsExpanded && \([\s\S]*?className="setup-drawer min-h-0 flex-1 overflow-y-auto/)
  assert.doesNotMatch(layout, /is-collapsed|grid-template-rows/)
  assert.doesNotMatch(styles, /setup-list\.is-collapsed|setup-drawer\.is-open/)
})

test('bot selection updates the parent without toggling or closing its category', () => {
  assert.match(bots, /onClick=\{\(\) => onSelect\(bot\)\}/)
  assert.match(bots, /const toggleGroup = \(group: BotGroup\) => setOpenGroups/)
  assert.doesNotMatch(bots, /onSelect\(bot\)[\s\S]{0,100}setOpenGroups/)
})

test('Opsi uses the board-badge-clock glyph at the reference size', () => {
  assert.match(setup, /<IkonJamPapan size=\{17\} className="shrink-0 text-fg" \/>/)
  assert.doesNotMatch(setup, /SlidersHorizontal/)
  assert.match(boardClockIcon, /data-glyph="board-badge-clock"/)
  assert.match(boardClockIcon, /aria-hidden="true"/)
})

test('active timer choices use neutral token surfaces and a thin accent border', () => {
  assert.match(timeControl, /active \? 'border-accent bg-panel-2 text-fg'/)
  assert.match(timeControl, /aria-pressed=\{value === 'none'\}/)
  assert.match(timeControl, /aria-pressed=\{active\}/)
  assert.match(styles, /\.setup-panel \.setup-drawer button\[aria-pressed='true'\] \{ border: 1px solid var\(--accent\); background: var\(--panel-2\); color: var\(--text\); \}/)
})

test('bot quote has fixed three-line-sized dimensions and scrolls internally', () => {
  assert.match(styles, /\.setup-bot-profile\s*\{[^}]*flex:\s*0 0 auto/)
  assert.match(styles, /\.setup-bot-intro\s*\{[^}]*align-items:\s*flex-start/)
  assert.match(styles, /\.setup-speech-bubble\s*\{[^}]*height:\s*72px/)
  assert.match(styles, /\.setup-speech-bubble\s*\{[^}]*min-height:\s*72px/)
  assert.match(styles, /\.setup-speech-bubble\s*\{[^}]*max-height:\s*72px/)
  assert.match(styles, /\.setup-speech-bubble\s*\{[^}]*overflow-x:\s*hidden/)
  assert.match(styles, /\.setup-speech-bubble\s*\{[^}]*overflow-y:\s*auto/)
  assert.match(styles, /\.setup-speech-bubble\s*\{[^}]*align-items:\s*flex-start/)
})

test('Play Bots panel palette is token-only, without residual hard-coded colors', () => {
  const start = styles.indexOf('/* Play Bots panel layout and appearance:')
  const end = styles.indexOf('/* While the theme switches', start)
  assert.ok(start >= 0 && end > start, 'panel rules must stay in one delimited styling block')
  const panelCss = styles.slice(start, end)
  assert.doesNotMatch(panelCss, /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i)
  assert.doesNotMatch(panelCss, /background:\s*url\(.*svg/i)
})

test('Play footer remains outside both independently scrollable panel sections', () => {
  const list = layout.indexOf('className={`setup-list min-h-0 flex-1 overflow-y-auto')
  const options = layout.indexOf('<section className={`setup-options')
  const footer = layout.indexOf('<footer className="setup-panel-footer shrink-0">')
  assert.ok(list >= 0 && options > list && footer > options)
  assert.match(layout.slice(footer), /className="setup-panel-footer shrink-0">\{footer\}<\/footer>/)
})
