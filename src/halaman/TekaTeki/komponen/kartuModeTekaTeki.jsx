/**
 * Kartu pintu masuk latihan Teka-Teki di beranda Papan.
 *
 * Ikon SVG dimuat dari pintu terpusat `src/components/svg/index.js`, dan status
 * ketersediaan mode (Segera hadir / Versi Beta) ditampilkan sebagai teks
 * tipografis biasa tanpa kapsul/badge dekoratif.
 */
import { IkonModeLatihan } from "../../../components/svg/index.js";

function KartuModeTekaTeki({ kunci, ikon, judul, deskripsi, labelTombol, segera, beta, onClick, labelSegera, labelBeta }) {
  return (
    <div
      data-uji={`teka-kartu-${kunci}`}
      className="relative flex h-full flex-col items-center justify-between rounded-[6px] border-2 border-border bg-backgroundBoxBox p-6 text-center shadow-sm"
    >
      {segera || beta ? (
        <span className="absolute right-3 top-2.5 text-[10px] font-semibold uppercase tracking-wide text-foregroundGrey">
          {segera ? labelSegera : labelBeta}
        </span>
      ) : null}

      <span className="flex items-center justify-center text-foreground">
        <IkonModeLatihan nama={ikon} />
      </span>

      <div className="w-full">
        <h3 className="text-base font-medium leading-6 text-foreground">{judul}</h3>
        <p className="mt-1 text-sm leading-5 text-foregroundGrey">{deskripsi}</p>
      </div>

      <button
        type="button"
        onClick={onClick}
        disabled={segera}
        data-uji={`teka-tombol-${kunci}`}
        className={`mt-4 h-[42px] w-full rounded-lg px-4 text-sm font-medium transition-colors ${
          segera
            ? "cursor-not-allowed bg-backgroundBoxBoxHover text-foregroundGrey opacity-60"
            : "cursor-pointer bg-backgroundBoxBoxHighlightedHover font-bold text-black hover:bg-backgroundBoxBoxHighlighted"
        }`}
      >
        {labelTombol}
      </button>
    </div>
  );
}

export default KartuModeTekaTeki;
