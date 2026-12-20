import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
const setup = read('src/maestro/features/variants/VariantSetup.tsx')
const layout = read('src/maestro/features/play/SetupLayout.tsx')
const bots = read('src/maestro/features/play/BotGrid.tsx')
const styles = read('src/maestro/styles.css')

test('Opsi toggles its expanded state and resets drawer scroll when opening', () => {
  assert.match(setup, /if \(!bukaOpsi\) opsiDrawerRef\.current\?\.scrollTo\(\{ top: 0 \}\)/)
  assert.match(setup, /setBukaOpsi\(\(value\) => !value\)/)
  assert.match(setup, /aria-expanded=\{bukaOpsi\}/)
})

test('drawer is inert while closed and is its own bounded scroll region', () => {
  assert.match(layout, /className=\{`setup-drawer \$\{optionsExpanded \? 'is-open' : ''\}`\} inert=\{!optionsExpanded\}/)
  assert.match(layout, /className=\{`setup-list \$\{optionsExpanded \? 'is-collapsed' : ''\}`\}/)
})

test('bot selection updates the parent without toggling or closing its category', () => {
  assert.match(bots, /onClick=\{\(\) => onSelect\(bot\)\}/)
  assert.match(bots, /const toggleGroup = \(group: BotGroup\) => setOpenGroups/)
  assert.doesNotMatch(bots, /onSelect\(bot\)[\s\S]{0,100}setOpenGroups/)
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
  const list = layout.indexOf('<div className={`setup-list')
  const options = layout.indexOf('<section className={`setup-options')
  const footer = layout.indexOf('<footer className="setup-panel-footer">')
  assert.ok(list >= 0 && options > list && footer > options)
  assert.match(layout.slice(footer), /\{footer\}<\/footer>/)
})
