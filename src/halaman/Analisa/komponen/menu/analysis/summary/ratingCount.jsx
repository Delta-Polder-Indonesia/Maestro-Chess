import { RatingSVG } from "../../../../../../components/svg/index.js";
/* Port dari Brilliant-Chess (MIT, © 2025 Delo) — jangan sunting massal tanpa cek README. */
import { useEffect, useState } from "react";
import { useI18n } from "../../../../../../lib/i18n.jsx";
import { langkahTerpaksa } from "../../../../../../modul/analisis/evaluasi.js";
const ratings = [
  "brilliant",
  // text-highlightBrilliant
  "great",
  // text-highlightGreat
  "best",
  // text-highlightBest
  "excellent",
  // text-highlightExcellent
  "good",
  // text-highlightGood
  "book",
  // text-highlightBook
  "forced",
  "inaccuracy",
  // text-highlightInaccuracy
  "mistake",
  // text-highlightMistake
  "miss",
  // text-highlightMiss
  "blunder"
  // text-highlightBlunder
];
/*
 * Warna angka hitungan: label kualitas memakai warnanya sendiri, baris
 * "Paksa" memakai abu-abu netral — keterpaksaan bukan kualitas (paksa ≠
 * baik), jadi tidak boleh memakai hijau "good".
 */
function kelasHitung(rating) {
  if (rating === "forced") return "text-foregroundGrey";
  return `text-highlight${rating.charAt(0).toUpperCase() + rating.slice(1)}`;
}
function RatingCount(props) {
  const { t } = useI18n();
  const [counter, setCounter] = useState({ w: {}, b: {} });
  const { moves } = props;
  useEffect(() => {
    const newCounter = { w: {}, b: {} };
    moves.forEach((move2, i) => {
      /*
       * `critical` tidak punya barisnya sendiri: ia ditampilkan sebagai `best`
       * (ikon bintang, kosakata visual chess.com), jadi hitungannya ikut baris
       * "Best" supaya total peringkat tetap sama dengan jumlah langkah.
       */
      // Langkah paksa dihitung pada barisnya sendiri ("Paksa"), bukan pada
      // baris kualitasnya: satu langkah dihitung tepat sekali sehingga total
      // baris tetap sama dengan jumlah langkah (dulu label "forced" tidak
      // punya baris sehingga langkah paksa hilang dari hitungan).
      const rating = langkahTerpaksa(move2) ? "forced" : move2.moveRating === "critical" ? "best" : move2.moveRating;
      const color = i % 2 === 0 ? "b" : "w";
      newCounter[color][rating] = newCounter[color][rating] + 1 || 1;
    });
    setCounter(newCounter);
    // `moves` wajib jadi dependensi: dengan array kosong, perincian
    // penilaian tetap memakai angka partai PERTAMA yang pernah dianalisis
    // dan tidak pernah diperbarui untuk partai berikutnya.
  }, [moves]);
  return <div className="w-[85%] flex flex-col gap-3 justify-center">
            {ratings.map((rating) => {
    const titleRating = t(`analisa.penilaian.${rating}`);
    return <div key={rating} className="flex flex-row items-center justify-between">
                        <span className="text-sm font-semibold text-foregroundGrey">{titleRating}</span>
                        <div className="flex flex-row text-sm font-bold reduceSummary:w-[262px] w-[160px] items-center justify-between">
                            <span className={`reduceSummary:w-[72px] w-[36px] text-left ${kelasHitung(rating)}`}>{counter.w[rating] ?? 0}</span>
                            <RatingSVG draggable className="select-none" rating={rating} size={18} />
                            <span className={`reduceSummary:w-[72px] w-[36px] text-right ${kelasHitung(rating)}`}>{counter.b[rating] ?? 0}</span>
                        </div>
                    </div>;
  })}
        </div>;
}
export {
  RatingCount as default
};
