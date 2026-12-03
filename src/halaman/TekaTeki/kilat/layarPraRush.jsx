/**
 * Layar pra-permainan Rush Teka-teki — FULL LAYAR.
 * Pemilihan 3 menit / 5 menit / Bertahan lalu tombol mulai.
 * Hanya presentasi; semua state dikelola di TekaTeki.jsx.
 */
import { gambar } from "../../../lib/asets.js";
import { DURASI_KILAT } from "./modeKilat.js";

export default function LayarPraRush({ t, pilihanRush, onPilih, onMulai }) {
  const opsi = [
    ...DURASI_KILAT.map((menit) => ({
      id: menit,
      nilai: String(menit),
      label: t("tekaTeki.rush.menitSingkat"),
      aria: `${menit} ${t("tekaTeki.rush.menitSingkat")}`,
    })),
    {
      id: "bertahan",
      nilai: t("tekaTeki.rush.survivalNilai"),
      label: t("tekaTeki.rush.survivalLabel"),
      aria: t("tekaTeki.mode.bertahan"),
    },
  ];

  return (
    <div className="flex-1 flex flex-col items-center justify-center bg-backgroundBoxDarker text-foreground select-none px-6 py-10">
      <div className="w-full max-w-2xl flex flex-col gap-7">
        {/* Baris 1: ikon puzzle di kiri + judul & tagline */}
        <div className="flex items-center gap-4">
          <img
            src={gambar("images/TekaTeki/puzzle-piece.svg")}
            alt=""
            aria-hidden="true"
            className="w-20 h-20 shrink-0 object-contain"
          />
          <div className="text-left">
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foregroundHighlighted leading-tight">
              {t("tekaTeki.rush.judul")}
            </h2>
            <p className="mt-1 text-sm sm:text-base leading-snug text-foregroundGrey">
              {t("tekaTeki.rush.tagline")}
            </p>
          </div>
        </div>

        {/* Baris 2: label + pilihan mode Rush */}
        <div className="flex flex-col gap-2.5" role="radiogroup" aria-labelledby="rush-mode-label">
          <p id="rush-mode-label" className="text-xs font-bold uppercase tracking-[0.1em] text-foregroundGrey">
            {t("tekaTeki.rush.durasiLabel")}
          </p>
          <div className="grid grid-cols-3 gap-4">
            {opsi.map((opsiItem) => {
              const aktif = pilihanRush === opsiItem.id;
              const kelasDasar =
                "group cursor-pointer rounded-lg border-2 px-4 py-5 flex flex-col items-center justify-center transition-colors duration-150 focus-within:ring-2 focus-within:ring-backgroundBoxBoxHighlighted/60";
              const kelas = aktif
                ? `${kelasDasar} border-backgroundBoxBoxHighlighted bg-backgroundBoxDarker text-backgroundBoxBoxHighlighted`
                : `${kelasDasar} border-border bg-backgroundBoxDarker text-foregroundHighlighted hover:border-borderHighlighted hover:bg-backgroundBoxHover`;

              return (
                <label key={String(opsiItem.id)} className={kelas}>
                  <input
                    type="radio"
                    name="pilihanRush"
                    value={String(opsiItem.id)}
                    checked={aktif}
                    onChange={() => onPilih(opsiItem.id)}
                    aria-label={opsiItem.aria}
                    className="sr-only"
                  />
                  <span className="mb-1.5 text-center text-2xl sm:text-3xl font-extrabold tabular-nums leading-none">
                    {opsiItem.nilai}
                  </span>
                  <span
                    className={`text-[11px] font-bold uppercase tracking-[0.08em] text-center transition-colors ${
                      aktif ? "text-backgroundBoxBoxHighlighted" : "text-foregroundGrey group-hover:text-foreground"
                    }`}
                  >
                    {opsiItem.label}
                  </span>
                </label>
              );
            })}
          </div>
        </div>

        {/* Baris 3: tombol mulai */}
        <button
          type="button"
          onClick={onMulai}
          className="w-full cursor-pointer rounded-lg bg-backgroundBoxBoxHighlighted px-8 py-4 text-base sm:text-lg font-extrabold uppercase tracking-[0.06em] text-foregroundBlackDark shadow-[0_4px_0_var(--backgroundBoxBoxHighlightedHover)] transition-all duration-150 hover:bg-backgroundBoxBoxHighlightedHover active:translate-y-[2px] active:shadow-[0_2px_0_var(--backgroundBoxBoxHighlightedHover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-backgroundBoxBoxHighlighted/70 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pilihanRush === "bertahan" ? t("tekaTeki.rush.mulaiSurvival") : t("tekaTeki.rush.mulai")}
        </button>
      </div>
    </div>
  );
}