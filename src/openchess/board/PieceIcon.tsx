import type { ElementType } from 'react'
import { roleOf } from '../chess/pieces'

/** A single piece rendered with the board's sprite CSS; `piece` is a chess.js letter. */
export function PieceIcon({ piece, color, size = 20 }: { piece: string; color: 'w' | 'b'; size?: number }) {
  return (
    <span className="cg-wrap relative inline-block shrink-0" style={{ width: size, height: size }}>
      <PieceSprite role={roleOf(piece) ?? ''} color={color} />
    </span>
  )
}

/**
 * chessground's sprite CSS targets a <piece> element. React 18 renders unknown lowercase
 * tags as plain host elements, so the markup is written as an element directly instead of
 * via dangerouslySetInnerHTML: the innerHTML sink is blocked by the Trusted Types
 * enforcement in the production CSP ("requires 'TrustedHTML' assignment").
 */
export function PieceSprite({ role, color }: { role: string; color: 'w' | 'b' }) {
  const PieceTag = 'piece' as unknown as ElementType
  return (
    <span style={{ position: 'absolute', inset: 0 }}>
      <PieceTag
        className={`${role} ${color === 'w' ? 'white' : 'black'}`}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', transform: 'none' }}
      />
    </span>
  )
}
