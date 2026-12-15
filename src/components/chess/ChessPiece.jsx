import { PieceSVG } from "../svg/index.js";
import { propertiBidak } from "./propertiBidak.js";

/** Bidak tertangkap memakai set yang sama dengan papan (bawaan Cburnett CC-BY-SA). */
export function ChessPiece({ piece, className = "w-full h-full", set }) {
  const atribut = propertiBidak({ piece, className, set });
  return atribut ? <PieceSVG {...atribut} /> : null;
}
