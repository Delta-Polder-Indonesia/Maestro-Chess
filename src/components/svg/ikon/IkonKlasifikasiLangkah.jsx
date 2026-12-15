import { berkasPublik } from "../../../lib/asets.js";

const BERKAS_KLASIFIKASI = {
  brilliant: "Brilliant.svg",
  great: "GreatMove.svg",
  best: "BastMove.svg",
  excellent: "Excellent.svg",
  good: "Good.svg",
  book: "BookMove.svg",
  forced: "Forced.svg",
  inaccuracy: "Inaccuracy.svg",
  mistake: "Mistake.svg",
  miss: "Miss.svg",
  blunder: "Blunder.svg",
  interesting: "InterestingMove.svg",
};

/** Aset SVG eksternal menjaga ID gradient/clipPath terisolasi antarikon. */
export default function IkonKlasifikasiLangkah({ kategori, label, className = "h-5 w-5 shrink-0" }) {
  const berkas = BERKAS_KLASIFIKASI[kategori];
  if (!berkas) return <span>{label}</span>;
  return (
    <svg width={20} height={20} viewBox="0 0 512 512" role="img" aria-label={label} className={className}>
      <image href={berkasPublik(`images/Move_Classifications/${berkas}`)} width={512} height={512} />
    </svg>
  );
}
