import { useI18n } from "../../../../../../lib/i18n.jsx";
import { namaPembukaanPadaPosisi } from "./movesData.js";

/** Nama teori terakhir tetap terbaca setelah komentar berganti ke kualitas langkah. */
export default function NamaPembukaan({ moves, moveNumber, customLine }) {
  const { t } = useI18n();
  const nama = namaPembukaanPadaPosisi(moves, moveNumber, customLine);
  return (
    <div data-uji="opening-report" className="mt-3 w-full shrink-0 border-y border-border px-3 py-2 text-[13px] text-foregroundGrey">
      <div className="mx-auto flex w-[85%] min-w-0 items-start gap-2">
        <span className="shrink-0 font-semibold">{t("analisa.langkah.namaPembukaan")}:</span>
        <span className="min-w-0 break-words text-foreground">{nama || t("analisa.langkah.pembukaanBelumDikenali")}</span>
      </div>
    </div>
  );
}
