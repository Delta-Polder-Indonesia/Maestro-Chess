/**
 * Panel khusus mode Rentetan (Streak) — ringkas, mengikuti layar Streak pada
 * `PuzzleRush.tsx` di open-chess.
 */
import { IkonApiRantai, IkonTrofiSelesai } from "../../../components/svg/index.js";
import { KELAS_TOMBOL_UTAMA_PANEL, ringkasStatusPanel } from "../komponen/gayaPanelTekaTeki.js";
import { IkonGiliran } from "../komponen/ikonGiliran.jsx";

export default function PanelRentetan({ t, sesi }) {
  const { soal, status } = sesi;
  const skor = sesi.rentetan?.skor ?? 0;
  const terbaik = sesi.rentetan?.terbaik ?? 0;
  const selesai = Boolean(sesi.rentetan?.selesai);
  const { tampilkanGiliran, judulStatus } = ringkasStatusPanel({ t, soal, status });

  return (
    <div className="flex shrink-0 flex-col overflow-hidden rounded-borderRoundness border border-border bg-backgroundBoxDarker">
      <div className="flex items-center gap-2 border-b border-border px-4 py-3.5">
        <IkonApiRantai terisi warna="#f59f00" className="h-5 w-5 shrink-0" />
        <h2 className="min-w-0 flex-1 truncate text-[16px] font-extrabold text-foreground">
          {t("tekaTeki.mode.rentetan")}
        </h2>
        <span className="tabular-nums shrink-0 text-[12px] font-semibold text-foregroundGrey">
          {t("tekaTeki.panel.terbaik")}: <b className="text-foreground">{terbaik}</b>
        </span>
      </div>

      {!selesai ? (
        <div className="flex flex-col gap-4 p-4">
          <div>
            <div className="text-[12px] font-bold uppercase tracking-wide text-foregroundGrey">
              {t("tekaTeki.panel.skor")}
            </div>
            <div className="tabular-nums font-mono text-[44px] font-extrabold leading-none text-foreground">
              {skor}
            </div>
          </div>

          <div className="flex min-h-[56px] items-center gap-2.5 rounded-[5px] border border-border bg-backgroundBox px-3.5 py-2.5">
            {tampilkanGiliran ? <IkonGiliran pihak={soal.pihak} /> : null}
            <p aria-live="polite" className="min-w-0 flex-1 truncate text-[13px] font-semibold text-foreground">
              {judulStatus}
            </p>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center p-5 text-center">
          <IkonTrofiSelesai />
          <div className="mt-2 text-[14px] font-bold text-foregroundGrey">
            {t("tekaTeki.panel.rentetanSelesai")}
          </div>
          <div className="tabular-nums font-mono text-[56px] font-extrabold leading-tight text-foreground">
            {skor}
          </div>
          <div className="tabular-nums text-[13px] text-foregroundGrey">
            {t("tekaTeki.panel.terbaik")}: <span className="font-semibold text-foreground">{terbaik}</span>
          </div>
          <button
            type="button"
            onClick={sesi.mulaiUlangRentetan}
            className={`mt-5 w-full cursor-pointer ${KELAS_TOMBOL_UTAMA_PANEL}`}
          >
            {t("tekaTeki.panel.mainLagi")}
          </button>
        </div>
      )}
    </div>
  );
}
