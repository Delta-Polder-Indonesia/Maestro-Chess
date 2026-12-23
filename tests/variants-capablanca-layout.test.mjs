import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import React from 'react'
import TestRenderer from 'react-test-renderer'
import { buatPemuatJsx } from './bantuImporJsx.mjs'

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
const css = read('src/styles/permainan.css')
const play = read('src/halaman/Variants/VariantPlay.tsx')
const { act } = TestRenderer

function boardModule() {
  return buatPemuatJsx({
    'src/components/chess/PieceIcon.tsx': { PieceSprite: () => null },
    'src/components/chess/PromotionPicker.tsx': { PromotionPicker: () => null },
    'src/components/chess/OutcomeMarks.tsx': { OutcomeMarks: () => null },
    'src/components/chess/QualityIcon.tsx': { QualityBadge: () => null },
    'src/components/chess/useBoardPrefs.ts': { useBoardPrefs: () => ({ coords: 'edge', showDests: true, animation: false, autoQueen: false }) },
  }, {
    'react-i18next': { useTranslation: () => ({ t: (key) => key }) },
    '@lichess-org/chessground/state': { defaults: () => ({ drawable: { brushes: {} } }) },
  })
}

test('BoardLayout opts in only for a wide board and keeps the side and default wrappers', () => {
  const { BoardLayout } = buatPemuatJsx()('src/components/chess/BoardLayout.tsx')
  const props = { board: React.createElement('div', { id: 'board' }), top: React.createElement('div', { id: 'top' }), bottom: React.createElement('div', { id: 'bottom' }), side: React.createElement('div', { id: 'side' }) }
  let view
  act(() => { view = TestRenderer.create(React.createElement(BoardLayout, props)) })
  try {
    const layout = () => view.root.findByType('div')
    assert.equal(layout().props.className, 'board-layout w-full')
    assert.equal(layout().props.style['--board-ratio'], undefined)
    assert.equal(layout().props.style['--bars'], 2)
    assert.equal(view.root.findByType('aside').props.className, 'bl-side lg:shrink-0')
    assert.match(view.root.findByProps({ id: 'top' }).parent.props.className, /bl-player-top.*pb-3/)
    assert.match(view.root.findByProps({ id: 'bottom' }).parent.props.className, /bl-player-bottom.*pt-3/)
    act(() => view.update(React.createElement(BoardLayout, { ...props, boardRatio: 10 / 8 })))
    assert.equal(layout().props.className, 'board-layout w-full board-layout--wide-board')
    assert.equal(layout().props.style['--board-ratio'], 1.25)
    assert.equal(layout().props.style['--evalw'], '0px')
    act(() => view.update(React.createElement(BoardLayout, { ...props, boardRatio: 1, evalBar: React.createElement('div', { id: 'eval' }) })))
    assert.equal(layout().props.className, 'board-layout w-full')
    assert.equal(layout().props.style['--board-ratio'], undefined)
    assert.equal(layout().props.style['--evalw'], '30px')
  } finally { act(() => view.unmount()) }
})

test('Capablanca play passes the real 10 by 8 ratio and the live frame has no square padding', () => {
  assert.match(play, /boardRatio=\{position\.width \/ position\.height\}/)
  const muat = boardModule()
  const { VariantBoard } = muat('src/halaman/Variants/VariantBoard.tsx')
  const { parsePosition } = muat('src/halaman/Variants/fen.ts')
  const capablanca = parsePosition('rnabqkbcnr/pppppppppp/10/10/10/10/PPPPPPPPPP/RNABQKBCNR w KQkq - 0 1')
  const standard = parsePosition('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1')
  let view
  act(() => { view = TestRenderer.create(React.createElement(VariantBoard, { position: capablanca })) })
  try {
    const frame = () => view.root.findAllByType('div').find((node) => node.props.className?.includes('place-items-center'))
    const board = () => view.root.findByProps({ className: 'vboard' })
    assert.equal(frame().props.style.aspectRatio, '10 / 8')
    assert.doesNotMatch(frame().props.className, /aspect-square/)
    assert.equal(board().props.style.gridTemplateColumns, 'repeat(10, 1fr)')
    assert.equal(board().findAllByType('button').length, 80)
    assert.ok(board().findAllByType('button').some((node) => node.props['data-sq'] === 'j8'))
    act(() => view.update(React.createElement(VariantBoard, { position: capablanca, preview: true })))
    assert.match(frame().props.className, /aspect-square/)
    assert.equal(frame().props.style, undefined)
    assert.equal(board().findAll((node) => node.type === 'span' && node.props.className?.includes('vcoord')).length, 0)
    act(() => view.update(React.createElement(VariantBoard, { position: standard })))
    assert.match(frame().props.className, /aspect-square/)
    assert.equal(board().props.style.gridTemplateColumns, 'repeat(8, 1fr)')
    assert.equal(board().findAllByType('button').length, 64)
  } finally { act(() => view.unmount()) }
})

test('wide layout uses 4px profile gaps, available viewport width/height and leaves the side sizing unchanged', () => {
  assert.match(css, /\.board-layout--wide-board \{ --wide-bar-gap: 4px; \}/)
  assert.match(css, /\.board-layout--wide-board \.bl-board \.bl-player \{ padding-inline: 0; \}/)
  assert.match(css, /\.bl-player-top \{ padding-bottom: var\(--wide-bar-gap\); \}/)
  assert.match(css, /\.bl-player-bottom \{ padding-top: var\(--wide-bar-gap\); \}/)
  assert.match(css, /\.board-layout--wide-board \.bl-board \.player-bar \{ padding-inline: 0; \}/)
  assert.match(css, /100dvh - 72px - var\(--bottom-nav\) - var\(--inset-top\) - var\(--inset-bottom\) - var\(--bars\) \* \(var\(--bar\) \+ var\(--wide-bar-gap\)\)/)
  assert.match(css, /100cqh - 2 \* var\(--pad-y\) - var\(--bars\) \* \(var\(--bar\) \+ var\(--wide-bar-gap\)\)/)
  assert.match(css, /calc\(\(100cqw - var\(--gap\) - 2 \* var\(--pad\)\) \* 7 \/ 12 - var\(--evalw\)\)/)
  assert.match(css, /width: calc\(var\(--wide-board-width\) \+ var\(--evalw\)\)/)
  assert.match(css, /\.board-layout--wide-board \.bl-board \.bl-player \{ padding-inline-start: var\(--evalw\); \}/)
  assert.match(css, /justify-content: normal;/)
  assert.match(css, /--board-max: 520px;/)
  assert.match(css, /height: calc\(var\(--bs\) \+ var\(--bars\) \* \(var\(--bar\) \+ var\(--bar-gap\)\)\);/)
})
