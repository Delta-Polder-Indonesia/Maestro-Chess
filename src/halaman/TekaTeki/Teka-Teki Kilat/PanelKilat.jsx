/**
 * Panel khusus mode Teka-Teki Kilat (Rush).
 */
import { formatSisaWaktu } from "./modeKilat.js";
import PemilihDurasiKilat from "./pemilihDurasiKilat.jsx";
import { BagianBawahPanel, HeaderPanel, Kartu } from "../komponen/komponenPanelUmum.jsx";

export default function PanelKilat({
  t, sesi, sumber, onSumber, prefs, rating, modeInfo, bukaPengaturan, onTogglePengaturan,
  onAnalisa, pilihanSumber, onDurasiKilat,
}) {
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

      <PemilihDurasiKilat
        t={t}
        durasi={sesi.rush.durasi}
        onUbah={(menit) => onDurasiKilat?.(menit)}
      />

      <div className="grid grid-cols-4 gap-2.5">
        <Kartu label={t("tekaTeki.panel.skor")} nilai={String(sesi.rush.skor)} />
        <Kartu
          label={t("tekaTeki.panel.pukulan")}
          nilai={String(sesi.sisaPukulan)}
          nada={sesi.sisaPukulan === 0 ? "text-lossRed" : "text-foreground"}
        />
        <Kartu label={t("tekaTeki.panel.terbaik")} nilai={String(sesi.rush.terbaik)} />
        <Kartu
          label={t("tekaTeki.panel.waktu")}
          nilai={formatSisaWaktu(sesi.rush.sisaDetik)}
          nada={sesi.rush.sisaDetik <= 15 ? "text-lossRed" : "text-foreground"}
        />
      </div>

      {sesi.rush.selesai ? (
        <div className="flex items-center justify-between gap-2 rounded-[5px] border border-border bg-backgroundBox px-3 py-2">
          <span className="truncate text-[11px] text-foregroundGrey">{t("tekaTeki.panel.rushSelesai")}</span>
          <button
            type="button"
            aria-label={t("tekaTeki.panel.ulangSoal")}
            onClick={sesi.mulaiUlangRush}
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
