import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import React from 'react'
import TestRenderer from 'react-test-renderer'
import { buatPemuatJsx } from './bantuImporJsx.mjs'

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
const setup = read('src/halaman/Variants/VariantSetup.tsx')
const layout = read('src/components/chess/SetupLayout.tsx')
const bots = read('src/components/chess/BotGrid.tsx')
const styles = read('src/styles/permainan.css')
const timeControl = read('src/components/chess/TimeControlPicker.tsx')
const boardClockIcon = read('src/components/svg/ikon/IkonJamPapan.jsx')

test('Play Bots heading renders the supplied colored robot at 24px with an isolated clip path', () => {
  assert.match(layout, /<IkonRobot size=\{24\} className="text-fg-2" \/>/)
  assert.doesNotMatch(layout, /\bRobot\b/)
  const muat = buatPemuatJsx({ 'src/components/ui/tooltip.jsx': { TooltipLabel: ({ children }) => children } })
  const { IkonRobot } = muat('src/components/svg/index.js')
  assert.equal(IkonRobot, muat('src/components/svg/ikon/IkonRobot.jsx').default)
  const view = TestRenderer.create(React.createElement(React.Fragment, null,
    React.createElement(IkonRobot, { size: 24, className: 'text-fg-2' }),
    React.createElement(IkonRobot),
  ))
  try {
    const [first, second] = view.root.findAllByType('svg')
    assert.equal(first.props.width, 24)
    assert.equal(first.props.height, 24)
    assert.equal(first.props.viewBox, '0 0 90 90')
    assert.equal(first.props.fill, 'none')
    assert.equal(first.props.className, 'text-fg-2')
    assert.equal(first.props['aria-hidden'], 'true')
    assert.equal(first.findAllByType('path').length, 17)
    assert.deepEqual([...new Set(first.findAllByType('path').map((path) => path.props.fill).filter(Boolean))].sort(),
      ['#324660', '#486688', '#749bbf', '#aed0f0', '#d0e6fb', '#dad8d6', '#e7e6e5', '#f1f1f1', '#f8f8f8'].sort())
    assert.equal(first.findAllByType('g')[0].props.clipPath, `url(#${first.findByType('clipPath').props.id})`)
    assert.equal(second.findAllByType('g')[0].props.clipPath, `url(#${second.findByType('clipPath').props.id})`)
    assert.equal(first.findAllByType('g')[1].props.fill, '#486688')
    assert.notEqual(first.findByType('clipPath').props.id, second.findByType('clipPath').props.id)
    assert.equal(first.findByType('clipPath').findByType('path').props.d, 'm0 0h90v90h-90z')
    assert.equal(first.findAllByType('path').find((path) => path.props.opacity)?.props.opacity, '.5')
  } finally { view.unmount() }
})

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

test('bot categories omit the chevron but still expand independently and select bots', () => {
  assert.doesNotMatch(bots, /bot-category-chevron|⌄/)
  assert.doesNotMatch(styles, /bot-category-chevron/)
  assert.doesNotMatch(read('src/styles/permainan.generated.css'), /bot-category-chevron/)
  const a = { id: 'a', name: 'A', group: 'beginner', elo: 100 }
  const b = { id: 'b', name: 'B', group: 'intermediate', elo: 500 }
  const c = { id: 'c', name: 'C', group: 'beginner', elo: 200 }
  const muat = buatPemuatJsx({
    'src/components/chess/BotAvatar.tsx': { BotAvatar: () => null },
    'src/components/chess/PieceIcon.tsx': { PieceIcon: () => null },
    'src/components/svg/catur/IkonAcakPapan.jsx': { IkonAcakPapan: () => null },
    'src/components/svg/catur/IkonGiliranPapan.jsx': { IkonGiliranPapan: () => null },
    'src/modul/sesi/permainan.ts': { useSettings: (selector) => selector({ lang: 'id' }) },
    'src/modul/permainan/bots.ts': { botName: (bot) => bot.name },
    'src/modul/permainan/standardBots.ts': { STANDARD_BOTS: [a, b, c], STANDARD_GROUPS: ['beginner', 'intermediate'] },
  }, { 'react-i18next': { useTranslation: () => ({ t: (key) => key }) } })
  const { BotGrid } = muat('src/components/chess/BotGrid.tsx')
  const selected = []
  let view
  TestRenderer.act(() => { view = TestRenderer.create(React.createElement(BotGrid, { selected: a, onSelect: (bot) => selected.push(bot) })) })
  try {
    const [first, second] = view.root.findAllByType('section')
    const trigger = (section) => section.findByProps({ className: 'bot-category-trigger' })
    const content = (section) => section.findByProps({ id: trigger(section).props['aria-controls'] })
    assert.equal(trigger(first).props['aria-expanded'], false)
    assert.equal(trigger(second).props['aria-expanded'], false)
    assert.equal(first.findByProps({ className: 'bot-category-count' }).children.join(''), '2 bot')
    assert.equal(second.findByProps({ className: 'bot-category-count' }).children.join(''), '1 bot')
    assert.equal(view.root.findAll((node) => node.type === 'span' && typeof node.props.className === 'string' && node.props.className.includes('bot-category-chevron')).length, 0)
    TestRenderer.act(() => { trigger(first).props.onClick(); trigger(second).props.onClick() })
    assert.equal(trigger(first).props['aria-expanded'], true)
    assert.equal(trigger(second).props['aria-expanded'], true)
    assert.equal(content(first).props['aria-hidden'], false)
    assert.equal(content(second).props['aria-hidden'], false)
    TestRenderer.act(() => { trigger(first).props.onClick() })
    assert.equal(content(first).props['aria-hidden'], true)
    assert.equal(content(second).props['aria-hidden'], false)
    TestRenderer.act(() => { trigger(first).props.onClick(); content(first).findAllByType('button')[1].props.onClick() })
    assert.deepEqual(selected, [c])
    assert.equal(trigger(first).props['aria-expanded'], true)
  } finally { TestRenderer.act(() => view.unmount()) }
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
