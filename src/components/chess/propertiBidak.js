/** Normalisasi karakter FEN dan tampilan untuk semua renderer bidak. */
export function propertiBidak({ piece, className = "w-full h-full", set, color, size = 45, adaptif = true, ...props }) {
  if (!piece) return null;
  const warna = color ?? (piece === piece.toUpperCase() ? "w" : "b");
  const kelas = adaptif ? `${className} [&>svg]:h-full [&>svg]:w-full [&>img]:h-full [&>img]:w-full` : className;
  return { ...props, piece: piece.toLowerCase(), color: warna, size, set, className: kelas };
}
