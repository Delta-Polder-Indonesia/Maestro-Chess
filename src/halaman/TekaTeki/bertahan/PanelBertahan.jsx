/**
 * Panel khusus mode Bertahan (Survival) — ringkas, mengikuti `PanelRentetan`.
 *
 * Bertahan punya 3 nyawa, sama seperti Kilat, tetapi tanpa batas waktu. Yang
 * dikejar pemain hanya tiga hal: skor, target rating, dan nyawa.
 */
import {
  IkonHasilLangkah,
  IkonJamBertahan,
  IkonSilangKecil,
  IkonTrofiSelesai,
} from "../../../components/svg/index.js";
import { KELAS_TOMBOL_UTAMA_PANEL, ringkasStatusPanel } from "../komponen/gayaPanelTekaTeki.js";
import { IkonGiliran } from "../komponen/ikonGiliran.jsx";
import { daftarHasilBertahan, JUMLAH_NYAWA } from "./modeBertahan.js";

export default function PanelBertahan({ t, sesi }) {
  const { soal, status } = sesi;
  const skor = sesi.bertahan?.skor ?? 0;
  const nyawa = sesi.bertahan?.nyawa ?? 0;
  const terbaik = sesi.bertahan?.terbaik ?? 0;
  const selesai = Boolean(sesi.bertahan?.selesai);
  const hasil = daftarHasilBertahan(sesi.bertahan);
  const { tampilkanGiliran, judulStatus } = ringkasStatusPanel({ t, soal, status });

  return (
    <div className="flex shrink-0 flex-col overflow-hidden rounded-borderRoundness border border-border bg-backgroundBoxDarker">
      <div className="flex items-center gap-2 border-b border-border px-4 py-3.5">
        <IkonJamBertahan />
        <h2 className="min-w-0 flex-1 truncate text-[16px] font-extrabold text-foreground">
          {t("tekaTeki.mode.bertahan")}
        </h2>
        <span className="tabular-nums shrink-0 text-[12px] font-semibold text-foregroundGrey">
          {t("tekaTeki.panel.terbaik")}: <b className="text-foreground">{terbaik}</b>
        </span>
      </div>

      <div className="flex flex-col gap-4 p-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <div className="text-[12px] font-bold uppercase tracking-wide text-foregroundGrey">
              {t("tekaTeki.panel.skor")}
            </div>
            <div className="tabular-nums font-mono text-[44px] font-extrabold leading-none text-foreground">
              {skor}
            </div>
          </div>
          <div className="tabular-nums shrink-0 text-[12px] font-semibold text-foregroundGrey">
            {t("tekaTeki.panel.target")}: <b className="text-foreground">{sesi.targetRating ?? "-"}</b>
          </div>
        </div>

        <div className="flex min-h-[56px] items-center gap-2.5 rounded-[5px] border border-border bg-backgroundBox px-3.5 py-2.5">
          {tampilkanGiliran ? <IkonGiliran pihak={soal.pihak} /> : null}
          <p aria-live="polite" className="min-w-0 flex-1 truncate text-[13px] font-semibold text-foreground">
            {judulStatus}
          </p>
        </div>

        {selesai ? (
          <div className="flex flex-col items-center rounded-[5px] border border-border bg-backgroundBox p-4 text-center">
            <IkonTrofiSelesai className="h-9 w-9" />
            <div className="mt-1.5 text-[13px] font-bold text-foregroundGrey">
              {t("tekaTeki.panel.bertahanSelesai")}
            </div>
            <button
              type="button"
              onClick={sesi.mulaiUlangBertahan}
              className={`mt-3.5 w-full cursor-pointer ${KELAS_TOMBOL_UTAMA_PANEL}`}
            >
              {t("tekaTeki.panel.mainLagi")}
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 rounded-[5px] border border-border bg-backgroundBox px-3 py-2">
            <span className="text-[11px] font-bold uppercase tracking-wide text-foregroundGrey">
              {t("tekaTeki.panel.nyawa")}
            </span>
            <div className="flex gap-1.5" aria-label={t("tekaTeki.panel.nyawa")}>
              {Array.from({ length: JUMLAH_NYAWA }).map((_, i) => {
                const kena = i < nyawa;
                return (
                  <span
                    key={i}
                    aria-label={kena
                      ? t("tekaTeki.panel.nyawaTerpakai", { n: i + 1, total: JUMLAH_NYAWA })
                      : t("tekaTeki.panel.nyawaTersisa", { n: i + 1, total: JUMLAH_NYAWA })}
                    className={`grid h-8 w-8 place-items-center rounded-md transition-colors duration-200 ${
                      kena
                        ? "bg-lossRed text-white"
                        : "border border-border bg-backgroundBoxBoxHover text-foregroundGrey"
                    }`}
                  >
                    <IkonSilangKecil className="h-4 w-4" strokeWidth={2.2} />
                  </span>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex flex-col gap-1.5 rounded-[5px] border border-border bg-backgroundBox px-3 py-2" data-uji="bertahan-kartu-hasil">
          <span className="text-[11px] font-bold uppercase tracking-wide text-foregroundGrey">
            {t("tekaTeki.panel.hasilLangkah")}
          </span>
          {hasil.length ? (
            <div
              className="flex max-h-24 flex-wrap gap-1.5 overflow-y-auto"
              role="list"
              aria-label={t("tekaTeki.panel.hasilLangkah")}
            >
              {hasil.map((benar, i) => {
                const label = t(benar ? "tekaTeki.panel.langkahBenar" : "tekaTeki.panel.langkahSalah", { n: i + 1 });
                return (
                  <span
                    key={i}
                    role="listitem"
                    title={label}
                    aria-label={label}
                    data-uji={`bertahan-hasil-${i + 1}`}
                    className="grid h-5 w-5 place-items-center"
                  >
                    <IkonHasilLangkah benar={benar} ukuran={18} />
                  </span>
                );
              })}
            </div>
          ) : (
            <span className="text-[11px] text-foregroundGrey">{t("tekaTeki.panel.hasilLangkahKosong")}</span>
          )}
        </div>
      </div>
    </div>
  );
}
