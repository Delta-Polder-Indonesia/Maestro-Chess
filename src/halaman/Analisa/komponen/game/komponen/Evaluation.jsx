/* Port dari Brilliant-Chess (MIT, © 2025 Delo) — jangan sunting massal tanpa cek README. */
import { useEffect, useLayoutEffect, useRef } from "react";
import { apakahMateTerminal, normalisasiEval } from "../../../../../modul/analisis/evaluasi.js";

const useEfekLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;

function Evaluation(props) {
  const { size, white, advantage, whiteMoving, navTop } = props;
  const terakhir = useRef(null);
  const skor = normalisasiEval(advantage);
  const nilai = skor ? { advantage: skor, whiteMoving } : terakhir.current;
  // Skor UCI relatif pihak bergilir; saat menunggu posisi baru, simpan juga
  // perspektif skor lama agar perpindahan White/Black tidak membalik bilah.
  useEfekLayout(() => { if (skor) terakhir.current = { advantage: skor, whiteMoving }; });
  const OLD_PERCENTS = [-400, 400];
  const NEW_PERCENTS = [5, 95];
  const advantageAmount = nilai ? Number(nilai.advantage[1]) * (nilai.whiteMoving ? 1 : -1) : 0;
  const rawPercent = (advantageAmount - OLD_PERCENTS[0]) * (NEW_PERCENTS[1] - NEW_PERCENTS[0]) / (OLD_PERCENTS[1] - OLD_PERCENTS[0]) + NEW_PERCENTS[0];
  let percent = 50;
  // Mate terminal (skakmat SUDAH dikirim: ["mate","0"] atau warisan ["mate"])
  // selalu berarti pihak yang bergilir kalah — bukan 50/50, bukan menang.
  const mateTerminal = apakahMateTerminal(nilai?.advantage);
  if (nilai?.advantage[0] === "mate") {
    if (!mateTerminal) {
      percent = advantageAmount >= 0 ? 100 : 0;
    } else {
      percent = nilai.whiteMoving ? 0 : 100;
    }
  } else if (nilai) {
    percent = Math.min(Math.max(rawPercent, NEW_PERCENTS[0]), NEW_PERCENTS[1]);
  }
  const winning = white ? percent >= 50 : percent <= 50;
  let displayAdvantage = "—";
  if (nilai?.advantage[0] === "mate") {
    displayAdvantage = !mateTerminal ? "M" + Math.abs(advantageAmount) : nilai.whiteMoving ? "0-1" : "1-0";
  } else if (nilai) {
    displayAdvantage = (Math.abs(advantageAmount) / 100).toFixed(1);
  }
  return <div style={{ [navTop ? "width" : "height"]: size }} className={`group-data-[panel-sejajar=true]/papan:w-9 navTop:w-7 h-7 bg-evaluationBarBlack overflow-hidden flex navTop:flex-col flex-row relative ${white ? "navTop:justify-end justify-start" : "navTop:justify-start justify-end"}`}>
            <div style={{ transform: `${navTop ? "scaleX" : "scaleY"}(${percent / 100})`, transformOrigin: navTop ? (white ? "left" : "right") : (white ? "bottom" : "top"), transition: "transform 0.4s", willChange: "transform" }} className="absolute inset-0 bg-evaluationBarWhite" />
            <div className="absolute h-full flex navTop:flex-col flex-row-reverse items-center justify-between w-full group-data-[panel-sejajar=true]/papan:py-2 navTop:py-1 navTop:px-0 px-1 group-data-[panel-sejajar=true]/papan:text-xs navTop:text-[9px] text-[11px] font-bold">
                <div style={{ opacity: !winning ? 100 : 0 }} className={`${white ? "text-foreground" : "text-background"}`}>{displayAdvantage}</div>
                <div style={{ opacity: winning ? 100 : 0 }} className={`${!white ? "text-foreground" : "text-background"}`}>{displayAdvantage}</div>
            </div>
        </div>;
}
export {
  Evaluation as default
};
