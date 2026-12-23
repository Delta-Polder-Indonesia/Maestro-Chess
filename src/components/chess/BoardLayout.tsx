import type { CSSProperties, ReactNode } from 'react'

/**
 * Board screen: player bars above and below the board, optional eval bar,
 * side panel on the right on desktop and underneath on mobile.
 *
 * On desktop the board fits the viewport and shares the available width with
 * the side column (see `.board-layout` in styles.css). The side matches the
 * board column's height and scrolls on its own when its content is taller.
 */
export function BoardLayout({
  top,
  bottom,
  board,
  evalBar,
  side,
  above,
  boardRatio,
}: {
  top?: ReactNode
  bottom?: ReactNode
  board: ReactNode
  evalBar?: ReactNode
  side?: ReactNode
  /** mobile-only strip above the board (e.g. horizontal eval) */
  above?: ReactNode
  /** width / height for a wider-than-square board; other boards keep the existing layout */
  boardRatio?: number
}) {
  const wide = boardRatio !== undefined && boardRatio > 1
  const vars = { '--bars': (top ? 1 : 0) + (bottom ? 1 : 0), '--evalw': evalBar ? '30px' : '0px', ...(wide ? { '--board-ratio': boardRatio } : {}) } as CSSProperties
  return (
    <div className={`board-layout w-full${wide ? ' board-layout--wide-board' : ''}`} style={vars}>
      <div className="bl-board">
        {above && <div className="px-2 pt-2 lg:hidden">{above}</div>}
        {top && <div className="bl-player bl-player-top px-2 pb-3 lg:px-0">{top}</div>}
        <div className="flex gap-1.5">
          {evalBar && <div className="hidden lg:flex">{evalBar}</div>}
          <div className="min-w-0 flex-1">{board}</div>
        </div>
        {bottom && <div className="bl-player bl-player-bottom px-2 pt-3 lg:px-0">{bottom}</div>}
      </div>
      {side && <aside className="bl-side lg:shrink-0">{side}</aside>}
    </div>
  )
}
