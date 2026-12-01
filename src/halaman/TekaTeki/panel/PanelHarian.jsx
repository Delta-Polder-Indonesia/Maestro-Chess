/**
 * Panel khusus mode Soal Harian (Daily).
 */
import { BagianBawahPanel, HeaderPanel, Kartu } from "../komponen/komponenPanelUmum.jsx";

export default function PanelHarian({
  t, sesi, sumber, onSumber, prefs, rating, modeInfo, bukaPengaturan, onTogglePengaturan,
  onAnalisa, pilihanSumber,
}) {
  const { soal, status } = sesi;
  const ratingTerlihat = soal?.rating ?? null;
  const ratingTampil = ratingTerlihat === null ? "-" : (prefs.sembunyiRating && status === "belum" ? "?" : String(ratingTerlihat));

  return (
    <div className="flex shrink-0 flex-col gap-3.5 rounded-borderRoundness border border-border bg-backgroundBoxDarker p-3.5">
      <HeaderPanel
        t={t}
        sesi={sesi}
        sumber={sumber}
        onSumber={onSumber}
        prefs={prefs}
        bukaPengaturan={bukaPengaturan}
        onTogglePengaturan={onTogglePengaturan}
        pilihanSumber={pilihanSumber}
      />

      <div className="grid grid-cols-4 gap-2.5">
        <Kartu label={t("tekaTeki.panel.skor")} nilai={String(sesi.harian.skor)} />
        <Kartu label={t("tekaTeki.panel.target")} nilai={String(sesi.targetRatingHarian)} />
        <Kartu label={t("tekaTeki.panel.terbaik")} nilai={String(sesi.harian.terbaik)} />
        <Kartu label={t("tekaTeki.panel.rating")} nilai={ratingTampil} />
      </div>

      {sesi.harian.selesai ? (
        <div className="flex items-center justify-between gap-2 rounded-[5px] border border-border bg-backgroundBox px-3 py-2">
          <span className="truncate text-[11px] text-foregroundGrey">{t("tekaTeki.panel.harianSelesai")}</span>
          <button
            type="button"
            aria-label={t("tekaTeki.panel.ulangSoal")}
            onClick={() => sesi.mulaiUlangHarian?.(new Date().toISOString().slice(0, 10))}
            className="flex h-[34px] w-[34px] items-center justify-center rounded-borderRoundness border border-border bg-backgroundDropdown text-[13px] font-medium text-foregroundGrey transition-colors hover:bg-backgroundBoxBoxHover hover:text-foreground"
          >
            <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="h-[13px] w-[13px]" aria-hidden="true"><path d="M7 2.5V11.5M2.5 7H11.5" /></svg>
          </button>
        </div>
      ) : null}

      <BagianBawahPanel t={t} sesi={sesi} rating={rating} modeInfo={modeInfo} onAnalisa={onAnalisa} />
    </div>
  );
}
