import { PieceSVG } from "../svg/index.js";
import { propertiBidak } from "./propertiBidak.js";

/** Bidak tertangkap memakai set yang sama dengan papan (bawaan Cburnett CC-BY-SA).
 * size null menyerahkan ukuran ke CSS wrapper responsif. */
export function ChessPiece({ piece, className = "w-full h-full", set, size = 45 }) {
  const atribut = propertiBidak({ piece, className, set, size });
  return atribut ? <PieceSVG {...atribut} /> : null;
}
