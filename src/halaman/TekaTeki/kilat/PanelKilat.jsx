/**
 * Panel kanan khusus mode Teka-Teki Kilat (Rush / Puzzle Sprint),
 * mengadopsi tata letak `PuzzleRush.tsx` dari open-chess.
 */
import {
  IkonLewati,
  IkonPetirKilat,
  IkonSilangKecil,
  IkonTrofiSelesai,
} from "../../../components/svg/index.js";
import { KELAS_TOMBOL_UTAMA_PANEL, ringkasStatusPanel } from "../komponen/gayaPanelTekaTeki.js";
import { IkonGiliran } from "../komponen/ikonGiliran.jsx";
import { formatSisaWaktu, JUMLAH_PUKULAN } from "./modeKilat.js";

export default function PanelKilat({ t, sesi }) {
  const { rush, soal, status } = sesi;
  const strikes = rush?.strikes ?? 0;
  const sisaDetik = rush?.sisaDetik ?? 0;
  const selesai = Boolean(rush?.selesai);
  const { tampilkanGiliran, judulStatus } = ringkasStatusPanel({ t, soal, status });
  const bisaLewati = Boolean(sesi.lewatiSoal && sesi.belumSelesai
    && !sesi.pembukaBerjalan && !sesi.solusiBerjalan && !sesi.balasanBerjalan);

  return (
    <div className="flex shrink-0 flex-col overflow-hidden rounded-borderRoundness border border-border bg-backgroundBoxDarker">
      <div className="flex items-center gap-2 border-b border-border px-4 py-3.5">
        <IkonPetirKilat />
        <h2 className="text-[16px] font-extrabold text-foreground">
          {t("tekaTeki.rush.judul")} · {rush.durasi} {t("tekaTeki.kilat.menitSingkat")}
        </h2>
      </div>

      {!selesai ? (
        <div className="flex flex-col gap-4 p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-[12px] font-bold uppercase tracking-wide text-foregroundGrey">
                {t("tekaTeki.panel.skor")}
              </div>
              <div className="font-mono text-[44px] font-extrabold leading-none tabular-nums text-foreground">
                {rush.skor}
              </div>
            </div>
            <div
              role="timer"
              aria-label={t("tekaTeki.kilat.durasiLabel")}
              aria-live="off"
              className={`rounded-md px-3 py-1.5 font-mono text-[26px] font-bold tabular-nums ${
                sisaDetik <= 15
                  ? "bg-lossRed text-white"
                  : "border border-border bg-backgroundBox text-foreground"
              }`}
            >
              {formatSisaWaktu(sisaDetik)}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex gap-1.5" aria-label={t("tekaTeki.panel.pukulan")}>
              {Array.from({ length: JUMLAH_PUKULAN }).map((_, i) => {
                const kena = i < strikes;
                return (
                  <span
                    key={i}
                    aria-label={kena
                      ? t("tekaTeki.panel.pukulanTerpakai", { n: i + 1, total: JUMLAH_PUKULAN })
                      : t("tekaTeki.panel.pukulanTersisa", { n: i + 1, total: JUMLAH_PUKULAN })}
                    className={`grid h-8 w-8 place-items-center rounded-md transition-colors duration-200 ${
                      kena
                        ? "bg-lossRed text-white"
                        : "border border-border bg-backgroundBox text-foregroundGrey"
                    }`}
                  >
                    <IkonSilangKecil className="h-4 w-4" strokeWidth={2.2} />
                  </span>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => sesi.lewatiSoal?.()}
              disabled={!bisaLewati}
              aria-label={t("tekaTeki.kilat.lewatiJudul")}
              title={t("tekaTeki.kilat.lewatiJudul")}
              className="flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-md bg-[#81b64c] px-2.5 text-[11px] font-bold uppercase tracking-wide text-[#121212] transition-colors hover:bg-[#8ec456] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <IkonLewati />
              {t("tekaTeki.kilat.lewati")}
            </button>
          </div>

          <div className="flex min-h-[56px] items-center justify-between gap-2 rounded-[5px] border border-border bg-backgroundBox px-3.5 py-2.5">
            {tampilkanGiliran ? <IkonGiliran pihak={soal.pihak} /> : null}
            <p aria-live="polite" className="min-w-0 flex-1 truncate text-[13px] font-semibold text-foreground">
              {judulStatus}
            </p>
            {soal?.id ? (
              <span className="shrink-0 font-mono text-[11px] text-foregroundGrey">{soal.id}</span>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center p-5 text-center">
          <IkonTrofiSelesai />
          <div className="mt-2 text-[14px] font-bold text-foregroundGrey">
            {t("tekaTeki.panel.rushSelesai")}
          </div>
          <div className="font-mono text-[56px] font-extrabold leading-tight tabular-nums text-foreground">
            {rush.skor}
          </div>
          <div className="text-[13px] text-foregroundGrey tabular-nums">
            {t("tekaTeki.panel.terbaik")}: <span className="font-semibold text-foreground">{rush.terbaik}</span>
          </div>
          <div className="mt-1 text-[12px] text-foregroundGrey">
            {rush.sebabSelesai === "pukulan"
              ? t("tekaTeki.panel.sebabPukulan")
              : rush.sebabSelesai === "waktu"
                ? t("tekaTeki.panel.sebabWaktu")
                : ""}
          </div>
          <button
            type="button"
            onClick={sesi.mulaiUlangRush}
            className={`mt-5 w-full cursor-pointer ${KELAS_TOMBOL_UTAMA_PANEL}`}
          >
            {t("tekaTeki.panel.mainLagi")}
          </button>
        </div>
      )}
    </div>
  );
}
