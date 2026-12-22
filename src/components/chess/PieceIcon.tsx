import { roleOf } from '../../modul/papan/pieces'

/** A single piece rendered with the board's sprite CSS; `piece` is a chess.js letter. */
export function PieceIcon({ piece, color, size = 20 }: { piece: string; color: 'w' | 'b'; size?: number }) {
  return (
    <span className="cg-wrap relative inline-block shrink-0" style={{ width: size, height: size }}>
      <PieceSprite role={roleOf(piece) ?? ''} color={color} />
    </span>
  )
}

/**
 * The sprite class shares the same piece-set CSS as chessground's <piece>, but
 * uses a standard span so React does not warn about an unknown HTML element.
 */
export function PieceSprite({ role, color }: { role: string; color: 'w' | 'b' }) {
  return (
    <span style={{ position: 'absolute', inset: 0 }}>
      <span
        className={`cg-piece ${role} ${color === 'w' ? 'white' : 'black'}`}
      />
    </span>
  )
}
