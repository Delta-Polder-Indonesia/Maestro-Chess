import { RatingSVG } from "../../../../components/svg/index.js";

/** Overlay terpisah dari bidak agar tidak mengubah drag, animasi, atau petak. */
export default function LencanaLangkah({ petak, rating, orientasi, ukuran, label }) {
  if (!rating || !/^[a-h][1-8]$/.test(petak ?? "") || !ukuran) return null;
  const file = petak.charCodeAt(0) - 97;
  const rank = Number(petak[1]) - 1;
  const kolom = orientasi === "b" ? 7 - file : file;
  const baris = orientasi === "b" ? rank : 7 - rank;
  return <div data-lencana-langkah={petak} role="img" aria-label={label}
    className="pointer-events-none absolute z-[80]"
    style={{ left: `${(kolom + 1) * 12.5}%`, top: `${baris * 12.5}%`, transform: "translate(-100%, 0)" }}>
    <RatingSVG rating={rating} size={Math.min(40, ukuran * 0.06)} />
  </div>;
}
