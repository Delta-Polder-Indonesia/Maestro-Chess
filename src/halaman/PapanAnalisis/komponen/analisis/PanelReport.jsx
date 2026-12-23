import { useMemo } from "react";
import { TooltipLabel } from "../../../../components/ui/tooltip.jsx";
import { IkonMagnifierChecker, IkonKlasifikasiLangkah } from "../../../../components/svg/index.js";
import { X } from "lucide-react";
import GrafikLaporan from "../grafikLaporan.jsx";
import { KATEGORI_REPORT, kategoriReport } from "../../logika/penilaianReport.js";

/** Controlled view; state and engine/report lifecycles remain in the existing owners. */
export default function PanelReport({
  laporanJalan, laporan, engineSiap, riwayat, label, keadaanLaporan, akurasiLive, setGrafik, grafik, grafikLive, dataLaporan, indeks, navigasi, statistikReport, labelPenilaian, gaya
}) {
  const { tombol, kartu } = gaya;
  const deretLaporan = dataLaporan?.deret;
  // Navigasi tidak boleh membuat Recharts menganggap deret sebagai data baru.
  const deretGrafik = useMemo(() => grafikLive.map((titik, i) => {
    const cadangan = deretLaporan?.[i];
    const dasar = Number.isFinite(titik.cp) ? titik : cadangan ?? titik;
    return { ...dasar, wdl: titik.wdl ?? cadangan?.wdl ?? null, nag: riwayat[i]?.nag ?? "" };
  }), [grafikLive, deretLaporan, riwayat]);
  return (
    <>
      <div className="flex items-center gap-2">
        <TooltipLabel stabil label={
            laporanJalan ? label("batalLaporan") : engineSiap
              ? riwayat.length < 2
                ? label("belumLangkah")
                : label("buatReport")
              : label("engineIsi")
          }><button
          type="button"
          className={`${tombol} h-[34px] min-w-0 flex-1 gap-2`}
          onClick={() => (laporanJalan ? laporan?.batal?.() : laporan?.jalankan?.())}
          disabled={!laporan || (!laporanJalan && (!engineSiap || riwayat.length < 2))}
          aria-label={laporanJalan ? label("batalLaporan") : label("buatReport")}
          aria-busy={laporanJalan || undefined}
          data-uji="buat-report"
        >
          {laporanJalan ? <X size={14} /> : <IkonMagnifierChecker size={16} />}
          <span aria-live="polite">{laporanJalan ? label("sedangProses") : label("buatReport")}</span>
        </button></TooltipLabel>
        {laporanJalan && (
          <span role="status" className="shrink-0 font-mono text-[11px] text-foregroundGrey">
            {keadaanLaporan.selesai}/{keadaanLaporan.total}
          </span>
        )}
      </div>
      {keadaanLaporan?.status === "gagal" && (
        <p role="alert" className="text-[11.5px] text-foregroundGrey">
          {label("laporanGalat")}
        </p>
      )}
      <div className="grid shrink-0 grid-cols-2 gap-2" data-uji="kartu-akurasi">
          {[
            ["putih", akurasiLive?.putih],
            ["hitam", akurasiLive?.hitam],
          ].map(([kunci, sisi]) => (
            <div key={kunci} className={`${kartu} flex flex-col gap-0.5 p-2.5`}>
              <span className="text-[11px] font-bold uppercase tracking-wide text-foreground">
                {label(kunci)}
              </span>
              <span className="text-lg font-bold leading-tight text-foreground">
                {Number.isFinite(sisi?.akurasi) ? `${sisi.akurasi.toFixed(1)}%` : "—"}
              </span>
              <span className="text-[11px] text-foregroundGrey">
                {Number.isFinite(sisi?.acpl) ? sisi.acpl.toFixed(1) : "—"} ACPL
                {` · ${Number.isFinite(sisi?.jumlah) ? sisi.jumlah : "—"} ${label("langkahDinilai")}`}
              </span>
            </div>
          ))}
      </div>
      <div className={`${kartu} flex shrink-0 flex-col gap-2 p-2.5`}>
        <div className="inline-flex w-fit rounded border border-border bg-backgroundBoxBox p-0.5">
          {[
            ["cp", "CP"],
            ["wdl", "WDL"],
          ].map(([v, teks]) => (
            <button
              key={v}
              type="button"
              onClick={() => setGrafik(v)}
              aria-pressed={grafik === v}
              className={`rounded px-2 py-0.5 text-[11px] font-medium transition-colors ${
                grafik === v
                  ? "bg-backgroundBoxDarker text-foreground"
                  : "text-foregroundGrey hover:text-foreground"
              }`}
            >
              {teks}
            </button>
          ))}
        </div>
        <GrafikLaporan
          deret={deretGrafik}
          mode={grafik}
          aktif={indeks}
          onPilih={navigasi}
          label={label}
        />
        {grafikLive.some((titik) => Number.isFinite(titik.cp)) && (
          <span className="text-[11px] text-foregroundGrey">{label("grafikPetunjuk")}</span>
        )}
      </div>
      <div className={`${kartu} flex shrink-0 flex-col gap-2 p-3 text-[12.5px]`} data-uji="statistik-nag">
        {dataLaporan && <p className="text-foregroundGrey">{dataLaporan.penilaian?.filter((entri) => kategoriReport(entri)).length ?? 0}/{riwayat.length - 1} {label("langkahDinilai")}</p>}
        <div className="grid grid-cols-3 items-center text-center text-[10.5px] uppercase tracking-wide text-foregroundGrey">
          <span>{label("putih")}</span><span>{label("anotasi")}</span><span>{label("hitam")}</span>
        </div>
        {KATEGORI_REPORT.map((kategori) => (
          <div key={kategori} className="grid grid-cols-3 items-center text-center" data-kategori={kategori}>
            <span className="font-medium text-foregroundGrey">{dataLaporan ? statistikReport.w[kategori] ?? 0 : "—"}</span>
            <span className="flex justify-center">
              <TooltipLabel label={labelPenilaian(kategori)}>
                <span tabIndex={0} className="inline-flex rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-borderHighlighted">
                  <IkonKlasifikasiLangkah kategori={kategori} label={labelPenilaian(kategori)} />
                </span>
              </TooltipLabel>
            </span>
            <span className="font-medium text-foregroundGrey">{dataLaporan ? statistikReport.b[kategori] ?? 0 : "—"}</span>
          </div>
        ))}
      </div>
    </>
  );
}
